import { extractGithubUsername, fetchGithubRepos } from "./githubService.js";
import { calculateEvidenceScore, calculateTrustScore } from "./evidenceEngine.js";
import { evaluateProjects } from "./projectValidationEngine.js";
import { calculateGrowth } from "./growthEngine.js";
import { generateHiringDecision } from "./decisionEngine.js";
import {
  generateImprovementSimulation,
  generateRoadmap,
  generateWhyNotSelected,
} from "./candidateFeedbackEngine.js";
import { analyzeJobDescription } from "./jobDescriptionEngine.js";
import { calculateConfidenceScore, confidenceBand } from "./confidenceEngine.js";
import { buildSkillDepthProfile } from "./skillDepthEngine.js";
import { detectLiveProjectSignal, detectSectionPresence } from "../utils/resumeSignals.js";

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(value, max));
const round = (value) => Math.round(value);
const unique = (items = []) => [...new Set(items.filter(Boolean))];
const normalizeText = (text = "") => text.toLowerCase();

const ROLE_FAMILY_ALIASES = {
  fullstack: "engineering",
};

const EXPERIENCE_WEIGHTS = {
  fresher: {
    skillMatch: 0.4,
    projects: 0.4,
    growth: 0.2,
  },
  experienced: {
    skillMatch: 0.3,
    projects: 0.25,
    experience: 0.3,
    realWorld: 0.15,
  },
};

const ROLE_WEIGHTS = {
  frontend: { projectBoost: 8, experienceBoost: 2, skillBoost: 10 },
  backend: { projectBoost: 10, experienceBoost: 4, skillBoost: 8 },
  engineering: { projectBoost: 8, experienceBoost: 4, skillBoost: 6 },
  sales: { projectBoost: 4, experienceBoost: 10, skillBoost: 4 },
  marketing: { projectBoost: 6, experienceBoost: 8, skillBoost: 4 },
  finance: { projectBoost: 4, experienceBoost: 10, skillBoost: 6 },
  hr: { projectBoost: 2, experienceBoost: 10, skillBoost: 4 },
  design: { projectBoost: 10, experienceBoost: 5, skillBoost: 5 },
  operations: { projectBoost: 5, experienceBoost: 10, skillBoost: 4 },
  corporate: { projectBoost: 4, experienceBoost: 8, skillBoost: 4 },
};

const inferCandidateType = (experienceText = "") => {
  const explicit = experienceText.match(/(\d+)\+?\s*(years|yrs)/i);
  const years = explicit ? Number(explicit[1]) : /\b20\d{2}\b/g.test(experienceText) ? 1 : 0;
  return years < 1 ? "Fresher" : "Experienced";
};

const ACTION_VERBS = [
  "built", "developed", "designed", "led", "managed", "delivered",
  "improved", "reduced", "increased", "optimized", "launched", "created",
  "shipped", "owned", "scaled", "migrated", "automated", "integrated",
  "architected", "mentored", "deployed", "implemented",
];

const WEAK_PHRASES = [
  "responsible for", "worked on", "helped with", "assisted in",
  "participated in", "was involved", "duties included",
];

const CERT_KEYWORDS = [
  "aws certified", "google certified", "microsoft certified", "pmp",
  "scrum master", "cfa", "cpa", "gcp", "azure certified",
  "certification", "certified", "certificate", "bootcamp",
];

const ROLE_CRITICAL_SECTIONS = {
  frontend:    ["skills", "projects", "experience"],
  backend:     ["skills", "projects", "experience"],
  engineering: ["skills", "projects", "experience"],
  design:      ["skills", "projects"],
  sales:       ["experience", "summary"],
  marketing:   ["experience", "skills", "summary"],
  finance:     ["experience", "education"],
  hr:          ["experience", "education"],
  operations:  ["experience", "summary"],
  corporate:   ["experience", "education", "summary"],
};

