// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { modernizeMathML } from "./mathml";

const render = (inner: string) => {
  const div = document.createElement("div");
  div.innerHTML = `<math>${inner}</math>`;
  modernizeMathML(div);
  return div;
};

describe("modernizeMathML", () => {
  it("draws parentheses by default", () => {
    const div = render("<mi>g</mi><mfenced><mi>x</mi></mfenced>");
    expect(div.textContent).toBe("g(x)");
    expect(div.querySelector("mfenced")).toBeNull();
  });

  it("restores both bars of an absolute value, whichever side was blanked", () => {
    expect(render('<mfenced open close="|"><mn>22</mn></mfenced>').textContent).toBe("|22|");
    expect(render('<mfenced close="|" open><mn>22</mn></mfenced>').textContent).toBe("|22|");
    expect(render('<mfenced open="|" close=""><mn>22</mn></mfenced>').textContent).toBe("|22|");
  });

  it("handles nested brackets and separators", () => {
    expect(render("<mfenced><mfenced><mi>a</mi></mfenced><mi>b</mi></mfenced>").textContent).toBe("((a),b)");
  });

  it("puts a bar over a line segment", () => {
    const div = render('<menclose notation="top"><mi>Q</mi><mi>R</mi></menclose>');
    const row = div.querySelector("mrow")!;
    expect(row.textContent).toBe("QR");
    expect(row.getAttribute("style")).toContain("border-top");
    expect(div.querySelector("menclose")).toBeNull();
  });

  it("creates MathML elements, not HTML ones", () => {
    const mo = render("<mfenced><mi>x</mi></mfenced>").querySelector("mo")!;
    expect(mo.namespaceURI).toBe("http://www.w3.org/1998/Math/MathML");
  });
});
