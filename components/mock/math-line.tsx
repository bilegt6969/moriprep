import { splitPowers } from "@/lib/mock/math-format";

export function MathLine({ text }: { text: string }) {
  return (
    <>
      {splitPowers(text).map((p, i) => (p.sup ? <sup key={i}>{p.text}</sup> : <span key={i}>{p.text}</span>))}
    </>
  );
}