const getExperienceScore = ({ parsedResume, candidateType, roleType, jdAnalysis = {} }) => {
  const expText = normalizeText(parsedResume.sections.experience || "");
  const fullText = normalizeText(parsedResume.text);
  const metrics = parsedResume.metrics;

  if (candidateType === "Fresher") {
    const hasInternship = /(internship|intern|trainee)/i.test(expText);
    const metricBonus = Math.min(metrics.length * 3, 15);
    const projectBonus = parsedResume.sections.projects ? 10 : 0;
    return clamp(20 + (hasInternship ? 20 : 0) + metricBonus + projectBonus);
  }

  // 1. Years of experience vs JD expectation (25 pts)
  const yearsMatch = fullText.match(/(\d+)\+?\s*(years|yrs)/i);
  const years = yearsMatch ? parseInt(yearsMatch[1]) : 0;
  const expectedYears = jdAnalysis?.expectedExperienceLevel || 0;
  let yearsScore = 0;
  if (expectedYears > 0 && years >= expectedYears) {
    yearsScore = 25;
  } else if (years > 0) {
    yearsScore = Math.min(years * 4, 20);
  }

  // 2. Ownership language quality (20 pts — requires multiple ownership words)
  const OWNERSHIP_WORDS = ["owned", "led", "managed", "architected", "designed", "built", "delivered", "shipped", "developed", "launched"];
  const ownershipHits = OWNERSHIP_WORDS.filter(w => expText.includes(w)).length;
  const ownershipScore = ownershipHits >= 3 ? 20 : ownershipHits >= 2 ? 12 : ownershipHits >= 1 ? 6 : 0;

  // 3. Quantified impact in the experience section specifically (20 pts)
  const expMetrics = (expText.match(/\b\d+%|\b\d+\+|\b\d+\s?(users|clients|teams|features)/gi) || []);
  const metricsScore = Math.min(expMetrics.length * 5, 20);

  // 4. JD-relevant skills appearing in experience section (20 pts)
  const jdSkills = (jdAnalysis?.skills || []).map(s => s.name);
  const relevantSkillsInExp = jdSkills.length > 0
    ? jdSkills.filter(skill => expText.includes(skill)).length
    : 0;
  const relevanceScore = jdSkills.length > 0
    ? Math.round((relevantSkillsInExp / jdSkills.length) * 20)
    : 10;

  // 5. Career progression signals (10 pts)
  const SENIOR_SIGNALS = ["senior", "lead", "principal", "staff", "manager", "head of", "director", "architect"];
  const progressionScore = SENIOR_SIGNALS.some(s => fullText.includes(s)) ? 10 : 0;

  // 6. Role boost (capped at 5 to prevent score inflation)
  const roleBoost = Math.min(ROLE_WEIGHTS[roleType]?.experienceBoost || 0, 5);

  return clamp(yearsScore + ownershipScore + metricsScore + relevanceScore + progressionScore + roleBoost);
};

const calculateBehaviorScore = ({ parsedResume }) => {
  const sectionScore = detectSectionPresence(parsedResume.sections) * 10;
  const summaryBonus = parsedResume.sections.summary ? 10 : 0;
  const structureBonus = parsedResume.sections.projects && parsedResume.sections.experience ? 12 : 0;
  return clamp(sectionScore + summaryBonus + structureBonus + Math.min(parsedResume.metrics.length * 3, 16));
};

const calculateAntiGamingRisk = ({ parsedResume, matchedSkills = [], missingSkills = [], projectEvaluation }) => {
  const normalized = normalizeText(parsedResume.text);
  const stuffingHits = (normalized.match(/\b(?:react|node|python|sql|aws|javascript|typescript)\b/g) || []).length;
  const keywordStuffingPenalty = Math.max(stuffingHits - 22, 0) * 1.8;
  const repeatedProjectPenalty = Math.max((projectEvaluation.tier3 || 0) - 1, 0) * 10;
  const unrealisticMetricPenalty = (parsedResume.metrics || []).filter((metric) => /\b\d{4,}%/.test(metric)).length * 20;
  const mismatchPenalty = missingSkills.length >= 4 && matchedSkills.length <= 1 ? 10 : 0;
  const exaggeratedClaimsPenalty = /(expert|guru|mastered|ninja|rockstar)/i.test(parsedResume.text) ? 10 : 0;

  return clamp(
    keywordStuffingPenalty +
      repeatedProjectPenalty +
      unrealisticMetricPenalty +
      mismatchPenalty +
      exaggeratedClaimsPenalty
  );
};

const calculateRealWorldScore = ({ projectEvaluation, candidateType, roleType }) => {
  const base =
    projectEvaluation.tier1 * 34 +
    projectEvaluation.tier2 * 17 +
    projectEvaluation.jdAlignedProjects * 8 +
    Math.min(projectEvaluation.projects.length * 4, 12);
  const candidateBoost = candidateType === "Experienced" ? 6 : 0;
  const roleBoost = ROLE_WEIGHTS[roleType]?.projectBoost || 0;

  return clamp(base + candidateBoost + roleBoost);
};

