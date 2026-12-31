/**
 * Structured data for search engines. A plain script tag, so it is in the
 * HTML they download; next/script would only add it after the page runs.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
