const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(value, max));

export const calculateConfidenceScore = ({ evidence = {}, links = {}, sectionCount = 0, metricsCount = 0 }) => {
  let score = 25;

  if (evidence.githubRepos > 0) score += 20;
  if (evidence.githubActive) score += 15;
  if (evidence.hasLiveProject) score += 20;
  if (links.leetcode?.length) score += 8;
  if (links.linkedin?.length) score += 6;
  if (links.portfolio?.length) score += 10;
  if (metricsCount > 0) score += Math.min(metricsCount * 3, 10);
  if (sectionCount >= 4) score += 8;

  return clamp(score);
};

export const confidenceBand = (score = 0) => {
  if (score >= 75) return "High";
  if (score >= 50) return "Medium";
  return "Low";
};
