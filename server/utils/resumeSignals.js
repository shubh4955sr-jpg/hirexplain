const URL_REGEX = /https?:\/\/[^\s)]+|www\.[^\s)]+/gi;
const METRIC_REGEX = /\b\d+%|\b\d+\+|\b\d+\s?(users|projects|teams|clients|features|days|months|years)\b/gi;

const SECTION_PATTERNS = {
  skills: "(skills|tech stack|technical skills|tools)",
  projects: "(projects|project experience|portfolio|campaigns|achievements|case studies|key achievements)",
  experience: "(experience|work history|employment|internship)",
  education: "(education|academic|certifications|training|courses)",
  summary: "(summary|profile|professional summary|objective)",
};

const DEPTH_KEYWORDS = {
  advanced: ["scalable", "distributed", "optimized", "architecture", "performance", "system design"],
  intermediate: ["built", "developed", "implemented", "integrated", "designed", "deployed"],
  beginner: ["learned", "basic", "familiar", "coursework", "beginner"],
};

const getSectionContent = (text, titlePattern) => {
  const regex = new RegExp(`${titlePattern}[\\s\\S]{0,1200}`, "i");
  const match = text.match(regex);
  return match?.[0] || "";
};

export const extractLinks = (resumeText = "") => {
  const rawLinks = resumeText.match(URL_REGEX) || [];
  const normalizedLinks = rawLinks.map((entry) => (entry.startsWith("http") ? entry : `https://${entry}`));
  const github = normalizedLinks.filter((entry) => entry.toLowerCase().includes("github.com"));
  const leetcode = normalizedLinks.filter((entry) => entry.toLowerCase().includes("leetcode.com"));
  const linkedin = normalizedLinks.filter((entry) => entry.toLowerCase().includes("linkedin.com"));
  const portfolio = normalizedLinks.filter(
    (entry) => !github.includes(entry) && !leetcode.includes(entry) && !linkedin.includes(entry)
  );

  return {
    all: [...new Set(normalizedLinks)],
    github: [...new Set(github)],
    leetcode: [...new Set(leetcode)],
    linkedin: [...new Set(linkedin)],
    portfolio: [...new Set(portfolio)],
  };
};

export const extractMetrics = (resumeText = "") => resumeText.match(METRIC_REGEX) || [];

export const detectSections = (resumeText = "") =>
  Object.fromEntries(
    Object.entries(SECTION_PATTERNS).map(([key, pattern]) => [key, getSectionContent(resumeText, pattern)])
  );

export const detectSkillDepth = (resumeText = "") => {
  const normalized = resumeText.toLowerCase();
  return {
    beginner: DEPTH_KEYWORDS.beginner.reduce((count, keyword) => count + Number(normalized.includes(keyword)), 0),
    intermediate: DEPTH_KEYWORDS.intermediate.reduce((count, keyword) => count + Number(normalized.includes(keyword)), 0),
    advanced: DEPTH_KEYWORDS.advanced.reduce((count, keyword) => count + Number(normalized.includes(keyword)), 0),
  };
};

export const detectLiveProjectSignal = (resumeText = "", links = {}) =>
  /(deployed|live|production|real users|customer|client-facing)/i.test(resumeText) ||
  Boolean(links.portfolio?.length);

export const detectSectionPresence = (sections = {}) =>
  Object.values(sections).reduce((count, value) => count + Number(Boolean(value)), 0);
