export const generateHiringDecision = (candidate = {}) => {
  const skill = candidate?.scores?.skill || 0;
  const risk = candidate?.scores?.risk || 0;
  const rankingScore = candidate?.scores?.ranking || candidate?.rankingScore || candidate?.scores?.overall || 0;
  const jdMatch = candidate?.roleFit?.matchScore || 0;
  let decision = "Reject";

  if (rankingScore >= 78 && jdMatch >= 70 && risk < 28) {
    decision = "Strong Hire";
  } else if (rankingScore >= 66 && jdMatch >= 60 && risk < 38) {
    decision = "Hire";
  } else if (rankingScore >= 52 || skill > 60) {
    decision = "Consider";
  }

  const confidence =
    candidate?.scores?.confidence >= 75 || (candidate?.trust?.level === "High" && candidate?.scores?.interviewProbability >= 70)
      ? "High"
      : candidate?.scores?.confidence < 50 || candidate?.trust?.level === "Low" || risk >= 45
        ? "Low"
        : "Medium";

  const reasoning =
    decision === "Strong Hire"
      ? "Strong JD match with practical depth, manageable risk, and enough proof to move quickly."
      : decision === "Hire"
        ? "Good role-fit with practical evidence, but a few areas still need interview confirmation."
      : decision === "Consider"
        ? "Promising profile, but some gaps, lower confidence, or validation needs are still present."
        : "Current JD match, risk, or practical proof is too weak to recommend moving forward right now.";

  return { decision, confidence, reasoning };
};
