/**
 * Serves /sitemap.xml and /rss.xml from Vercel's edge cache.
 *
 * The backend can be slow to answer (cold starts, rate limits), and Google
 * reports "Couldn't fetch" when a sitemap request times out. This function
 * fetches the XML from the API and lets Vercel's CDN keep a copy for an hour
 * (and serve the old copy for up to a day while it refreshes), so crawlers
 * always get a fast 200 response.
 */
const API_ORIGIN = "https://api.eduepic.xyz";
const FEEDS = {
  sitemap: { path: "/sitemap.xml", type: "application/xml; charset=utf-8" },
  rss: { path: "/rss.xml", type: "application/rss+xml; charset=utf-8" },
};

export default async function handler(req, res) {
  const url = new URL(req.url, "https://www.eduepic.xyz");
  const feed = FEEDS[url.searchParams.get("feed")] || FEEDS.sitemap;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    const upstream = await fetch(`${API_ORIGIN}${feed.path}`, { signal: controller.signal });
    clearTimeout(timer);
    const body = await upstream.text();

    if (!upstream.ok || !body.trimStart().startsWith("<?xml")) {
      throw new Error(`Upstream returned ${upstream.status}`);
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", feed.type);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
    res.end(body.trimStart());
  } catch (err) {
    console.error("sitemap proxy error", err);
    // Short-lived error so the CDN retries soon; a stale cached copy is served if one exists.
    res.statusCode = 503;
    res.setHeader("Retry-After", "60");
    res.setHeader("Cache-Control", "no-store");
    res.end("Sitemap temporarily unavailable");
  }
}
