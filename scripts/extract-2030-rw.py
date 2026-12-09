#!/usr/bin/env python3

import argparse
import json
import re
import shutil
from pathlib import Path

import pymupdf


ROOT = Path(__file__).resolve().parents[1]


def clean_text(text: str) -> str:
    text = text.replace("\xa0", " ")
    text = text.replace("\u200b", "")
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()


def normalize_lines(text: str) -> str:
    text = clean_text(text)
    text = re.sub(r"-\n([a-z])", r"\1", text)
    text = re.sub(r"\n+", " ", text)
    text = re.sub(r"\s{2,}", " ", text)
    return text.strip()


def extract_pdf_blocks(pdf_path: Path) -> tuple[list[dict], dict[str, dict]]:
    pdf = pymupdf.open(pdf_path)
    blocks: list[dict] = []
    active: dict | None = None

    id_re = re.compile(r"Question ID:\s*([A-Za-z0-9]+)")

    for page_number, page in enumerate(pdf, start=1):
        text = page.get_text("text")
        matches = list(id_re.finditer(text))

        if not matches:
            if active is not None:
                active["text"] += "\n" + text
                active["pages"].append(page_number)
            continue

        cursor = 0
        for match_index, match in enumerate(matches):
            if active is not None:
                active["text"] += "\n" + text[cursor:match.start()]
                cursor = match.start()

            question_id = match.group(1)
            segment_end = (
                matches[match_index + 1].start()
                if match_index + 1 < len(matches)
                else len(text)
            )
            segment_start = match.end()

            active = {
                "question_id": question_id,
                "text": text[segment_start:segment_end],
                "pages": [page_number],
                "source_page": page_number,
            }
            blocks.append(active)
            cursor = segment_end

    pdf.close()

    by_id = {block["question_id"]: block for block in blocks}
    if len(by_id) != len(blocks):
        raise RuntimeError("Duplicate question IDs found in PDF")
    return blocks, by_id


def build_spacing_repairs(blocks: dict[str, dict], existing: list[dict]) -> dict[str, str]:
    repairs: dict[str, str] = {}
    existing_by_id = {question["question_id"]: question for question in existing}

    split_re = re.compile(r"\b([A-Za-z]{1,16}) ([A-Za-z]{1,16})\b")
    for question_id, existing_question in existing_by_id.items():
        if question_id not in blocks:
            continue

        raw_text = existing_question.get("raw_text") or ""
        existing_words = set(re.findall(r"[a-z0-9]+", raw_text.lower()))
        pdf_text = blocks[question_id]["text"]

        for left, right in split_re.findall(pdf_text):
            combined = (left + right).lower()
            if len(combined) >= 4 and combined in existing_words:
                repairs[f"{left} {right}".lower()] = left + right

    return repairs


def repair_pdf_spacing(text: str, repairs: dict[str, str]) -> str:
    text = clean_text(text)
    for split_pair, merged in sorted(repairs.items(), key=lambda item: -len(item[0])):
        pattern = re.compile(re.escape(split_pair), re.IGNORECASE)
        text = pattern.sub(merged, text)
    return clean_text(text)


def locate_header_values(text: str, domains: set[str], skills: set[str]) -> tuple[str, str, str]:
    normalized = normalize_lines(text)

    difficulty_match = re.search(r"\b(Easy|Medium|Hard)\b", normalized[:1000])
    difficulty = difficulty_match.group(1) if difficulty_match else "Medium"

    domain_matches = [domain for domain in domains if domain in normalized]
    domain = max(domain_matches, key=len) if domain_matches else ""

    skill_matches = [skill for skill in skills if skill in normalized]
    skill = max(skill_matches, key=len) if skill_matches else ""

    if not skill:
        skill_match = re.search(
            r"Reading and Writing\s+([^.]{2,80}?)\s+(Easy|Medium|Hard)",
            normalized,
        )
        skill = normalize_lines(skill_match.group(1)) if skill_match else "Reading and Writing"

    # Match the labels the app filters on (lib/dsat/domain-skills.ts) and the
    # existing 1,845 records: singular "Convention", no commas in the skill.
    if domain.startswith("Standard English Convention"):
        domain = "Standard English Convention"
    if "Form" in skill and "Structure" in skill and "Sense" in skill:
        skill = "Form Structure and Sense"

    return domain or "Reading and Writing", skill, difficulty