// ── ATS Score: measures real ATS compatibility ──────────────────────────────
const calculateATSScore = ({ parsedResume, jdAnalysis, jdMatch }) => {
  const text = normalizeText(parsedResume.text);
  const sections = parsedResume.sections;
  const metrics = parsedResume.metrics;
  const sectionCount = Object.values(sections).filter(Boolean).length;

  // 1. JD keyword match (35 pts) — how many required skills are present
  const totalJDSkills = jdAnalysis.skills.length || 1;
  const matchedJDSkills = jdMatch.matchedSkills?.length || 0;
  const keywordMatchScore = Math.round((matchedJDSkills / totalJDSkills) * 35);

  // 2. Contact information (10 pts)
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(\+91|0)?[\s-]?\d{10}|\(\d{3}\)\s?\d{3}[-\s]?\d{4}/.test(text);
  const contactScore = (hasEmail ? 5 : 0) + (hasPhone ? 5 : 0);

  // 3. Standard sections present (20 pts)
  const sectionScore = Math.min(sectionCount * 4, 20);

  // 4. Quantified bullets (15 pts)
  const metricScore = Math.min(metrics.length * 3, 15);

  // 5. Action verb usage (10 pts)
  const actionVerbCount = ACTION_VERBS.filter(verb => text.includes(verb)).length;
  const actionVerbScore = Math.min(actionVerbCount * 2, 10);

  // 6. Filler language penalty (up to -10)
  const fillerCount = WEAK_PHRASES.filter(phrase => text.includes(phrase)).length;
  const fillerPenalty = Math.min(fillerCount * 4, 10);

  // 7. Professional links (10 pts)
  const linkScore =
    (parsedResume.links?.github?.length ? 5 : 0) +
    (parsedResume.links?.linkedin?.length ? 5 : 0);

  return clamp(keywordMatchScore + contactScore + sectionScore + metricScore + actionVerbScore + linkScore - fillerPenalty);
};

// ── Readability: measures actual writing quality ──────────────────────────────
const calculateReadabilityScore = ({ parsedResume }) => {
  const text = parsedResume.text;
  const lower = normalizeText(text);
  const sections = parsedResume.sections;
  const metrics = parsedResume.metrics;

  // 1. Bullet point usage (20 pts)
  const bulletLines = (text.match(/^\s*[•\-\*]\s+.+/gm) || []).length;
  const bulletScore = Math.min(bulletLines * 2, 20);

  // 2. Action verb quality (20 pts)
  const verbCount = ACTION_VERBS.filter(v => lower.includes(v)).length;
  const verbScore = Math.min(verbCount * 2, 20);

  // 3. Quantified achievements (20 pts)
  const metricScore = Math.min(metrics.length * 4, 20);

  // 4. Summary / profile section present (15 pts)
  const summaryScore = sections.summary ? 15 : 0;

  // 5. No weak filler language (15 pts — deducted per filler phrase)
  const weakCount = WEAK_PHRASES.filter(p => lower.includes(p)).length;
  const clarityScore = Math.max(15 - weakCount * 5, 0);

  // 6. Experience section has meaningful content (10 pts)
  const expLength = (sections.experience || "").length;
  const expScore = expLength > 300 ? 10 : expLength > 100 ? 5 : 0;

  return clamp(bulletScore + verbScore + metricScore + summaryScore + clarityScore + expScore);
};

// ── Structure: checks role-appropriate sections ───────────────────────────────
const calculateStructureScore = ({ parsedResume, roleType }) => {
  const sections = parsedResume.sections;
  const text = normalizeText(parsedResume.text);

  // 1. Universal required sections (30 pts)
  const universalScore =
    (sections.skills ? 10 : 0) +
    (sections.experience ? 10 : 0) +
    (sections.education ? 10 : 0);

  // 2. Role-critical sections (30 pts)
  const criticalForRole = ROLE_CRITICAL_SECTIONS[roleType] || ["experience", "skills"];
  const criticalPresent = criticalForRole.filter(sec => Boolean(sections[sec])).length;
  const criticalScore = Math.round((criticalPresent / criticalForRole.length) * 30);

  // 3. Contact information (20 pts)
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(\+91|0)?[\s-]?\d{10}/.test(text);
  const contactScore = (hasEmail ? 10 : 0) + (hasPhone ? 10 : 0);

  // 4. Summary present (10 pts)
  const summaryScore = sections.summary ? 10 : 0;

  // 5. Projects for technical/design roles (10 pts)
  const projectScore =
    ["frontend", "backend", "engineering", "design"].includes(roleType) && sections.projects ? 10 : 0;

  return clamp(universalScore + criticalScore + contactScore + summaryScore + projectScore);
};

