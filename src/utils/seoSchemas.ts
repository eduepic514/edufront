import { SITE_CONFIG } from "../constants/site";
import { BlogPost } from "../types/blog";

/** Absolute URL for images that may already be absolute (e.g. Cloudinary). */
const absoluteUrl = (url?: string) => {
  if (!url) return `${SITE_CONFIG.domain}${SITE_CONFIG.logo}`;
  return /^https?:\/\//.test(url) ? url : `${SITE_CONFIG.domain}${url}`;
};

export const organizationSchema = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_CONFIG.name,
  url: SITE_CONFIG.domain,
  logo: `${SITE_CONFIG.domain}${SITE_CONFIG.logo}`,
});

export const websiteSchema = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_CONFIG.name,
  url: SITE_CONFIG.domain,
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_CONFIG.domain}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
});

export const breadcrumbSchema = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, idx) => ({
    "@type": "ListItem",
    position: idx + 1,
    name: item.name,
    item: item.url,
  })),
});

export const articleSchema = (blog: BlogPost, title: string, description: string, url: string) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: title,
  description,
  image: absoluteUrl(blog.featuredImage),
  datePublished: blog.publishedAt,
  dateModified: blog.updatedAt,
  author: {
    "@type": "Person",
    name:
      blog.author?.name && !/^(admin|unknown)$/i.test(blog.author.name.trim())
        ? blog.author.name
        : SITE_CONFIG.owner,
    url: `${SITE_CONFIG.domain}/about`,
  },
  publisher: {
    "@type": "Organization",
    name: SITE_CONFIG.name,
    logo: { "@type": "ImageObject", url: `${SITE_CONFIG.domain}${SITE_CONFIG.logo}` },
  },
  mainEntityOfPage: { "@type": "WebPage", "@id": url },
});

export const faqSchema = (items: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: { "@type": "Answer", text: item.answer },
  })),
});
