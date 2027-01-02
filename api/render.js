/**
 * Vercel serverless function: server-side SEO HTML for public pages.
 *
 * The React app renders everything in the browser, so the raw HTML that
 * crawlers (and the AdSense reviewer) first receive is an empty <div id="root">.
 * This function takes the built SPA shell (dist/app.html, see scripts/rename-shell.mjs) and injects, per URL:
 *   - a unique <title>, meta description, canonical, Open Graph tags
 *   - JSON-LD structured data
 *   - the real page content (H1, article HTML, links to posts) inside #root
 *
 * Visitors and bots receive exactly the same HTML. React's createRoot()
 * replaces the #root contents on load, and the head tags carry data-rh so
 * react-helmet-async takes them over, so the UI behaves as before.
 *
 * Unknown blog slugs return HTTP 404 (instead of a "soft 404" with 200).
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import embeddedShell from "./_shell.js";

const SITE_URL = "https://www.eduepic.xyz";
const SITE_NAME = "EduEpic";
const SITE_OWNER = "Rashid Hussain";
const API_BASE = (
  process.env.API_URL ||
  process.env.VITE_API_URL ||
  "https://api.eduepic.xyz/api/v1"
).replace(/\/+$/, "");
const DEFAULT_IMAGE = `${SITE_URL}/logo2.png`;
const DEFAULT_DESCRIPTION =
  "Fully funded scholarships, admission guides and student visa tips for international students, with eligibility, deadlines and step-by-step apply guides.";

const STATIC_PAGES = {
  "/": {
    title: "EduEpic: Scholarships & Study Abroad Guides for International Students",
    h1: "Scholarships and Study Abroad Guides for International Students",
    description: DEFAULT_DESCRIPTION,
    listPosts: true,
  },
  "/blog": {
    title: "Latest Scholarships & Study Abroad Articles | EduEpic",
    h1: "Latest Scholarship and Study Abroad Guides",
    description:
      "Browse the latest scholarship guides for Germany, UK, China and more, with deadlines, eligibility and how to apply.",
    listPosts: true,
  },
  "/categories": {
    title: "Scholarships by Country & Degree Level | EduEpic",
    h1: "Browse Scholarships by Category",
    listCategories: true,
    description:
      "Find scholarships and study abroad guides by country and degree level: Bachelor, Master, PhD and research internships.",
  },
  "/about": {
    showEmail: true,
    title: "About EduEpic: Who We Are & How We Verify Information",
    h1: "About EduEpic",
    description:
      "EduEpic is run by Rashid Hussain from Multan, Pakistan. Learn how we research and verify every scholarship and study abroad guide from official sources.",
  },
  "/contact": {
    showEmail: true,
    title: "Contact EduEpic",
    h1: "Contact Us",
    description:
      "Questions or corrections about a scholarship guide? Contact the EduEpic team by email or through our contact form.",
  },
  "/faq": {
    title: "Frequently Asked Questions | EduEpic",
    h1: "Frequently Asked Questions",
    description: "Answers to common questions about EduEpic, our scholarship guides and how to use the site.",
  },
  "/privacy": {
    showEmail: true,
    title: "Privacy Policy | EduEpic",
    h1: "Privacy Policy",
    description:
      "How EduEpic collects, uses and protects your data, including cookies, analytics and Google AdSense advertising.",
  },
  "/disclaimer": {
    title: "Disclaimer | EduEpic",
    h1: "Disclaimer",
    description:
      "EduEpic is an independent information website, not an official scholarship provider. Always confirm details on the official website before applying.",
  },
  "/terms": {
    title: "Terms of Use | EduEpic",
    h1: "Terms of Use",
    description: "The terms and conditions for using the EduEpic website and its content.",
  },
};

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Keep article HTML but drop anything executable. */
const sanitizeHtml = (html = "") =>
  String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");

/** The post title is the page's only H1; H1s inside article content become H2s. */
const demoteH1 = (html = "") =>
  String(html).replace(/<h1(\s[^>]*)?>/gi, "<h2$1>").replace(/<\/h1>/gi, "</h2>");