// ── Education: actually reads and scores the education section ────────────────
const calculateEducationScore = ({ parsedResume }) => {
  const eduText = normalizeText(parsedResume.sections.education || "");

  if (!eduText) return 20; // No section: base score (self-taught is valid)

  // 1. Degree level (40 pts)
  const hasPhD = /(ph\.?d|doctorate)/i.test(eduText);
  const hasMasters = /(m\.?tech|m\.?e\b|mba|m\.?sc|master|mca)/i.test(eduText);
  const hasBachelor = /(b\.?tech|b\.?e\b|b\.?sc|bachelor|bca|b\.?com|b\.?a\b|graduation)/i.test(eduText);
  const hasDiploma = /(diploma|polytechnic)/i.test(eduText);
  const degreeScore = hasPhD ? 40 : hasMasters ? 35 : hasBachelor ? 30 : hasDiploma ? 20 : 10;

  // 2. Certifications (25 pts)
  const certCount = CERT_KEYWORDS.filter(cert => eduText.includes(cert)).length;
  const certScore = Math.min(certCount * 8, 25);

  // 3. CGPA / GPA / percentage (10 pts)
  const gradeScore = /(cgpa|gpa|percentage|\d{1,2}\.\d%?|grade)/i.test(eduText) ? 10 : 0;

  // 4. Graduation year present (10 pts)
  const yearScore = /20(1[0-9]|2[0-9])/.test(eduText) ? 10 : 0;

  // 5. Relevant field / coursework (15 pts)
  const COURSE_SIGNALS = [
    "computer science", "information technology", "software", "data science",
    "machine learning", "finance", "marketing", "human resources", "mba",
    "engineering", "design", "communication", "management",
  ];
  const courseCount = COURSE_SIGNALS.filter(c => eduText.includes(c)).length;
  const courseScore = Math.min(courseCount * 5, 15);

  return clamp(degreeScore + certScore + gradeScore + yearScore + courseScore);
};

const determineDepthBand = (score = 0) => {
  if (score >= 80) return "advanced";
  if (score >= 55) return "intermediate";
  if (score > 0) return "beginner";
  return "missing";
};

export const matchCandidateToJD = (parsedResume, jdAnalysis) => {
  const skillProfiles = buildSkillDepthProfile({
    resumeText: parsedResume.text,
    projectEntries: parsedResume.projectEntries,
    skills: jdAnalysis.skills.map((item) => item.name),
  });

  const weightByPriority = { high: 1.2, medium: 1, low: 0.75 };
  let earned = 0;
  let possible = 0;

  jdAnalysis.skills.forEach((requiredSkill) => {
    const profile = skillProfiles.find((entry) => entry.skill === requiredSkill.name);
    const weight = weightByPriority[requiredSkill.priority] || 1;
    possible += 100 * weight;
    earned += (profile?.score || 0) * weight;
  });

  const matched = skillProfiles.filter((profile) => profile.present);
  const missing = skillProfiles.filter((profile) => !profile.present);
  const strong = skillProfiles.filter((profile) => profile.score >= 70);

  // Fallback: when JD has no detectable skills, count how many resume skills
  // appear directly in the raw JD text — gives a real non-zero overlap score
  let fallbackScore = 0;
  if (!possible) {
    const normalizedJD = (jdAnalysis._rawText || "").toLowerCase();
    const resumeSkillsFoundInJD = parsedResume.skills.filter(
      (skill) => normalizedJD.includes(skill.toLowerCase())
    );
    const overlap = resumeSkillsFoundInJD.length;
    const total = Math.max(parsedResume.skills.length, 1);
    fallbackScore = clamp(Math.round((overlap / total) * 100));
    // If JD text is not stored, fall back to the resume skill count heuristic
    if (!normalizedJD) {
      fallbackScore = clamp(parsedResume.skills.length * 8);
    }
  }

  return {
    skills: skillProfiles,
    skillMatchScore: round(possible ? (earned / possible) * 100 : fallbackScore),
    missingSkills: missing.map((profile) => profile.skill),
    strongSkills: strong.map((profile) => profile.skill),
    matchedSkills: matched.map((profile) => profile.skill),
    depthBreakdown: {
      advanced: skillProfiles.filter((profile) => profile.level === "advanced").length,
      intermediate: skillProfiles.filter((profile) => profile.level === "intermediate").length,
      beginner: skillProfiles.filter((profile) => profile.level === "beginner").length,
    },
  };
};


const buildStrengths = ({ jdMatch, projectEvaluation, candidateType, realWorldScore, experienceScore }) =>
  unique([
    jdMatch.strongSkills.length
      ? `Good role match in ${jdMatch.strongSkills.slice(0, 3).join(", ")} with practical usage signals.`
      : "",
    projectEvaluation.tier1 > 0
      ? "At least one project shows strong real-world depth with implementation complexity."
      : projectEvaluation.tier2 > 0
        ? "Projects look complete and relevant enough to support practical ability."
        : "",
    candidateType === "Experienced" && experienceScore >= 65
      ? "Work history suggests ownership and impact beyond simple task execution."
      : "",
    candidateType === "Fresher" && realWorldScore >= 55
      ? "For a fresher profile, project work shows promising job-ready potential."
      : "",
  ]);

