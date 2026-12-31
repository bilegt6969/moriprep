import OpengraphImage from "components/opengraph-image";

export const alt = "Mori Prep: free Digital SAT practice and lessons";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return await OpengraphImage();
}