/** Remove stray trailing punctuation such as "Title 2026:". */
const cleanTitle = (title = "") => String(title).trim().replace(/[\s:;,\-|]+$/, "");

const categoryLabel = (cat) =>
  cat?.translations?.en?.name || cat?.name || (typeof cat?.slug === "string" ? cat.slug : "");

/** JSON for a <script> tag, safe against "</script>" inside strings. */
const jsonForScript = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

const absoluteUrl = (url) => {
  if (!url) return DEFAULT_IMAGE;
  if (/^https?:\/\//.test(url)) return url;
  const apiOrigin = API_BASE.replace(/\/api\/v\d+$/, "");
  return url.startsWith("/uploads/") ? `${apiOrigin}${url}` : `${SITE_URL}${url}`;
};

const getEnglish = (blog) => {
  const t = blog?.translations || {};
  return t.en || Object.values(t)[0] || null;
};

let templateCache = null;

/** A real SPA shell, not an auth/login page from Vercel Deployment Protection. */
const isValidShell = (html) =>
  typeof html === "string" && /<div id="root">\s*<\/div>/.test(html) && html.includes("/assets/");

/**
 * Load the built SPA shell. Never fetch it from the request host: on Vercel
 * that host can be a protected *.vercel.app deployment URL, which answers
 * with the Vercel login page instead of our HTML.
 *  1. the shell embedded at build time (api/_shell.js)
 *  2. dist/app.html bundled with the function (vercel.json includeFiles)
 *  3. the public production domain
 */
const getTemplate = async () => {
  if (templateCache) return templateCache;
  if (isValidShell(embeddedShell)) return (templateCache = embeddedShell);

  for (const file of [join(process.cwd(), "dist", "app.html"), join(process.cwd(), "app.html")]) {
    try {
      const html = await readFile(file, "utf8");
      if (isValidShell(html)) return (templateCache = html);
    } catch {
      // not bundled here, try next
    }
  }

  const res = await fetch(`${SITE_URL}/app.html`, {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  const html = res.ok ? await res.text() : "";
  if (!isValidShell(html)) throw new Error(`app.html unavailable (status ${res.status})`);
  return (templateCache = html);
};

const fetchJson = async (url) => {
  const res = await fetch(url, {
    headers: { "Accept-Language": "en", "X-Prerender": "1" },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404) return { notFound: true };
  if (!res.ok) throw new Error(`API ${res.status} for ${url}`);
  return res.json();
};

const getCategories = async () => {
  try {
    const json = await fetchJson(`${API_BASE}/categories`);
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
};

const categoryListHtml = (cats) => {
  const items = cats
    .filter((c) => c?.slug)
    .map((c) => {
      const desc = c.translations?.en?.description;
      return `<li><a href="/category/${encodeURIComponent(c.slug)}">${escapeHtml(categoryLabel(c))}</a>${
        desc ? `<p>${escapeHtml(desc)}</p>` : ""
      }</li>`;
    })
    .join("");
  return items ? `<ul>${items}</ul>` : "";
};

const getLatestPosts = async (query = "") => {
  try {
    const json = await fetchJson(`${API_BASE}/blogs?page=1&pageSize=24${query}`);
    return json?.data?.data || [];
  } catch {
    return [];
  }
};

const postListHtml = (posts) => {
  const items = posts
    .map((b) => {
      const en = getEnglish(b);
      if (!en?.slug) return "";
      return `<li><a href="/blog/${encodeURIComponent(en.slug)}">${escapeHtml(cleanTitle(en.title))}</a>${
        en.excerpt ? `<p>${escapeHtml(en.excerpt)}</p>` : ""
      }</li>`;
    })
    .join("");
  return items ? `<ul>${items}</ul>` : "";
};

const navHtml = `<nav aria-label="Main"><a href="/">Home</a> · <a href="/blog">Blog</a> · <a href="/categories">Categories</a> · <a href="/about">About</a> · <a href="/contact">Contact</a> · <a href="/faq">FAQ</a> · <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms</a> · <a href="/disclaimer">Disclaimer</a></nav>`;

const buildHead = ({ title, description, canonical, image, type, jsonLd = [], noIndex }) => {
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta data-rh="true" name="description" content="${escapeHtml(description)}" />`,
    noIndex ? `<meta data-rh="true" name="robots" content="noindex" />` : "",
    `<link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta data-rh="true" property="og:type" content="${type}" />`,
    `<meta data-rh="true" property="og:site_name" content="${SITE_NAME}" />`,
    `<meta data-rh="true" property="og:title" content="${escapeHtml(title)}" />`,
    `<meta data-rh="true" property="og:description" content="${escapeHtml(description)}" />`,
    `<meta data-rh="true" property="og:image" content="${escapeHtml(image)}" />`,
    `<meta data-rh="true" property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta data-rh="true" name="twitter:card" content="summary_large_image" />`,
    `<meta data-rh="true" name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta data-rh="true" name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta data-rh="true" name="twitter:image" content="${escapeHtml(image)}" />`,
    ...jsonLd.map((d) => `<script data-rh="true" type="application/ld+json">${jsonForScript(d)}</script>`),
  ];
  return tags.filter(Boolean).join("\n    ");
};

/**
 * Embed the post the page was rendered from, so the React app can show it
 * immediately instead of replacing the server HTML with a loader while it
 * fetches the same post again (Google's renderer could see an empty page).
 */
export const blogDataScript = (slug, blog, related = []) => {
  const stripContent = (b) => {
    const copy = { ...b, translations: { ...(b?.translations || {}) } };
    for (const [lng, tr] of Object.entries(copy.translations)) {
      if (tr && typeof tr === "object") copy.translations[lng] = { ...tr, content: "" };
    }
    return copy;
  };
  const json = JSON.stringify({ slug, blog, related: related.map(stripContent) })
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return `<script id="__EDUEPIC_BLOG__" type="application/json">${json}</script>`;
};

export const renderPage = (template, { head, body }) => {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta[^>]*name="description"[^>]*>/gi, "");
  html = html.replace("</head>", `    ${head}\n  </head>`);
  html = html.replace(/<div id="root">\s*<\/div>/, `<div id="root">${body}</div>`);
  return html;
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: DEFAULT_IMAGE,
};

/** Related posts first, then latest posts, without the current one: internal links for crawlers. */
/** Small stable hash, so each post starts the list at a different place. */
const hashString = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
};

/**
 * Related guides: the API's related posts first, then other posts (same
 * category first), rotated per post so older guides also get links instead
 * of every page linking to the same newest posts.
 */
export const relatedHtml = (currentSlug, related, latest, max = 8) => {
  const seen = new Set([currentSlug]);
  const pick = [];
  const add = (b) => {
    const s = getEnglish(b)?.slug;
    if (!s || seen.has(s) || pick.length >= max) return;
    seen.add(s);
    pick.push(b);
  };
  related.forEach(add);
  const pool = latest.filter((b) => {
    const s = getEnglish(b)?.slug;
    return s && !seen.has(s);
  });
  if (pool.length) {
    const start = hashString(String(currentSlug)) % pool.length;
    [...pool.slice(start), ...pool.slice(0, start)].forEach(add);
  }
  return pick.length ? `<section><h2>Related guides</h2>${postListHtml(pick)}</section>` : "";
};

export const buildBlogPage = (blog, slug, related = [], latest = []) => {
  const en = getEnglish(blog);
  const title = cleanTitle(en.metaTitle || en.title);
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const description = en.metaDescription || en.excerpt || DEFAULT_DESCRIPTION;
  const canonical = `${SITE_URL}/blog/${encodeURIComponent(en.slug || slug)}`;
  const image = absoluteUrl(blog.featuredImage);
  const published = blog.publishedAt || blog.createdAt;
  const modified = blog.updatedAt || published;
  // Single-author site: generic account names fall back to the owner.
  const rawAuthor = String(blog.author?.name || "").trim();
  const authorName = rawAuthor && !/(admin|unknown)/i.test(rawAuthor) ? rawAuthor : SITE_OWNER;
  const category = blog.category && typeof blog.category === "object" ? blog.category : null;
  const categoryName = categoryLabel(category);
  const categorySlug = blog.categorySlug || category?.slug;

  const crumbs = [
    { name: "Blog", item: `${SITE_URL}/blog` },
    ...(categorySlug && categoryName ? [{ name: categoryName, item: `${SITE_URL}/category/${categorySlug}` }] : []),
    { name: cleanTitle(en.title), item: canonical },
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: cleanTitle(en.title),
      description,
      image,
      datePublished: published,
      dateModified: modified,
      author: { "@type": "Person", name: authorName, url: `${SITE_URL}/about` },
      publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: DEFAULT_IMAGE } },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
    },
  ];

  const dateText = published ? new Date(published).toISOString().slice(0, 10) : "";
  const showUpdated =
    published && modified && new Date(modified).getTime() - new Date(published).getTime() > 86400000;
  const updatedText = showUpdated ? new Date(modified).toISOString().slice(0, 10) : "";
  const body = `${navHtml}
<main>
<article>
<nav aria-label="Breadcrumb"><a href="/blog">Blog</a>${
    categorySlug && categoryName ? ` › <a href="/category/${escapeHtml(categorySlug)}">${escapeHtml(categoryName)}</a>` : ""
  }</nav>
<h1>${escapeHtml(cleanTitle(en.title))}</h1>
<p>By ${escapeHtml(authorName)}${dateText ? ` · <time datetime="${escapeHtml(published)}">${dateText}</time>` : ""}${
    updatedText ? ` · Updated <time datetime="${escapeHtml(modified)}">${updatedText}</time>` : ""
  }</p>
${blog.featuredImage ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(cleanTitle(en.title))}" />` : ""}
${sanitizeHtml(demoteH1(en.content || ""))}
<aside aria-label="About the author"><p><strong>Written by ${escapeHtml(authorName)}</strong></p><p>${
    authorName === SITE_OWNER
      ? "Rashid runs EduEpic from Multan, Pakistan. Every guide is checked against the official university, embassy or government website before it is published."
      : "Every EduEpic guide is checked against the official university, embassy or government website before it is published."
  } Always confirm deadlines on the official site before you apply.</p><p><a href="/about">About EduEpic</a> · <a href="/contact">Report a correction</a></p></aside>
</article>
${relatedHtml(en.slug || slug, related, latest)}
</main>`;

  return {
    head: buildHead({ title: fullTitle, description, canonical, image, type: "article", jsonLd }),
    body,
  };
};

export const buildCategoryPage = (cat, slug, posts) => {
  const name = categoryLabel(cat) || slug;
  const desc =
    cat?.translations?.en?.description ||
    `Scholarships and study abroad guides in ${name}: eligibility, deadlines and how to apply.`;
  const canonical = `${SITE_URL}/category/${encodeURIComponent(slug)}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Categories", item: `${SITE_URL}/categories` },
        { "@type": "ListItem", position: 2, name, item: canonical },
      ],
    },
  ];
  const body = `${navHtml}
<main>
<nav aria-label="Breadcrumb"><a href="/categories">Categories</a></nav>
<h1>${escapeHtml(name)}</h1>
<p>${escapeHtml(desc)}</p>
${postListHtml(posts)}
</main>`;
  return {
    head: buildHead({
      title: `${name}: Scholarships & Guides | ${SITE_NAME}`,
      description: desc,
      canonical,
      image: DEFAULT_IMAGE,
      type: "website",
      jsonLd,
      // A category without posts is thin content; keep it out of the index.
      noIndex: posts.length === 0,
    }),
    body,
  };
};

export const buildStaticPage = (path, page, posts = [], cats = []) => {
  const canonical = `${SITE_URL}${path === "/" ? "/" : path}`;
  const jsonLd =
    path === "/"
      ? [
          organizationSchema,
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE_NAME,
            url: SITE_URL,
            potentialAction: {
              "@type": "SearchAction",
              target: `${SITE_URL}/search?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          },
        ]
      : [];
  const body = `${navHtml}
<main>
<h1>${escapeHtml(page.h1)}</h1>
<p>${escapeHtml(page.description)}</p>${page.showEmail ? `
<p>Email: <a href="mailto:eduepic72@gmail.com">eduepic72@gmail.com</a></p>` : ""}
${page.listPosts ? postListHtml(posts) : ""}
${page.listCategories ? categoryListHtml(cats) : ""}
</main>`;
  return {
    head: buildHead({ title: page.title, description: page.description, canonical, image: DEFAULT_IMAGE, type: "website", jsonLd }),
    body,
  };
};

export default async function handler(req, res) {
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
  const url = new URL(req.url, `${proto}://${req.headers.host || "www.eduepic.xyz"}`);
  // A category URL must never be treated as a blog slug (Vercel also passes
  // the rewrite's named path parameter as a query parameter).
  const slug = url.searchParams.get("category") ? null : url.searchParams.get("slug");
  const rawPath = url.searchParams.get("path") || "/";
  const path = rawPath === "/" ? "/" : `/${rawPath.replace(/^\/+|\/+$/g, "")}`;

  let template;
  try {
    template = await getTemplate();
  } catch (err) {
    console.error(err);
    res.statusCode = 503;
    res.setHeader("Retry-After", "60");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Temporarily unavailable");
  }

  const send = (status, html, cache = "public, max-age=0, s-maxage=600, stale-while-revalidate=86400") => {
    res.statusCode = status;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", cache);
    res.end(html);
  };

  try {
    if (slug) {
      const json = await fetchJson(`${API_BASE}/blogs/${encodeURIComponent(slug)}`);
      const blog = json?.data?.blog;
      if (json.notFound || !blog || !getEnglish(blog)) {
        const page = {
          head: buildHead({
            title: `Page not found | ${SITE_NAME}`,
            description: DEFAULT_DESCRIPTION,
            canonical: `${SITE_URL}/blog`,
            image: DEFAULT_IMAGE,
            type: "website",
            noIndex: true,
          }),
          body: `${navHtml}<main><h1>Page not found</h1><p><a href="/blog">Browse all guides</a></p></main>`,
        };
        return send(404, renderPage(template, page), "public, max-age=0, s-maxage=60");
      }
      const blogCategory = blog.categorySlug || blog.category?.slug;
      let latest = blogCategory ? await getLatestPosts(`&category=${encodeURIComponent(blogCategory)}`) : [];
      if (latest.length < 8) latest = [...latest, ...(await getLatestPosts())];
      const related = json?.data?.related || [];
      const html = renderPage(template, buildBlogPage(blog, slug, related, latest));
      return send(200, html.replace("</body>", () => `${blogDataScript(slug, blog, related)}\n</body>`));
    }

    const categorySlug = url.searchParams.get("category");
    if (categorySlug) {
      const json = await fetchJson(`${API_BASE}/categories/${encodeURIComponent(categorySlug)}`);
      if (json.notFound || !json?.data) {
        return send(404, template, "public, max-age=0, s-maxage=60");
      }
      const posts = await getLatestPosts(`&category=${encodeURIComponent(categorySlug)}`);
      return send(200, renderPage(template, buildCategoryPage(json.data, categorySlug, posts)));
    }

    const page = STATIC_PAGES[path];
    if (!page) {
      // Unknown URL: return a real 404 (not a "soft 404" with status 200).
      const notFound = {
        head: buildHead({
          title: `Page not found | ${SITE_NAME}`,
          description: DEFAULT_DESCRIPTION,
          canonical: SITE_URL + "/",
          image: DEFAULT_IMAGE,
          type: "website",
          noIndex: true,
        }),
        body: `${navHtml}<main><h1>Page not found</h1><p><a href="/blog">Browse all guides</a></p></main>`,
      };
      return send(404, renderPage(template, notFound), "public, max-age=0, s-maxage=60");
    }
    const posts = page.listPosts ? await getLatestPosts() : [];
    const cats = page.listCategories ? await getCategories() : [];
    return send(200, renderPage(template, buildStaticPage(path, page, posts, cats)));
  } catch (err) {
    // API down or slow: fall back to the plain SPA shell so the site still works.
    console.error("render error", err);
    return send(200, template, "public, max-age=0, s-maxage=30");
  }
}