const buildRisks = ({ missingSkills, trust, projectEvaluation, confidenceScore }) =>
  unique([
    missingSkills.length ? `Missing or weak JD-critical skills: ${missingSkills.slice(0, 4).join(", ")}.` : "",
    projectEvaluation.tier3 > 1 ? "Several projects still look basic, generic, or too close to tutorial patterns." : "",
    trust.level === "Low" ? "Claim strength looks higher than the visible proof." : "",
    confidenceScore < 50 ? "Confidence is lower because verifiable proof is limited or inconsistent." : "",
  ]);

const buildExplainability = ({
  jdAnalysis,
  jdMatch,
  abilityScore,
  confidenceScore,
  realWorldScore,
  growthScore,
  riskScore,
  finalScore,
  rankingScore,
}) => ({
  scoreBreakdown: {
    ability: round(abilityScore),
    confidence: round(confidenceScore),
    jdMatch: round(jdMatch.skillMatchScore),
    realWorld: round(realWorldScore),
    growth: round(growthScore),
    risk: round(riskScore),
    finalScore: round(finalScore),
    rankingScore: round(rankingScore),
  },
  reasoning: unique([
    `The role was evaluated as ${jdAnalysis.roleType}, so scoring prioritizes JD-relevant skills and expectations first.`,
    `JD match reflects both presence and depth of required skills, not just raw keyword overlap.`,
    `Confidence is based on proof signals like GitHub, live work, profile consistency, and measurable outcomes.`,
    `Missing external links lower confidence, but they do not directly reduce ability score.`,
    riskScore >= 35 ? "Risk increased because some claims, metrics, or project signals need closer validation." : "",
  ]),
});

const buildOverallStrength = (score) => (score >= 75 ? "Strong" : score >= 50 ? "Moderate" : "Weak");
const buildHiringReadiness = (score) => (score >= 75 ? "High" : score >= 50 ? "Medium" : "Low");

const buildLegacyReadiness = (score) => {
  if (score >= 85) return "Advanced";
  if (score >= 70) return "Intermediate";
  if (score >= 50) return "Beginner";
  return "Needs Work";
};

const buildLegacySelection = (score) => {
  if (score >= 85) return "High";
  if (score >= 72) return "Medium";
  if (score >= 55) return "Low";
  return "Very Low";
};

const summarizeProjectStrength = (projectEvaluation) =>
  projectEvaluation.tier1 > 0
    ? "Strong"
    : projectEvaluation.tier2 > 0
      ? "Moderate"
      : "Weak";

