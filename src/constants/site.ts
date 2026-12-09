export const SITE_CONFIG = {
  name: "EduEpic",
  domain: "https://www.eduepic.xyz",
  description:
    "Fully funded scholarships, admission guides and student visa tips for international students, with eligibility, deadlines and step-by-step apply guides.",
  logo: "/logo2.png",
  twitterHandle: "@eduepic",
  socials: {
    facebook: "https://facebook.com/eduepic",
    twitter: "https://twitter.com/eduepic",
    instagram: "https://instagram.com/eduepic",
    linkedin: "https://linkedin.com/company/eduepic",
    youtube: "https://youtube.com/@eduepic",
  },
  gaId: "G-XXXXXXXXXX",
  gtmId: "GTM-XXXXXXX",
  adsenseId: "ca-pub-4546001800060623",
};

export const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || "/api/v1";
