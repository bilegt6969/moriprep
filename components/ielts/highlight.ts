/**
 * Passage highlighting, as on the computer-delivered IELTS: select text to
 * mark it, click a mark to clear it. Marks are added straight to the DOM of
 * a passage that React no longer re-renders (see PassageBody in
 * test-session.tsx), so they survive switching passages.
 */

const MARK = "ielts-mark";

/** Wrap every text node the current selection touches inside `root`. */
export function highlightSelection(root: HTMLElement): boolean {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  if (!root.contains(range.commonAncestorContainer)) return false;

  const walker = document.createTreeWalker(
    range.commonAncestorContainer.nodeType === Node.TEXT_NODE
      ? range.commonAncestorContainer.parentNode!
      : range.commonAncestorContainer,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (n) =>
        range.intersectsNode(n) && n.textContent?.trim()
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT,
    },
  );
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
  if (!nodes.length) return false;

  for (const node of nodes) {
    if (node.parentElement?.classList.contains(MARK)) continue;
    let target = node;
    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.length;
    if (end <= start) continue;
    if (end < target.length) target.splitText(end);
    if (start > 0) target = target.splitText(start);
    const mark = document.createElement("mark");
    mark.className = MARK;
    target.parentNode!.insertBefore(mark, target);
    mark.appendChild(target);
  }
  sel.removeAllRanges();
  return true;
}

/** Remove the mark that was clicked, merging its text back. */
export function clearMarkAt(target: EventTarget | null): boolean {
  const mark =
    target instanceof HTMLElement ? target.closest(`mark.${MARK}`) : null;
  if (!mark) return false;
  const parent = mark.parentNode!;
  while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
  parent.removeChild(mark);
  parent.normalize();
  return true;
}

export function clearAllMarks(root: HTMLElement) {
  root.querySelectorAll(`mark.${MARK}`).forEach((m) => clearMarkAt(m));
}

export function countMarks(root: HTMLElement) {
  return root.querySelectorAll(`mark.${MARK}`).length;
}
