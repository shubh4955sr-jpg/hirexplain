const COMPLEXITY_PATTERN = /(backend|auth|api|database|performance|optimized|role-based|integration|scalable|distributed)/i;
const REAL_WORLD_PATTERN = /(deployed|live|production|users|client|customer|payment|portal|dashboard|platform|admin)/i;
const TUTORIAL_PATTERN = /(clone|tutorial|basic|sample|demo|practice|weather app|todo)/i;

export const classifyProject = ({ description = "", hasLiveProject = false }) => {
  const metrics = description.match(/\b\d+%|\b\d+\+|\b\d+\s?(users|clients|features|projects)\b/gi) || [];
  const hasComplexity = COMPLEXITY_PATTERN.test(description);
  const hasRealWorld = REAL_WORLD_PATTERN.test(description) || hasLiveProject;
  const looksTutorial = TUTORIAL_PATTERN.test(description);

  if ((hasLiveProject || hasRealWorld) && hasComplexity) {
    return "Tier 1";
  }
  if (!looksTutorial && (hasComplexity || metrics.length || hasRealWorld)) {
    return "Tier 2";
  }
  return "Tier 3";
};

export const evaluateProjects = ({ projectEntries = [], projectText = "", hasLiveProject = false, jdSkills = [] }) => {
  const entries = projectEntries.length
    ? projectEntries
    : projectText
      ? [{ name: "Primary project", description: projectText.slice(0, 1200) }]
      : [];

  const tiers = entries.map((entry) => classifyProject({ description: entry.description, hasLiveProject }));
  const normalizedJdSkills = jdSkills.map((skill) => skill.toLowerCase());
  return {
    tier1: tiers.filter((tier) => tier === "Tier 1").length,
    tier2: tiers.filter((tier) => tier === "Tier 2").length,
    tier3: tiers.filter((tier) => tier === "Tier 3").length,
    jdAlignedProjects: entries.filter((entry) =>
      normalizedJdSkills.some((skill) => (entry.description || "").toLowerCase().includes(skill))
    ).length,
    projects: entries.map((entry, index) => ({
      name: entry.name,
      tier: tiers[index],
      summary: entry.description.slice(0, 220),
      jdSkillsUsed: normalizedJdSkills.filter((skill) => (entry.description || "").toLowerCase().includes(skill)).slice(0, 6),
    })),
  };
};