def split_question_body(text: str) -> tuple[str, str]:
    question_match = re.search(r"(?:^|\n)Question\s*\n", text)
    answer_match = re.search(r"(?:^|\n)Answer\s*\n", text)
    if not question_match or not answer_match:
        return "", ""

    body = clean_text(text[question_match.end():answer_match.start()])

    prompt_markers = [
        r"Which choice",
        r"Which statement",
        r"Which of the following",
        r"Which finding",
        r"Which conclusion",
        r"Which? ",
        r"According to the text",
        r"Based on the text",
        r"The student wants",
        r"The author",
        r"What (?:does|is|can|would|most)",
        r"How (?:does|would|can|might)",
        r"Why",
    ]
    markers = []
    for marker in prompt_markers:
        markers.extend(re.finditer(marker, body, re.IGNORECASE))

    question_mark_matches = list(re.finditer(r"\?", body))
    split_at = None
    if markers:
        marker = max(markers, key=lambda match: match.start())
        split_at = marker.start()
    elif question_mark_matches:
        split_at = question_mark_matches[-1].end()
        for match in reversed(question_mark_matches):
            candidate = body.rfind("\n", 0, match.end())
            if candidate >= 0:
                split_at = match.end()
                break

    if split_at is not None:
        passage = clean_text(body[:split_at])
        prompt = clean_text(body[split_at:])
    else:
        passage = body
        prompt = ""

    return passage, prompt


def extract_choices(text: str) -> dict[str, str]:
    answer_match = re.search(r"(?:^|\n)Answer\s*\n", text)
    if not answer_match:
        return {}

    correct_match = re.search(r"(?:^|\n)Correct Answer:\s*([A-D])", text[answer_match.end():])
    correct_start = answer_match.end()
    answer_end = text.find("\nCorrect Answer:", correct_start)
    if answer_end < 0:
        answer_end = len(text)

    answer_text = clean_text(text[correct_start:answer_end])
    choices: dict[str, str] = {}
    choice_matches = list(re.finditer(r"(?:^|\n)([A-D])\.\s*", answer_text))
    for index, match in enumerate(choice_matches):
        end = (
            choice_matches[index + 1].start()
            if index + 1 < len(choice_matches)
            else len(answer_text)
        )
        value = clean_text(answer_text[match.end():end])
        choices[match.group(1)] = value
    return choices


def extract_correct_answer(text: str) -> str:
    match = re.search(r"(?:^|\n)Correct Answer:\s*([A-D])", text)
    return match.group(1) if match else ""


def extract_rationale(text: str) -> str:
    match = re.search(r"(?:^|\n)Rationale\s*\n", text)
    return clean_text(text[match.end():]) if match else ""


