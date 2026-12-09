export const SITE_CONFIG = {
  name: "EduEpic",
  domain: "https://www.eduepic.xyz",
  description:
    "Fully funded scholarships, admission guides and student visa tips for international students, with eligibility, deadlines and step-by-step apply guides.",
  logo: "/logo2.png",
  email: "eduepic72@gmail.com",
  owner: "Rashid Hussain",
  twitterHandle: "@eduepic",
  // Add real profile URLs here (e.g. facebook: "https://facebook.com/yourpage").
  // Only listed profiles are shown in the footer.
  socials: {} as Record<string, string>,
  gaId: "G-XXXXXXXXXX",
  gtmId: "GTM-XXXXXXX",
  adsenseId: "ca-pub-4546001800060623",
};

export const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || "/api/v1";
