const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(value, max));

const ADVANCED_HINTS = ["scalable", "distributed", "optimized", "architecture", "performance", "system design", "auth", "authorization", "microservice"];
const INTERMEDIATE_HINTS = ["built", "developed", "implemented", "integrated", "designed", "deployed", "api", "database"];
const BEGINNER_HINTS = ["learned", "basic", "familiar", "coursework", "beginner", "intro"];

const SKILL_SYNONYMS = {
  react: ["react.js"],
  node: ["node.js"],
  crm: ["salesforce", "hubspot", "zoho crm"],
  seo: ["search engine optimization"],
  sem: ["search engine marketing"],
  "project management": ["program management"],
};

const getContexts = (text = "", skill = "", synonyms = []) => {
  const normalized = text.toLowerCase();
  const contexts = [];

  [skill, ...synonyms].forEach((entry) => {
    let index = normalized.indexOf(entry);
    while (index !== -1) {
      contexts.push(normalized.slice(Math.max(0, index - 100), index + entry.length + 120));
      index = normalized.indexOf(entry, index + entry.length);
    }
  });

  return contexts;
};

const scoreContext = (context = "") => {
  if (ADVANCED_HINTS.some((hint) => context.includes(hint))) return { score: 88, level: "advanced" };
  if (INTERMEDIATE_HINTS.some((hint) => context.includes(hint))) return { score: 66, level: "intermediate" };
  if (BEGINNER_HINTS.some((hint) => context.includes(hint))) return { score: 38, level: "beginner" };
  return { score: 52, level: "intermediate" };
};

export const evaluateSkillDepthForSkill = ({ resumeText = "", projectEntries = [], skill = "" }) => {
  const normalizedSkill = skill.toLowerCase();
  const synonyms = SKILL_SYNONYMS[normalizedSkill] || [];
  const resumeContexts = getContexts(resumeText, normalizedSkill, synonyms);
  const projectContexts = projectEntries.flatMap((project) => getContexts(project.description || "", normalizedSkill, synonyms));
  const allContexts = [...resumeContexts, ...projectContexts];

  if (!allContexts.length) {
    return {
      skill,
      present: false,
      level: "missing",
      score: 0,
      reasoning: `${skill} was not supported clearly in the resume or project context.`,
    };
  }

  const best = allContexts.map(scoreContext).sort((a, b) => b.score - a.score)[0];
  const projectComboBonus = projectContexts.some((context) => /(api|auth|database|users|performance|dashboard|integration)/.test(context)) ? 8 : 0;
  const score = clamp(best.score + projectComboBonus);
  const level = score >= 80 ? "advanced" : score >= 55 ? "intermediate" : "beginner";

  return {
    skill,
    present: true,
    level,
    score,
    reasoning:
      level === "advanced"
        ? `${skill} appears in implementation-heavy contexts with system or complexity signals.`
        : level === "intermediate"
          ? `${skill} is used in practical work or projects, but depth looks moderate rather than system-level.`
          : `${skill} is mentioned, but the evidence looks limited to basic or early-stage usage.`,
  };
};

export const buildSkillDepthProfile = ({ resumeText = "", projectEntries = [], skills = [] }) =>
  skills.map((skill) => evaluateSkillDepthForSkill({ resumeText, projectEntries, skill }));
