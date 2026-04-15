const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(value, max));

export const calculateEvidenceScore = (candidateEvidence = {}) => {
  let score = 0;
  if ((candidateEvidence.githubRepos || 0) > 3) score += 20;
  if (candidateEvidence.githubActive) score += 20;
  if (candidateEvidence.hasLiveProject) score += 30;
  if ((candidateEvidence.metricsCount || 0) > 0) score += 10;
  if ((candidateEvidence.githubStars || 0) > 0) score += 10;
  if ((candidateEvidence.githubForks || 0) > 0) score += 10;
  return clamp(score);
};

export const calculateTrustScore = (claimScore = 0, evidenceScore = 0) => {
  const diff = Math.abs(claimScore - evidenceScore);
  const authenticityScore = clamp(100 - diff);
  const level = diff < 10 ? "High" : diff < 30 ? "Medium" : "Low";
  return {
    level,
    authenticityScore,
  };
};
