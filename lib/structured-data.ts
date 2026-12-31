import { baseUrl } from "./utils";

const ORGANIZATION_ID = `${baseUrl}/#organization`;

/** Who Mori Prep is: Google uses this for the site name, logo and profiles. */
export const ORGANIZATION = {
  "@type": "EducationalOrganization",
  "@id": ORGANIZATION_ID,
  name: "Mori Prep",
  alternateName: ["Moriprep", "Mori Prep Mongolia"],
  url: `${baseUrl}/`,
  logo: `${baseUrl}/favicon/android-chrome-512x512.png`,
  description:
    "Mori Prep is a free, non-profit learning platform helping students prepare for the Digital SAT.",
  areaServed: { "@type": "Country", name: "Mongolia" },
  parentOrganization: {
    "@type": "Organization",
    name: "Bytecode",
    sameAs: "https://www.linkedin.com/company/bytecodemn",
  },
  founder: [
    {
      "@type": "Person",
      name: "Bilegt Amartuvshin",
      image: `${baseUrl}/people/bilegt-amartuvshin.jpg`,
      jobTitle: "Co-Founder",
    },
    {
      "@type": "Person",
      name: "Gundsambuu Ganzil",
      image: `${baseUrl}/people/Gundsambuu.png`,
      jobTitle: "Co-Founder",
    },
  ],
  sameAs: [
    "https://www.instagram.com/moriprep.xyz",
    "https://www.tiktok.com/@moriprep.xyz",
  ],
};

export const SITE_GRAPH = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
      name: "Mori Prep",
      alternateName: ["Moriprep", "moriprep.xyz"],
      url: `${baseUrl}/`,
      publisher: { "@id": ORGANIZATION_ID },
    },
    ORGANIZATION,
  ],
};
