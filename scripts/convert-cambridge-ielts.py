#!/usr/bin/env python3
"""
Convert the Cambridge IELTS 1-20 export into Mori Prep's IeltsTest JSON.

Usage:
    python3 scripts/convert-cambridge-ielts.py <export.json> <out-dir>

Writes <out-dir>/reading/b<book>-t<test>.json, a generated <out-dir>/index.ts,
and <out-dir>/report.json listing every test that was skipped and why. Tests whose questions can't be
reconstructed faithfully (for example a diagram-labelling group whose
diagram wasn't captured) are skipped rather than shipped half-broken.
The app's validator (lib/ielts/validate.ts) is the final gate: tests it
rejects are listed, with the reason, in <out-dir>/excluded.json and left out
of later runs.

Listening is not converted: the export has no audio and no transcript.
Writing is not converted by default: the export's writing entries come from
a third-party site's own series rather than the Cambridge books (pass
--writing to convert them anyway, e.g. for content you hold rights to).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

# The export's publication years are wrong for the early books, so they're
# left out.
ATTRIBUTION = (
    "Cambridge IELTS {book}, Cambridge University Press & Assessment. "
    "Used under licence."
)

DOTS = r"[.…·_]{3,}|…+"
HDR = re.compile(
    r"^[ \t]*Questions?[ \t]+(\d{1,2})(?:[ \t]*(?:[-–—]|and|to)[ \t]*(\d{1,2}))?[^\n]*$",
    re.M,
)
WORD_NUMS = {
    "ONE": 1, "TWO": 2, "THREE": 3, "FOUR": 4, "FIVE": 5,
}


class Skip(Exception):
    """The test can't be converted faithfully."""


# --------------------------------------------------------------------------
# Text helpers
# --------------------------------------------------------------------------

def clean(s: str) -> str:
    s = (s or "").replace("\xa0", " ").replace("​", "")
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def lines_of(s: str) -> list[str]:
    return [clean(l) for l in (s or "").replace("\r", "").split("\n")]


