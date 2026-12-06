import { notFound } from "next/navigation";

// TEMPORARY dev-only preview route for screenshots. Delete before committing.
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <>{children}</>;
}
