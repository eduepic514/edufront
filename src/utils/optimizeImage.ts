/**
 * Ask Cloudinary for a resized, auto-format (WebP/AVIF), auto-quality copy of
 * an image. Other hosts, and URLs that already carry transformations, are
 * returned unchanged.
 */
export const optimizeImage = (url: string, width: number): string => {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  const [before, after] = url.split("/upload/");
  // Skip if a transformation segment is already present (e.g. "w_800,..." or "f_auto").
  if (/^[a-z]{1,3}_[^/]+\//.test(after)) return url;
  return `${before}/upload/f_auto,q_auto,c_limit,w_${width}/${after}`;
};