def norm_line(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", clean(s).lower())


def blankify(text: str, n: int) -> str:
    """Replace the first run of dots (or '(n) dots') in text with {{n}}."""
    pat = re.compile(rf"\(\s*{n}\s*\)\s*(?:{DOTS})?|(?:{DOTS})")
    return pat.sub(f"{{{{{n}}}}}", text, count=1)


def word_limit(instr: str):
    t = instr.upper().replace("/ ", "/").replace(" /", "/")
    allow_number = bool(re.search(r"AND/?\s*OR\s+A\s+NUMBER|OR\s+A\s+NUMBER", t))
    m = re.search(r"NO MORE THAN (\w+) WORDS?", t) or re.search(
        r"\b(ONE|TWO|THREE|FOUR|FIVE) WORDS?\b", t
    )
    if m and m.group(1) in WORD_NUMS:
        return {"words": WORD_NUMS[m.group(1)], "allowNumber": allow_number}
    if re.search(r"\bA NUMBER\b", t) and not m:
        return {"words": 1, "allowNumber": True}
    return None


def key_for(raw: str, kind: str) -> str:
    v = clean(raw)
    if kind in ("tfng", "ynng"):
        v = v.upper().replace("NOTGIVEN", "NOT GIVEN")
        v = {"T": "TRUE", "F": "FALSE", "NG": "NOT GIVEN", "Y": "YES", "N": "NO",
             "TUE": "TRUE", "TURE": "TRUE", "FASLE": "FALSE", "FLASE": "FALSE",
             "NOT GIVE": "NOT GIVEN", "NOTGIVEN": "NOT GIVEN"}.get(v, v)
    elif kind in ("matching", "mcq-single", "mcq-multi"):
        v = v.upper()
    elif kind == "matching-headings":
        v = v.lower()
    return v


# --------------------------------------------------------------------------
# Question groups
# --------------------------------------------------------------------------

ITEM = re.compile(r"^(\d{1,2})(?![\d\-–])\.?\s*(.*)$")
OPT_LETTER = re.compile(r"^([A-L])[.)]?\s+(\S.*)$")
OPT_ROMAN = re.compile(r"^((?:x{0,1}(?:ix|iv|v?i{0,3})))[.)]?\s+(\S.*)$", re.I)


def split_inline_options(text: str):
    """'Question? A. foo B. bar C. baz' -> ('Question?', [(A, foo), ...])."""
    parts = re.split(r"(?:^|\s)([A-G])[.)]\s+", text)
    if len(parts) < 5:
        return text, []
    stem = parts[0].strip()
    opts = []
    for i in range(1, len(parts) - 1, 2):
        opts.append((parts[i], parts[i + 1].strip()))
    letters = [k for k, _ in opts]
    if letters != [chr(65 + i) for i in range(len(letters))]:
        return text, []
    return stem, opts


def parse_group(body: str, a: int, b: int, answers: dict, gid: str):
    ls = [l for l in lines_of(body)]
    nums = list(range(a, b + 1))

    # Locate question items: lines starting with an expected number, in order.
    items: dict[int, str] = {}
    item_line: dict[int, int] = {}
    want = a
    for i, l in enumerate(ls):
        m = ITEM.match(l)
        if m and int(m.group(1)) == want:
            items[want] = m.group(2).strip()
            item_line[want] = i
            want += 1
            if want > b:
                break
    first_item = item_line.get(a, len(ls))

    # Item text continues onto following lines (MCQ options usually sit on
    # the next line) until the next item, a blank run, or a "List of" box.
    tail_options: list[tuple[str, str]] = []
    tail_title = None
    order = sorted(item_line)
    for idx, n in enumerate(order):
        end = item_line[order[idx + 1]] if idx + 1 < len(order) else len(ls)
        extra = []
        for j in range(item_line[n] + 1, end):
            l = ls[j]
            if re.match(r"(?i)^(list of|options$)", l) or (
                idx + 1 == len(order) and re.fullmatch(r"\d{1,2}", l)
            ):
                break
            if l:
                extra.append(l)
        if idx + 1 == len(order):
            # Anything after the last item that looks like a lettered list is
            # the option box ("List of People", sentence endings, ...).
            k = item_line[n] + 1
            box = False
            for j in range(k, len(ls)):
                l = ls[j]
                if re.match(r"(?i)^(list of|options$)", l):
                    box = True
                    tail_title = None if "option" in l.lower() else l
                    continue
                m = OPT_LETTER.match(l) or (box and OPT_ROMAN.match(l))
                if m and (box or re.match(r"^[A-L][.)]?\s", l)) and not ITEM.match(l):
                    tail_options.append((m.group(1), m.group(2).strip()))
            if len(tail_options) < 2:
                tail_options = []
            if tail_options:
                letters = [x for x, _ in tail_options]
                if letters[0] in ("A", "i") or box:
                    extra = [e for e in extra if not (OPT_LETTER.match(e) or (box and OPT_ROMAN.match(e)) or re.match(r"(?i)^(list of|options$)", e))]
                else:
                    tail_options = []
        joined = " ".join([items[n]] + extra).strip()
        items[n] = joined

    head = [l for l in ls[:first_item]]
    head_text = "\n".join(head)
    instr_lines: list[str] = []
    options: list[tuple[str, str]] = []
    options_title = None
    template_lines: list[str] = []

    # Collect everything after a "List of ..." header (or bare option lines) as options.
    mode = "instr"
    for l in head:
        if not l:
            continue
        low = l.lower()
        if re.match(r"^list of (options|headings|people|researchers|scientists|endings|phrases|words|statements)", low) or low in ("list of headings",):
            mode = "options"
            options_title = l if "option" not in low else None
            continue
        if mode == "options" and re.match(r"(?i)^(write|nb\b|you may|choose)", l):
            instr_lines.append(l)
            continue
        if mode == "options":
            m = OPT_LETTER.match(l) or OPT_ROMAN.match(l)
            if m and m.group(1):
                options.append((m.group(1), m.group(2).strip()))
                continue
            if options:
                template_lines.append(l)
                continue
        if mode == "instr":
            m = OPT_LETTER.match(l)
            if m and re.match(r"^[A-L]\s", l) and len(instr_lines) > 0 and re.search(r"(letter|list|box|options|people|ending)", head_text, re.I):
                mode = "options"
                options.append((m.group(1), m.group(2).strip()))
                continue
            if re.search(r"\(\s*\d{1,2}\s*\)|" + DOTS, l) or (
                instr_lines and not re.search(
                    r"(question|answer|write|choose|complete|match|which|list|box|passage|paragraph|section|statement|letter|NB|true|false|yes|no|not given|heading|example|following|below|information|claims|views)",
                    l, re.I,
                )
            ):
                mode = "template"
                template_lines.append(l)
                continue
            m = OPT_LETTER.match(l)
            if m and re.match(r"^[A-L]\s", l) and len(instr_lines) > 0 and re.search(r"(letter|list|box|options|people|ending)", head_text, re.I):
                mode = "options"
                options.append((m.group(1), m.group(2).strip()))
                continue
            instr_lines.append(l)
        elif mode == "template":
            template_lines.append(l)

    # A summary's word box often follows the summary text: "A laughter", ...
    if not options:
        box = []
        while template_lines and (not template_lines[-1] or (
            len(template_lines[-1]) < 70 and re.match(r"^[A-L][.)]?\s+\S", template_lines[-1])
        )):
            l = template_lines.pop()
            if l:
                box.insert(0, l)
        parsed = [OPT_LETTER.match(l) for l in box]
        if len(parsed) >= 3 and all(parsed) and parsed[0].group(1) == "A":
            options = [(m.group(1), m.group(2).strip()) for m in parsed]
        else:
            template_lines.extend(box)
    if not options and tail_options:
        options, options_title = tail_options, tail_title
    instructions = " ".join(instr_lines)
    instructions = re.sub(r"\s+", " ", instructions).strip()
    lowi = instructions.lower() + " " + head_text.lower()

    def q_keys(kind):
        out = {}
        for n in nums:
            raw = answers.get(str(n))
            if raw is None:
                raise Skip(f"no answer key for question {n}")
            out[n] = key_for(raw, kind)
        return out

    # ---- classify -------------------------------------------------------
    is_tf = re.search(r"\btrue\b.*\bfalse\b.*not given", head_text, re.I | re.S)
    is_yn = re.search(r"\byes\b.*\bno\b.*not given", head_text, re.I | re.S)
    if is_tf or is_yn:
        kind = "tfng" if is_tf else "ynng"
        qs = []
        for n in nums:
            text = re.sub(r"\s*(TRUE\s+FALSE|YES\s+NO)\s+NOT\s+GIVEN\s*$", "", items.get(n, ""), flags=re.I).strip()
            if not text:
                raise Skip(f"question {n}: empty statement")
            qs.append({"n": n, "prompt": text})
        instr = ("Do the following statements agree with the information given in the passage? Write **TRUE**, **FALSE** or **NOT GIVEN**."
                 if kind == "tfng" else
                 "Do the following statements agree with the claims of the writer? Write **YES**, **NO** or **NOT GIVEN**.")
        return {"id": gid, "type": kind, "instructions": instr, "questions": qs}, q_keys(kind)

    if "heading" in lowi and options and all(re.fullmatch(r"(?i)[ivxl]+", k) for k, _ in options):
        qs = []
        for n in nums:
            p = items.get(n, "").strip()
            if not p:
                raise Skip(f"question {n}: empty heading item")
            qs.append({"n": n, "prompt": p})
        return {
            "id": gid, "type": "matching-headings",
            "instructions": instructions or "Choose the correct heading for each paragraph from the list of headings below.",
            "optionsTitle": "List of Headings",
            "options": [{"key": k.lower(), "text": t} for k, t in options],
            "questions": qs,
        }, q_keys("matching-headings")

    multi = re.search(r"choose\s+(two|three|four|five)\s+letters", lowi)
    if multi:
        opts = options
        stem = ""
        first = items.get(a, "")
        s, inline = split_inline_options(first)
        if inline:
            opts = inline
            stem = s
        if not stem:
            qline = [l for l in instr_lines if "?" in l or l.lower().startswith("which")]
            stem = qline[-1] if qline else ""
        if not stem:
            stem = instructions
        keys = q_keys("mcq-multi")
        packed = [re.findall(r"[A-L]", v) for v in keys.values()]
        if any(len(p) > 1 for p in packed):
            pool = sorted(set(x for p in packed for x in p))
            if len(pool) != len(nums):
                raise Skip("multi-letter answer packed into one question")
            keys = dict(zip(nums, pool))
        if any(len(v) != 1 for v in keys.values()):
            raise Skip("multi-letter answer packed into one question")
        instr = re.sub(r"(?i)\s*Which (two|three|four|five).*$", "", instructions).strip() or instructions
        return {
            "id": gid, "type": "mcq-multi", "instructions": instr or "Choose the correct letters.",
            "stem": stem,
            "options": [{"key": k, "text": t} for k, t in opts],
            "questions": [{"n": n} for n in nums],
        }, keys

    para = re.search(r"(which|state which)\s+(paragraph|section)|(paragraph|section)s?\s+contains?|contains the following information", lowi)
    if para and not options:
        m = re.search(r"\b([A-H])\s*[-–]\s*([A-Ll])\b", head_text)
        if not m:
            raise Skip("paragraph-matching group without a letter range")
        unit = "Section" if "section" in lowi else "Paragraph"
        last = "I" if m.group(2) == "l" else m.group(2).upper()
        letters = [chr(c) for c in range(ord(m.group(1)), ord(last) + 1)]
        qs = []
        for n in nums:
            p = items.get(n, "").strip()
            if not p:
                raise Skip(f"question {n}: empty statement")
            qs.append({"n": n, "prompt": p})
        return {
            "id": gid, "type": "matching", "instructions": instructions,
            "optionsTitle": f"{unit}s",
            "options": [{"key": L, "text": f"{unit} {L}"} for L in letters],
            "questions": qs,
        }, q_keys("matching")

    # MCQ with options inline in each item.
    inline_all = {n: split_inline_options(items.get(n, "")) for n in nums}
    has_inline = any(o for _, o in inline_all.values())
    if (has_inline or not options) and re.search(r"correct letter|choose the (correct|appropriate) (letter|answer)", lowi) and not re.search(r"complete", lowi):
        qs = []
        for n in nums:
            stem, opts = inline_all[n]
            if opts and not stem and len(nums) == 1:
                q = [l for l in instr_lines if not re.match(r"(?i)^(choose|write)", l)]
                if q:
                    stem = q[-1]
                    instr_lines.remove(stem)
                    instructions = re.sub(r"\s+", " ", " ".join(instr_lines)).strip()
            if not opts and options:
                stem, opts = items.get(n, ""), options
            if not opts or not stem:
                raise Skip(f"question {n}: multiple choice without options")
            qs.append({"n": n, "prompt": re.sub(DOTS, "…", stem).strip(),
                       "options": [{"key": k, "text": t} for k, t in opts]})
        return {"id": gid, "type": "mcq-single", "instructions": instructions or "Choose the correct letter.",
                "questions": qs}, q_keys("mcq-single")

    keys_raw = {n: clean(answers.get(str(n), "")) for n in nums}
    letter_keys = all(re.fullmatch(r"[A-L]", v) for v in keys_raw.values())

    # Matching against a lettered list (people, endings, summary word boxes).
    if options and letter_keys:
        qs = []
        body_lines = [l for l in template_lines if l]
        if body_lines and len(body_lines[0]) < 80 and not re.search(r"\(\s*\d", body_lines[0]):
            body_lines = body_lines[1:]  # the summary's title
        tmpl = " ".join(body_lines)
        for n in nums:
            p = items.get(n, "").strip()
            if not p and tmpl:
                # Summary with a word box: use the sentence holding the blank.
                sent = re.search(rf"[^.!?]*\(\s*{n}\s*\)[^.!?]*[.!?]?", tmpl)
                if sent:
                    p = re.sub(rf"\(\s*{n}\s*\)\s*(?:{DOTS})?", "______", sent.group(0)).strip()
            if not p or len(p) > 360:
                raise Skip(f"question {n}: matching item without text")
            p = re.sub(DOTS, "______", p).strip()
            qs.append({"n": n, "prompt": p})
        return {
            "id": gid, "type": "matching", "instructions": instructions,
            **({"optionsTitle": options_title} if options_title else {}),
            "options": [{"key": k, "text": t} for k, t in options],
            "questions": qs,
        }, q_keys("matching")

    # Typed answers: completion (notes/summary/sentences) or short answer.
    if letter_keys and re.search(r"\b[A-L]\s*[-–]\s*[A-L]\b|list of", lowi):
        raise Skip("word-box summary without its word box")
    wl = word_limit(head_text)
    keys = q_keys("completion")
    if not wl:
        most = max(len(re.sub(r"\(.*?\)", "", v).split()) for v in keys.values())
        wl = {"words": max(1, min(most, 3)), "allowNumber": True}
    # Some templates lost the "(n)" marker and end with a bare number.
    for n in nums:
        if not re.search(rf"\(\s*{n}\s*\)", "\n".join(template_lines)):
            for i, l in enumerate(template_lines):
                if re.search(rf"\s{n}$", l):
                    template_lines[i] = re.sub(rf"\s{n}$", f" ({n}) ……", l)
                    break
    tmpl_text = "\n".join(template_lines)
    if tmpl_text and all(re.search(rf"\(\s*{n}\s*\)", tmpl_text) for n in nums):
        blocks = []
        for l in template_lines:
            if not l:
                continue
            t = l
            for n in nums:
                if re.search(rf"\(\s*{n}\s*\)", t):
                    t = re.sub(rf"\(\s*{n}\s*\)\s*(?:{DOTS})?", f"{{{{{n}}}}}", t, count=1)
            t = re.sub(DOTS, "…", t)
            if t.startswith("•") or t.startswith("- "):
                blocks.append({"type": "list", "items": [t.lstrip("•- ").strip()]})
            else:
                blocks.append({"type": "paragraph", "text": t})
        # Merge consecutive list blocks.
        merged = []
        for blk in blocks:
            if blk["type"] == "list" and merged and merged[-1]["type"] == "list":
                merged[-1]["items"].extend(blk["items"])
            else:
                merged.append(blk)
        return {
            "id": gid, "type": "completion", "instructions": instructions, "wordLimit": wl,
            "template": {"blocks": merged},
            "questions": [{"n": n} for n in nums],
        }, keys

    # Sentence completion / short answer with the text on each item.
    qs = []
    short = re.search(r"answer the questions", lowi)
    for n in nums:
        p = items.get(n, "").strip()
        if not p:
            raise Skip(f"question {n}: no text (diagram/table not captured)")
        if short and not re.search(DOTS, p):
            qs.append({"n": n, "prompt": p})
        else:
            if not re.search(DOTS, p):
                p = p.rstrip(" .") + " {{%d}}" % n
            else:
                p = blankify(p, n)
                p = re.sub(DOTS, "…", p)
            qs.append({"n": n, "prompt": p})
    gtype = "short-answer" if short and all("{{" not in q["prompt"] for q in qs) else "completion"
    return {"id": gid, "type": gtype, "instructions": instructions, "wordLimit": wl, "questions": qs}, keys


# --------------------------------------------------------------------------
# Passages
# --------------------------------------------------------------------------

BOILER = re.compile(
    r"^(reading passage \d|you should spend about|questions? \d|read the text below|ielts|cambridge|section \d$|list of )",
    re.I,
)


def passage_blocks(run: list[str]):
    lines = [l for l in run if l and not BOILER.match(l)]
    if not lines:
        return None, []
    title = None
    if len(lines[0]) < 110 and not lines[0].endswith("."):
        title = lines[0]
        lines = lines[1:]
    # Paragraph labels: "A" on its own line, or "A The text" at line start.
    blocks = []
    expected = "A"
    labelled = []
    pending_label = None
    for l in lines:
        if re.fullmatch(r"[A-L]", l):
            pending_label = l
            continue
        m = re.match(r"^([A-L])\s{1,3}(?=[A-Z“\"‘'])(.+)$", l)
        if pending_label:
            blocks.append({"type": "paragraph", "label": pending_label, "text": l})
            labelled.append(pending_label)
            pending_label = None
        elif m and m.group(1) == expected:
            blocks.append({"type": "paragraph", "label": m.group(1), "text": m.group(2)})
            labelled.append(m.group(1))
        else:
            blocks.append({"type": "paragraph", "text": l})
        if labelled:
            expected = chr(ord(labelled[-1]) + 1)
    # Keep labels only if they run A, B, C... (at least three).
    seq = [b["label"] for b in blocks if "label" in b]
    if not (len(seq) >= 3 and seq == [chr(65 + i) for i in range(len(seq))]):
        for b in blocks:
            b.pop("label", None)
    return title, blocks


def split_passages(passage_text: str, questions_text: str):
    q_lines = {norm_line(l) for l in lines_of(questions_text) if norm_line(l)}
    runs: list[list[str]] = []
    headers_after: list[list[tuple[int, int]]] = []
    cur: list[str] = []
    in_questions = False
    for raw in lines_of(passage_text):
        m = HDR.match(raw)
        is_q = bool(m) or (norm_line(raw) in q_lines and len(norm_line(raw)) > 0)
        if m:
            if cur:
                runs.append(cur)
                headers_after.append([])
                cur = []
            if headers_after:
                headers_after[-1].append((int(m.group(1)), int(m.group(2) or m.group(1))))
            in_questions = True
            continue
        if is_q:
            continue
        if not raw:
            cur.append("")
            continue
        if in_questions and cur == [] and len(raw) < 3:
            continue
        cur.append(raw)
    if cur:
        runs.append(cur)
        headers_after.append([])
    # Keep substantial runs only (real passages are long).
    out = []
    for r, h in zip(runs, headers_after):
        # Question options that leaked into the passage text sit at the top
        # of a run as short "A text" lines; drop them.
        i = 0
        while i < len(r) and (not r[i] or (
            len(r[i]) < 160 and re.match(r"^(?:[A-L][.)]?|\d{1,2}[.)]?)\s+\S", r[i])
        )):
            i += 1
        r = r[i:]
        size = sum(len(x) for x in r)
        if size > 800:
            out.append((r, h, size))
    if len(out) > 3:
        biggest = sorted(range(len(out)), key=lambda k: -out[k][2])[:3]
        out = [out[k] for k in sorted(biggest)]
    return [(r, h) for r, h, _ in out]


# --------------------------------------------------------------------------
# Tests
# --------------------------------------------------------------------------

def convert_reading(t: dict) -> dict:
    book, year = t["book"], t["year"]
    m = re.search(r"(\d+)", t["testName"])
    test_no = int(m.group(1))
    qt = t["questionsText"] or ""
    answers = {str(k): v for k, v in (t["answers"] or {}).items()}

    headers = list(HDR.finditer(qt))
    if not headers:
        raise Skip("no question headers")

    groups = []
    keys: dict[int, str] = {}
    for i, h in enumerate(headers):
        a, b = int(h.group(1)), int(h.group(2) or h.group(1))
        body = qt[h.end(): headers[i + 1].start() if i + 1 < len(headers) else len(qt)]
        g, k = parse_group(body, a, b, answers, f"g{a}")
        groups.append((a, b, g))
        keys.update(k)

    numbers = sorted(keys)
    if numbers != list(range(1, len(numbers) + 1)) or len(numbers) < 39:
        raise Skip(f"question numbers don't run 1..40 ({len(numbers)} found)")

    runs = split_passages(t["passageText"] or "", qt)
    if len(runs) != 3:
        raise Skip(f"found {len(runs)} passages, expected 3")

    # Assign groups to passages by where their headers appear in passageText.
    bounds = []
    for i, (_, hdrs) in enumerate(runs):
        lo = min(x[0] for x in hdrs) if hdrs else None
        bounds.append(lo)
    if None in bounds[:3] or bounds[0] != 1:
        raise Skip("passage/question order unclear")

    sections = []
    for i, (run, _) in enumerate(runs):
        lo = bounds[i]
        hi = (bounds[i + 1] - 1) if i + 1 < len(bounds) else 40
        title, body = passage_blocks(run)
        if not body:
            raise Skip(f"passage {i + 1} is empty")
        sg = [g for (a, b, g) in groups if lo <= a <= hi]
        if not sg:
            raise Skip(f"passage {i + 1} has no questions")
        sections.append({
            "id": f"p{i + 1}",
            "label": f"Passage {i + 1}",
            **({"title": title} if title else {}),
            "body": body,
            "groups": sg,
        })

    title = sections[0].get("title") or f"Reading Test {test_no}"
    return {
        "id": f"reading-c{book}-t{test_no}",
        "module": "reading",
        "volume": book,
        "testNo": test_no,
        "title": title,
        "durationMin": 60,
        "source": {"kind": "licensed", "attribution": ATTRIBUTION.format(book=book, year=year)},
        "sections": sections,
        "answers": {str(n): keys[n] for n in numbers},
    }


WRITING_JUNK = re.compile(
    r"(?i)^(you should spend about|write at least|word count|/ ?\d+ words|cambridge ielts|model answer|sample answer)"
)
VISUAL = re.compile(
    r"(?i)\b(charts?|graphs?|tables?|diagrams?|maps?|plans?|pie|process|figures?|illustrat\w*)\b"
)


def convert_writing(t: dict, test_no: int) -> dict:
    """Both tasks when they're self-contained; Task 2 alone when Task 1
    describes a chart or diagram the export didn't capture."""
    book, year = t["book"], t["year"]
    text = t["questionsText"] or ""
    parts = re.split(r"(?im)^\s*(?:academic\s+|general\s+training\s+)?writing\s+(?:part|task)\s*([12])\s*$", text)
    tasks = {}
    for i in range(1, len(parts) - 1, 2):
        tasks[parts[i]] = parts[i + 1]
    if "2" not in tasks:
        raise Skip("couldn't find writing task 2")

    sections = []
    for k in ("1", "2"):
        if k not in tasks:
            continue
        body = [l for l in lines_of(tasks[k]) if l]
        stop = next((i for i, l in enumerate(body) if re.match(r"(?i)^(model|sample) (answer|essay)|^band \d", l)), len(body))
        body = [l for l in body[:stop] if not WRITING_JUNK.match(l)]
        if not body:
            continue
        if k == "1" and VISUAL.search(" ".join(body)):
            continue
        sections.append({
            "id": f"task{k}",
            "label": f"Writing Task {k}",
            "groups": [],
            "task": {
                "kind": f"task{k}",
                "minWords": 150 if k == "1" else 250,
                "suggestedMinutes": 20 if k == "1" else 40,
                "prompt": [{"type": "paragraph", "text": l} for l in body],
            },
        })
    if not any(s["id"] == "task2" for s in sections):
        raise Skip("task 2 is empty")
    only2 = len(sections) == 1
    return {
        "id": f"writing-c{book}-t{test_no}",
        "module": "writing",
        "volume": book,
        "testNo": test_no,
        "title": f"Writing Test {test_no}" + (" · Task 2" if only2 else ""),
        "durationMin": 40 if only2 else 60,
        "source": {"kind": "licensed", "attribution": ATTRIBUTION.format(book=book, year=year)},
        "sections": sections,
        "answers": {},
    }


INDEX_HEADER = """// Generated by scripts/convert-cambridge-ielts.py. Do not edit by hand.
import type { IeltsTest } from "@/types/ielts";
"""


def write_index(out: Path):
    files = sorted(
        (out / "reading").glob("*.json"),
        key=lambda f: tuple(int(x) for x in re.findall(r"\d+", f.stem)),
    )
    lines = [INDEX_HEADER]
    names = []
    for f in files:
        name = "r" + f.stem.replace("-", "")
        names.append(name)
        lines.append(f'import {name} from "./reading/{f.name}";')
    lines.append("")
    lines.append("/** Cambridge IELTS Academic reading tests, used under licence. */")
    lines.append("export const CAMBRIDGE_TESTS = [")
    lines += [f"  {n}," for n in names]
    lines.append("] as IeltsTest[];")
    (out / "index.ts").write_text("\n".join(lines) + "\n")


def main():
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    data = json.loads(src.read_text())
    report = {"converted": [], "skipped": []}
    # Tests the app's validator rejected (see lib/ielts/cambridge.test.ts);
    # kept out on every run.
    excluded_path = out / "excluded.json"
    excluded = json.loads(excluded_path.read_text()) if excluded_path.exists() else {}
    for sub in ("reading", "writing"):
        (out / sub).mkdir(parents=True, exist_ok=True)
        for f in (out / sub).glob("*.json"):
            f.unlink()
        if not any((out / sub).iterdir()):
            (out / sub).rmdir()

    writing_counter: dict[int, int] = {}
    for t in data["tests"]:
        name = f"{t['label']} {t['testName']}"
        try:
            if t["section"] == "reading":
                test = convert_reading(t)
            elif t["section"] == "writing" and "--writing" not in sys.argv:
                # The export's writing entries are practicepteonline.com's own
                # numbered series, not the Cambridge books' tasks, so they
                # can't carry a Cambridge attribution.
                report["skipped"].append({"test": name, "reason": "writing: not from the Cambridge books"})
                continue
            elif t["section"] == "writing":
                writing_counter[t["book"]] = writing_counter.get(t["book"], 0) + 1
                m = re.search(r"(\d+)", t["testName"])
                test = convert_writing(t, int(m.group(1)) if m else writing_counter[t["book"]])
            else:
                report["skipped"].append({"test": name, "reason": "listening: no audio or transcript in the export"})
                continue
        except Skip as e:
            report["skipped"].append({"test": name, "reason": str(e)})
            continue
        if test["id"] in excluded:
            report["skipped"].append({"test": name, "reason": "validator: " + excluded[test["id"]]})
            continue
        path = out / test["module"] / f"b{test['volume']}-t{test['testNo']}.json"
        if path.exists():
            report["skipped"].append({"test": name, "reason": "duplicate book/test number"})
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(test, ensure_ascii=False, indent=1) + "\n")
        report["converted"].append({"test": name, "id": test["id"]})

    write_index(out)
    (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n")
    by = {}
    for s in report["skipped"]:
        by[s["reason"].split(":")[0]] = by.get(s["reason"].split(":")[0], 0) + 1
    print(f"converted {len(report['converted'])}, skipped {len(report['skipped'])}")
    for r, c in sorted(by.items(), key=lambda x: -x[1]):
        print(f"  {c:3d}  {r}")


if __name__ == "__main__":
    main()