export const analyzeResumeAgainstJob = async ({ parsedResume, jobDescription, mode }) => {
  const jdAnalysis = analyzeJobDescription(jobDescription);
  const roleType = ROLE_FAMILY_ALIASES[jdAnalysis.roleType] || jdAnalysis.roleType || "corporate";
  const candidateType = inferCandidateType(parsedResume.sections.experience);
  const effectiveMode = mode && mode !== "auto" ? mode : candidateType.toLowerCase();
  const githubUsername = extractGithubUsername(parsedResume.links?.github?.[0] || "");
  const githubData = await fetchGithubRepos(githubUsername);
  const hasLiveProject = detectLiveProjectSignal(parsedResume.text, parsedResume.links);
  const evidence = {
    githubRepos: githubData.repoCount,
    githubActive: githubData.active,
    hasLiveProject,
    metricsCount: parsedResume.metrics.length,
    githubStars: githubData.repos.reduce((sum, repo) => sum + repo.stars, 0),
    githubForks: githubData.repos.reduce((sum, repo) => sum + repo.forks, 0),
  };

  const jdMatch = matchCandidateToJD(parsedResume, jdAnalysis);
  const projectEvaluation = evaluateProjects({
    projectEntries: parsedResume.projectEntries,
    projectText: parsedResume.sections.projects,
    hasLiveProject,
    jdSkills: jdAnalysis.skills.map((item) => item.name),
  });
  const experienceScore = getExperienceScore({ parsedResume, candidateType, roleType, jdAnalysis });
  const realWorldScore = calculateRealWorldScore({ projectEvaluation, candidateType, roleType });
  const growth = calculateGrowth({
    projectEvaluation,
    skillDepth: parsedResume.skillDepth,
    candidateType,
  });
  const fairnessWeights =
    candidateType === "Experienced" ? EXPERIENCE_WEIGHTS.experienced : EXPERIENCE_WEIGHTS.fresher;

  const abilityScore =
    candidateType === "Experienced"
      ? clamp(
          jdMatch.skillMatchScore * fairnessWeights.skillMatch +
            realWorldScore * fairnessWeights.projects +
            experienceScore * fairnessWeights.experience +
            realWorldScore * fairnessWeights.realWorld +
            (ROLE_WEIGHTS[roleType]?.skillBoost || 0)
        )
      : clamp(
          jdMatch.skillMatchScore * fairnessWeights.skillMatch +
            realWorldScore * fairnessWeights.projects +
            growth.score * fairnessWeights.growth +
            (ROLE_WEIGHTS[roleType]?.skillBoost || 0)
        );

  const evidenceScore = calculateEvidenceScore(evidence);
  const confidenceScore = calculateConfidenceScore({
    evidence,
    links: parsedResume.links,
    sectionCount: detectSectionPresence(parsedResume.sections),
    metricsCount: parsedResume.metrics.length,
  });
  const claimScore = clamp(abilityScore * 0.65 + realWorldScore * 0.35);
  const trust = calculateTrustScore(claimScore, evidenceScore);
  const antiGamingRisk = calculateAntiGamingRisk({
    parsedResume,
    matchedSkills: jdMatch.matchedSkills,
    missingSkills: jdMatch.missingSkills,
    projectEvaluation,
  });
  const riskScore = clamp(
    antiGamingRisk +
      (trust.level === "Low" ? 14 : trust.level === "Medium" ? 6 : 0) +
      Math.max(jdMatch.missingSkills.length - 2, 0) * 4
  );

  const behaviorScore = calculateBehaviorScore({ parsedResume });
  const finalScore = clamp(abilityScore * 0.65 + realWorldScore * 0.2 + growth.score * 0.15 - riskScore * 0.18);
  const rankingScore = clamp(finalScore * 0.7 + confidenceScore * 0.3);
  const interviewProbability = clamp(rankingScore * 0.6 + jdMatch.skillMatchScore * 0.25 + confidenceScore * 0.15);

  const scores = {
    overall: round(finalScore),
    skill: round(jdMatch.skillMatchScore),
    realWorld: round(realWorldScore),
    risk: round(riskScore),
    growth: round(growth.score),
    behavior: round(behaviorScore),
    confidence: round(confidenceScore),
    ability: round(abilityScore),
    final: round(finalScore),
    ranking: round(rankingScore),
    interviewProbability: round(interviewProbability),
  };

  const decision = generateHiringDecision({
    scores,
    trust,
    roleFit: { matchScore: jdMatch.skillMatchScore },
    rankingScore,
  });

  const topStrengths = buildStrengths({
    jdMatch,
    projectEvaluation,
    candidateType,
    realWorldScore,
    experienceScore,
  });
  const risks = buildRisks({
    missingSkills: jdMatch.missingSkills,
    trust,
    projectEvaluation,
    confidenceScore,
  });
  const roadmapPlan = generateRoadmap(jdMatch.missingSkills);
  const whyNotSelected = generateWhyNotSelected({
    missingSkills: jdMatch.missingSkills,
    riskScore,
    evidenceScore,
  });
  const improvementSimulation = generateImprovementSimulation({
    currentScore: round(finalScore),
    missingSkills: jdMatch.missingSkills,
    evidenceScore,
  });
  const explainability = buildExplainability({
    jdAnalysis,
    jdMatch,
    abilityScore,
    confidenceScore,
    realWorldScore,
    growthScore: growth.score,
    riskScore,
    finalScore,
    rankingScore,
  });

  const projectSummary = {
    tierDistribution: {
      tier1: projectEvaluation.tier1,
      tier2: projectEvaluation.tier2,
      tier3: projectEvaluation.tier3,
    },
    realWorldStrength: summarizeProjectStrength(projectEvaluation),
    summary:
      projectEvaluation.tier1 > 0
        ? "Projects include real-world or deployed work with enough complexity to support hiring confidence."
        : projectEvaluation.tier2 > 0
          ? "Projects look functional and role-relevant, but deeper production proof is still limited."
          : "Projects currently look basic, generic, or closer to practice work than production work.",
  };

  const platformSummary = {
    github: {
      strength: githubData.repoCount > 3 ? "Strong" : githubData.repoCount > 0 ? "Moderate" : "Weak",
      ownershipLevel: githubData.repoCount > 4 ? "High" : githubData.repoCount > 0 ? "Medium" : "Low",
      authenticitySignals: githubData.repoCount > 0 ? "Clean" : "Unclear",
      reasoning:
        githubData.repoCount > 0
          ? "GitHub adds useful proof of work and activity, even though it does not define ability on its own."
          : "GitHub proof is missing, so confidence stays lower even if resume ability signals are decent.",
    },
    leetcode: {
      dsaLevel: parsedResume.links?.leetcode?.length ? "Intermediate" : "Beginner",
      consistency: parsedResume.links?.leetcode?.length ? "Medium" : "Low",
      reasoning: parsedResume.links?.leetcode?.length
        ? "A LeetCode profile exists, but exact problem depth is still treated cautiously."
        : "No LeetCode profile was available, so problem-solving confidence is lower.",
    },
    linkedin: {
      professionalSignal: parsedResume.links?.linkedin?.length ? "Moderate" : "Weak",
      reasoning: parsedResume.links?.linkedin?.length
        ? "LinkedIn helps confirm role clarity and professional presence."
        : "LinkedIn is missing, so professional proof remains lower-confidence.",
    },
  };

  const capabilityLevels = {
    knowledgeLevel: {
      level:
        jdMatch.depthBreakdown.advanced >= 2
          ? "Strong"
          : jdMatch.depthBreakdown.intermediate >= 2
            ? "Moderate"
            : "Low",
      reasoning: "Knowledge level is based on how JD-required skills appear in resume and project context.",
    },
    applicationLevel: {
      level: projectEvaluation.tier1 > 0 ? "Strong" : projectEvaluation.tier2 > 0 ? "Moderate" : "Low",
      reasoning: "Application level is driven by project realism, implementation depth, and JD relevance.",
    },
    experienceLevel: {
      level: experienceScore >= 70 ? "Strong" : experienceScore >= 50 ? "Moderate" : "Low",
      reasoning: "Experience level reflects ownership, impact, and clarity of real work experience.",
    },
  };

  const educationScore = calculateEducationScore({ parsedResume });
  const resumeQuality = {
    atsScore: calculateATSScore({ parsedResume, jdAnalysis, jdMatch }),
    readability: calculateReadabilityScore({ parsedResume }),
    structure: calculateStructureScore({ parsedResume, roleType }),
  };

  return {
    mode: mode || effectiveMode,
    detectedMode: effectiveMode,
    modeSource: mode === "auto" ? "auto" : "manual",
    candidateType,
    roleFamily: roleType,
    jdAnalysis,
    jdMatch: {
      score: jdMatch.skillMatchScore,
      missingSkills: jdMatch.missingSkills,
      strongSkills: jdMatch.strongSkills,
      skillDepth: jdMatch.skills,
    },
    roleFit: {
      roleFamily: roleType,
      matchScore: jdMatch.skillMatchScore,
    },
    evidence,
    trust,
    skillDepth: parsedResume.skillDepth,
    projectEvaluation: {
      tier1: projectEvaluation.tier1,
      tier2: projectEvaluation.tier2,
      tier3: projectEvaluation.tier3,
      projects: projectEvaluation.projects,
      jdAlignedProjects: projectEvaluation.jdAlignedProjects,
    },
    scoreModel: {
      abilityScore: round(abilityScore),
      confidenceScore: round(confidenceScore),
      finalScore: round(finalScore),
      rankingScore: round(rankingScore),
      realWorldScore: round(realWorldScore),
      growthScore: round(growth.score),
      riskScore: round(riskScore),
      experienceScore: round(experienceScore),
    },
    scores,
    decision,
    batchInsights: {
      percentile: 0,
      isTopPerformer: false,
      isHiddenGem: false,
    },
    score: round(finalScore),
    normalizedScore: round(rankingScore),
    readinessLevel: buildLegacyReadiness(finalScore),
    selectionProbability: buildLegacySelection(rankingScore),
    overallStrength: buildOverallStrength(finalScore),
    hiringReadiness: buildHiringReadiness(rankingScore),
    confidenceLevel: confidenceBand(confidenceScore),
    sectionScores: {
      skills: round(jdMatch.skillMatchScore),
      projects: round(realWorldScore),
      experience: round(experienceScore),
      education: round(educationScore),
      resumeQuality: round(resumeQuality.atsScore),
    },
    matchedSkills: jdMatch.matchedSkills,
    missingSkills: jdMatch.missingSkills,
    skillMatch: jdMatch.skillMatchScore,
    strengths: topStrengths,
    weaknesses: risks,
    keyStrengths: topStrengths,
    keyConcerns: risks,
    explanations: explainability.reasoning,
    recruiterReasoning: decision.reasoning,
    modeExplanation: `Scoring used a ${candidateType.toLowerCase()} fairness model with JD-first ${roleType} evaluation and separate confidence tracking.`,
    feedback: whyNotSelected,
    recommendations: unique([
      ...jdMatch.missingSkills.slice(0, 4),
      `${roleType} role benchmarking`,
      "proof-backed resume improvement",
    ]),
    roadmap: roadmapPlan.map((item) => `${item.skill}: ${item.action}`),
    roadmapPlan,
    whyNotSelected,
    improvementSimulation,
    hiringRecommendation: decision.decision,
    interviewFocusAreas: unique([
      jdMatch.missingSkills[0] ? `Test practical depth in ${jdMatch.missingSkills[0]}.` : "",
      trust.level !== "High" ? "Validate claim-to-proof consistency." : "",
      projectEvaluation.tier1 === 0 ? "Ask for deeper ownership on the strongest project." : "",
    ]),
    resumeQuality,
    capabilityLevels,
    platformInsights: {
      github: {
        username: githubUsername,
        repos: githubData.repos,
        strength: platformSummary.github.strength,
        ownershipLevel: platformSummary.github.ownershipLevel,
        authenticitySignals: platformSummary.github.authenticitySignals,
        reasoning: platformSummary.github.reasoning,
      },
      leetcode: {
        available: Boolean(parsedResume.links?.leetcode?.length),
        dsaLevel: platformSummary.leetcode.dsaLevel,
        consistency: platformSummary.leetcode.consistency,
        reasoning: platformSummary.leetcode.reasoning,
      },
      linkedin: {
        available: Boolean(parsedResume.links?.linkedin?.length),
        professionalSignal: platformSummary.linkedin.professionalSignal,
        reasoning: platformSummary.linkedin.reasoning,
      },
      portfolio: {
        available: Boolean(parsedResume.links?.portfolio?.length),
      },
    },
    authenticityAssessment: {
      trustLevel: trust.level,
      notes: risks,
    },
    growthPotential: growth,
    candidateSummary: {
      candidateType,
      overallStrength: buildOverallStrength(finalScore),
      hiringReadiness: buildHiringReadiness(rankingScore),
      confidenceLevel: confidenceBand(confidenceScore),
    },
    projectSummary,
    platformSummary,
    extractedData: {
      sections: parsedResume.sections,
      metrics: parsedResume.metrics,
      roleFamily: roleType,
      links: parsedResume.links,
      projectEntries: parsedResume.projectEntries,
      githubRepos: githubData.repos,
      jdAnalysis,
      jdMatch,
      scoreBreakdown: explainability.scoreBreakdown,
    },
  };
};

