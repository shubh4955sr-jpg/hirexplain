export const generateRoadmap = (missingSkills = []) =>
  missingSkills.slice(0, 4).map((skill, index) => ({
    skill,
    action: `Strengthen ${skill} with role-relevant proof and clearer resume bullets.`,
    projectSuggestion: `Build or document one focused project showing ${skill} in a practical workflow.`,
    estimatedTime: `${index + 1}-${index + 2} weeks`,
  }));

export const generateWhyNotSelected = ({ missingSkills = [], riskScore = 0, evidenceScore = 0 }) => {
  const reasons = [];
  if (missingSkills.length) reasons.push(`Missing or weak evidence for ${missingSkills.slice(0, 3).join(", ")}.`);
  if (riskScore >= 35) reasons.push("Profile carries higher risk due to weak proof, repetitive claims, or exaggerated signals.");
  if (evidenceScore < 45) reasons.push("External proof or measurable outcomes are limited.");
  return reasons;
};

export const generateImprovementSimulation = ({ currentScore = 0, missingSkills = [], evidenceScore = 0 }) => {
  const nextStepLift = Math.min(missingSkills.length * 5 + (evidenceScore < 50 ? 10 : 0), 25);
  return {
    currentScore,
    potentialScore: Math.min(100, currentScore + nextStepLift),
    summary: "Improving proof quality, measurable impact, and missing role skills would likely lift the ranking meaningfully.",
  };
};
