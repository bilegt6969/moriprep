/**
 * The math bank uses two MathML 3 elements that Chrome, Edge and Brave do not
 * draw. They show the contents and silently drop the rest: <mfenced> loses its
 * brackets, so "g(x) = |x + 18|" reads "gx = x + 18", and <menclose> loses the
 * bar over a line segment. This rewrites both with elements every browser draws.
 *
 * Changes the given element in place.
 */
export function modernizeMathML(root: ParentNode): void {
  const make = (from: Element, tag: string, text?: string) => {
    const el = from.ownerDocument.createElementNS(from.namespaceURI, tag);
    if (text !== undefined) el.textContent = text;
    return el;
  };

  // Innermost first, so nested brackets are already done when moved.
  for (const el of Array.from(root.querySelectorAll("mfenced")).reverse()) {
    let open = el.getAttribute("open");
    let close = el.getAttribute("close");
    // The import blanked one side of every absolute value: open="" close="|".
    if (!open && close === "|") open = "|";
    if (!close && open === "|") close = "|";
    open ??= "(";
    close ??= ")";
    const separators = (el.getAttribute("separators") ?? ",").replace(/\s/g, "");

    const fence = (text: string, form: string) => {
      const mo = make(el, "mo", text);
      mo.setAttribute("fence", "true");
      mo.setAttribute("form", form);
      return mo;
    };
    const row = make(el, "mrow");
    if (open) row.append(fence(open, "prefix"));
    Array.from(el.children).forEach((child, i) => {
      if (i > 0 && separators) {
        row.append(make(el, "mo", separators[Math.min(i - 1, separators.length - 1)]));
      }
      row.append(child);
    });
    if (close) row.append(fence(close, "postfix"));
    el.replaceWith(row);
  }

  for (const el of Array.from(root.querySelectorAll('menclose[notation="top"]')).reverse()) {
    // A border, because Chrome does not stretch an overbar without a math font.
    const row = make(el, "mrow");
    row.append(...Array.from(el.childNodes));
    row.setAttribute("style", "border-top: 1px solid; padding-top: 1px");
    el.replaceWith(row);
  }
}