export const normalizeCandidateBatch = (analyses = []) => {
  if (!analyses.length) {
    return {
      rankedList: [],
      topCandidates: [],
      hiddenGems: [],
      highRiskCandidates: [],
    };
  }

  const sorted = [...analyses].sort((a, b) => b.scoreModel.rankingScore - a.scoreModel.rankingScore);
  const rankedList = sorted.map((candidate, index) => {
    const percentile = round(((sorted.length - index) / sorted.length) * 100);
    const isTopPerformer = candidate.scoreModel.rankingScore >= 75 || percentile >= 85;
    const isHiddenGem =
      candidate.candidateType === "Fresher" &&
      candidate.scoreModel.abilityScore >= 68 &&
      candidate.scoreModel.confidenceScore < 65;
    const isHighRisk = candidate.scores.risk >= 45;

    return {
      ...candidate,
      normalizedScore: candidate.scoreModel.rankingScore,
      rank: index + 1,
      topStrength: candidate.strengths[0] || "Balanced candidate profile",
      batchInsights: {
        percentile,
        isTopPerformer,
        isHiddenGem,
      },
      readinessLevel: buildLegacyReadiness(candidate.scoreModel.finalScore),
      selectionProbability: buildLegacySelection(candidate.scoreModel.rankingScore),
      hiddenGemTag: isHiddenGem ? "Hidden Gem" : "",
      highRiskTag: isHighRisk ? "High Risk" : "",
      strongProjectTag: candidate.projectEvaluation.tier1 > 0 ? "Strong Project" : "",
    };
  });

  return {
    rankedList,
    topCandidates: rankedList.filter((candidate) => candidate.batchInsights.isTopPerformer).slice(0, 5),
    hiddenGems: rankedList.filter((candidate) => candidate.batchInsights.isHiddenGem),
    highRiskCandidates: rankedList.filter((candidate) => candidate.scores.risk >= 45),
  };
};

export { analyzeJobDescription };