def extract_graphics(pdf: pymupdf.Document, block: dict, output_dir: Path) -> list[dict]:
    graphics: list[dict] = []
    question_id = block["question_id"]

    for page_number in block["pages"]:
        page = pdf[page_number - 1]
        for image_index, image in enumerate(page.get_images(full=True), start=1):
            xref = image[0]
            pixmap = pymupdf.Pixmap(pdf, xref)
            if pixmap.width < 80 or pixmap.height < 80:
                continue

            filename = f"{question_id}_{page_number}_{image_index}.png"
            destination = output_dir / filename
            output_dir.mkdir(parents=True, exist_ok=True)
            pixmap.save(destination)
            graphics.append(
                {
                    "type": "graphic",
                    "page": page_number,
                    "image_path": filename,
                }
            )
            pixmap = None

    return graphics


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract the 2030 SAT Reading and Writing questions into the app JSON bank."
    )
    parser.add_argument("--pdf", default=str(ROOT / "2030q.pdf"))
    parser.add_argument("--existing", default=str(ROOT / "questions.json"))
    parser.add_argument(
        "--output",
        action="append",
        default=[str(ROOT / "questions.json"), str(ROOT / "public" / "data" / "questions.json")],
    )
    parser.add_argument("--skip-graphics", action="store_true")
    args = parser.parse_args()

    pdf_path = Path(args.pdf).resolve()
    existing_path = Path(args.existing).resolve()
    output_paths = [Path(output).resolve() for output in args.output]

    with existing_path.open("r", encoding="utf-8") as handle:
        existing = json.load(handle)
    if not isinstance(existing, list):
        raise RuntimeError("Existing questions JSON must contain a list")

    blocks, blocks_by_id = extract_pdf_blocks(pdf_path)
    existing_ids = {question["question_id"] for question in existing}
    pdf_only_ids = [block["question_id"] for block in blocks if block["question_id"] not in existing_ids]

    if len(existing) != len(existing_ids):
        raise RuntimeError("Existing questions contain duplicate question_id values")
    if len(blocks) != 2030:
        raise RuntimeError(f"Expected 2030 PDF questions, found {len(blocks)}")

    domains = {question.get("domain", "") for question in existing if question.get("domain")}
    skills = {question.get("skill", "") for question in existing if question.get("skill")}
    repairs = build_spacing_repairs(blocks_by_id, existing)

    graphics_dir = ROOT / "public" / "questions_charts"
    added: list[dict] = []
    validation_errors: list[str] = []
    graphics_pdf = None if args.skip_graphics else pymupdf.open(pdf_path)

    for block in blocks:
        question_id = block["question_id"]
        if question_id in existing_ids:
            continue

        text = repair_pdf_spacing(block["text"], repairs)
        domain, skill, difficulty = locate_header_values(text, domains, skills)

        passage, prompt = split_question_body(text)
        choices = extract_choices(text)
        correct_answer = extract_correct_answer(text)
        rationale = extract_rationale(text)
        graphics = [] if graphics_pdf is None else extract_graphics(graphics_pdf, block, graphics_dir)

        local_errors: list[str] = []
        if not passage:
            validation_errors.append(f"{question_id}: missing passage")
            local_errors.append("missing passage")
        if not prompt:
            validation_errors.append(f"{question_id}: missing prompt")
            local_errors.append("missing prompt")
        if len(choices) != 4:
            validation_errors.append(f"{question_id}: found {len(choices)} choices")
            local_errors.append(f"found {len(choices)} choices")
        if correct_answer not in choices:
            validation_errors.append(f"{question_id}: invalid correct answer")
            local_errors.append("invalid correct answer")
        if not rationale:
            validation_errors.append(f"{question_id}: missing rationale")
            local_errors.append("missing rationale")

        question_text = passage
        if prompt:
            question_text = f"{passage} {prompt}".strip()

        added.append(
            {
                "question_id": question_id,
                "assessment": "SAT",
                "test": "Reading and Writing",
                "domain": domain,
                "skill": skill,
                "difficulty": difficulty,
                "introduction": None,
                "passage": passage,
                "prompt": prompt,
                "question": question_text,
                "choices": choices,
                "correct_answer": correct_answer,
                "correct_answer_text": choices.get(correct_answer, ""),
                "rationale": rationale,
                "parse_status": "strict" if not local_errors else "partial_fallback",
                "source_file": "2030q.pdf",
                "source_page": block["source_page"],
                "has_graphic": bool(graphics),
                "graphics": graphics,
                "has_underline": False,
                "underlined_text": None,
                "raw_text": clean_text(text),
                "section": "Reading and Writing",
            }
        )

    if len(existing) + len(added) != 2030:
        raise RuntimeError(
            f"Merged result would contain {len(existing) + len(added)} questions, not 2030"
        )
    if len(pdf_only_ids) != len(added):
        raise RuntimeError("PDF-only question count changed during extraction")

    merged = existing + added
    merged_ids = [question["question_id"] for question in merged]
    if len(set(merged_ids)) != 2030:
        raise RuntimeError("Merged question set contains duplicate IDs")

    for output_path in dict.fromkeys(output_paths):
        output_path.parent.mkdir(parents=True, exist_ok=True)
        backup_path = output_path.with_suffix(output_path.suffix + ".backup")
        if output_path.exists():
            shutil.copy2(output_path, backup_path)
        with output_path.open("w", encoding="utf-8") as handle:
            json.dump(merged, handle, ensure_ascii=False, indent=2)
            handle.write("\n")

    if graphics_pdf is not None:
        graphics_pdf.close()

    print(
        json.dumps(
            {
                "existing": len(existing),
                "pdf_questions": len(blocks),
                "added": len(added),
                "merged": len(merged),
                "validation_errors": validation_errors[:100],
                "validation_error_count": len(validation_errors),
                "outputs": [str(path) for path in dict.fromkeys(output_paths)],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
