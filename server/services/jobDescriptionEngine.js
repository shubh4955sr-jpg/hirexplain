const normalize = (value = "") => value.toLowerCase();

const ROLE_KEYWORDS = {
  frontend: ["frontend", "react", "ui", "javascript", "typescript", "css", "tailwind", "next.js"],
  backend: ["backend", "node", "express", "api", "database", "microservice", "sql", "mongodb"],
  fullstack: ["full stack", "fullstack", "end-to-end"],
  engineering: ["developer", "engineer", "software", "application"],
  sales: ["sales", "business development", "account executive", "account manager", "lead generation"],
  marketing: ["marketing", "seo", "sem", "campaign", "brand", "content"],
  finance: ["finance", "financial", "accounting", "forecast", "budget", "audit"],
  hr: ["recruiter", "recruitment", "talent", "hr", "human resources", "people operations"],
  design: ["designer", "design", "ui/ux", "ux", "figma", "wireframe"],
  operations: ["operations", "program manager", "delivery", "process", "coordination"],
};

const COMMON_SKILLS = [
  // Web / Frontend
  "javascript", "typescript", "react", "react.js", "vue", "vue.js", "angular", "svelte",
  "next.js", "nuxt", "html", "css", "tailwind", "bootstrap", "sass", "scss",
  "redux", "zustand", "webpack", "vite", "jquery",
  // Backend
  "node", "node.js", "express", "express.js", "fastapi", "django", "flask", "spring boot",
  "rest", "rest api", "graphql", "websocket", "microservice", "microservices",
  // Databases
  "mongodb", "mongoose", "sql", "mysql", "postgresql", "postgres", "sqlite",
  "redis", "firebase", "supabase", "dynamodb", "oracle",
  // Languages
  "python", "java", "c++", "c#", "go", "golang", "rust", "php", "ruby", "kotlin", "swift",
  // Cloud / DevOps
  "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "ci/cd", "github actions",
  "jenkins", "terraform", "linux", "nginx", "vercel", "netlify",
  // Testing
  "testing", "jest", "cypress", "mocha", "unit testing", "integration testing",
  // Tools
  "git", "github", "jira", "confluence", "figma", "postman",
  // Soft / Business skills
  "communication", "leadership", "teamwork", "problem solving", "analytical",
  "stakeholder management", "project management", "agile", "scrum", "kanban", "process improvement",
  "presentation", "customer success", "client management",
  // Data
  "data analysis", "machine learning", "deep learning", "nlp", "data science",
  "tableau", "power bi", "excel", "reporting",
  // Sales / Marketing
  "salesforce", "lead generation", "negotiation", "crm", "account management",
  "seo", "sem", "campaign management", "google analytics", "content strategy", "meta ads",
  "branding", "email marketing", "copywriting", "social media", "revenue growth",
  // Finance
  "financial modeling", "budgeting", "forecasting", "accounting", "audit", "tally",
  // HR
  "recruitment", "talent acquisition", "onboarding", "hr operations", "policy compliance",
  "employee engagement", "payroll",
  // Design
  "wireframing", "user research", "prototyping", "ui/ux", "adobe xd", "sketch",
  // Operations
  "operations", "supply chain", "logistics", "vendor management", "procurement",
];

const HIGH_PRIORITY_HINTS = ["must", "required", "mandatory", "strong", "expert", "deep experience"];
const MEDIUM_PRIORITY_HINTS = ["preferred", "plus", "good to have", "nice to have"];
const EXPERIENCE_PATTERN = /(\d+)\+?\s*(years|yrs)/i;

const inferPriority = (jd = "", skill = "") => {
  const normalized = normalize(jd);
  const skillIndex = normalized.indexOf(skill);
  if (skillIndex < 0) {
    return "low";
  }

  const context = normalized.slice(Math.max(0, skillIndex - 80), skillIndex + skill.length + 80);
  if (HIGH_PRIORITY_HINTS.some((hint) => context.includes(hint))) {
    return "high";
  }
  if (MEDIUM_PRIORITY_HINTS.some((hint) => context.includes(hint))) {
    return "medium";
  }
  return "medium";
};

const extractResponsibilities = (jdText = "") =>
  jdText
    .split(/\n|•|-/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 20)
    .filter((entry) => /(build|develop|lead|manage|design|own|deliver|support|optimize|coordinate|analyze)/i.test(entry))
    .slice(0, 6);

export const analyzeJobDescription = (jdText = "") => {
  const normalized = normalize(jdText);
  const roleType =
    Object.entries(ROLE_KEYWORDS)
      .map(([role, keywords]) => ({
        role,
        score: keywords.reduce((sum, keyword) => sum + Number(normalized.includes(keyword)), 0),
      }))
      .sort((a, b) => b.score - a.score)[0]?.role || "engineering";

  const skills = COMMON_SKILLS
    .filter((skill) => normalized.includes(skill))
    .map((skill) => ({ name: skill, priority: inferPriority(jdText, skill) }));

  const experienceMatch = jdText.match(EXPERIENCE_PATTERN);
  const expectedExperienceLevel = experienceMatch ? Number(experienceMatch[1]) : roleType === "engineering" ? 1 : 0;
  const keyResponsibilities = extractResponsibilities(jdText);

  return {
    skills,
    roleType,
    expectedExperienceLevel,
    keyResponsibilities,
    _rawText: jdText,
    expectations: {
      expectedExperienceLevel,
      keyResponsibilities,
    },
  };
};
