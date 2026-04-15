export const calculateGrowth = ({ projectEvaluation = {}, skillDepth = {}, candidateType = "Fresher" }) => {
  const advancedLift = Math.min(skillDepth.advanced || 0, 4) * 8;
  const intermediateLift = Math.min(skillDepth.intermediate || 0, 6) * 4;
  const tier1Lift = (projectEvaluation.tier1 || 0) * 18;
  const tier2Lift = (projectEvaluation.tier2 || 0) * 10;
  const typeLift = candidateType === "Fresher" ? 12 : 6;
  const score = Math.max(0, Math.min(advancedLift + intermediateLift + tier1Lift + tier2Lift + typeLift, 100));
  const level = score >= 75 ? "High" : score >= 45 ? "Medium" : "Low";
  return { score, level };
};
