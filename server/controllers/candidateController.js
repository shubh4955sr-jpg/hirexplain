import multer from "multer";
import Candidate from "../models/Candidate.js";
import Job from "../models/Job.js";
import { parseResume } from "../services/resumeParser.js";
import {
  analyzeResumeAgainstJob,
  normalizeCandidateBatch,
} from "../services/scoringEngine.js";

const upload = multer({ storage: multer.memoryStorage() });
export const candidateUpload = upload.single("resume");
export const recruiterUpload = upload.array("resumes", 20);

export const analyzeCandidateResume = async (req, res) => {
  const { jobDescription, mode } = req.body;
  const parsedResume = await parseResume({
    file: req.file,
    selectedMode: mode,
  });
  const analysis = await analyzeResumeAgainstJob({
    parsedResume,
    jobDescription,
    mode,
  });

  const candidate = await Candidate.create({
    userId: req.user._id,
    ownerId: req.user._id,
    sourceType: "candidate-self",
    name: parsedResume.name,
    email: parsedResume.email,
    resume: {
      fileName: req.file?.originalname || "resume.txt",
      text: parsedResume.text,
    },
    extractedData: analysis.extractedData,
    mode: analysis.mode,
    detectedMode: analysis.detectedMode,
    modeSource: analysis.modeSource,
    roleFamily: analysis.roleFamily,
    jdAnalysis: analysis.jdAnalysis,
    jdMatch: analysis.jdMatch,
    evidence: analysis.evidence,
    scores: analysis.scores,
    scoreModel: analysis.scoreModel,
    score: analysis.score,
    normalizedScore: analysis.normalizedScore,
    readinessLevel: analysis.readinessLevel,
    selectionProbability: analysis.selectionProbability,
    candidateType: analysis.candidateType,
    overallStrength: analysis.overallStrength,
    hiringReadiness: analysis.hiringReadiness,
    confidenceLevel: analysis.confidenceLevel,
    trust: analysis.trust,
    skillDepth: analysis.skillDepth,
    strengths: analysis.strengths,
    weaknesses: analysis.weaknesses,
    explanations: analysis.explanations,
    recruiterReasoning: analysis.recruiterReasoning,
    feedback: analysis.feedback,
    recommendations: analysis.recommendations,
    roadmap: analysis.roadmap,
    skillMatch: analysis.skillMatch,
    modeExplanation: analysis.modeExplanation,
    resumeQuality: analysis.resumeQuality,
    capabilityLevels: analysis.capabilityLevels,
    projectEvaluation: analysis.projectEvaluation,
    roleFit: analysis.roleFit,
    batchInsights: analysis.batchInsights,
    platformInsights: analysis.platformInsights,
    authenticityAssessment: analysis.authenticityAssessment,
    growthPotential: analysis.growthPotential,
    candidateSummary: analysis.candidateSummary,
    projectSummary: analysis.projectSummary,
    platformSummary: analysis.platformSummary,
    hiringRecommendation: analysis.hiringRecommendation,
    interviewFocusAreas: analysis.interviewFocusAreas,
    whyNotSelected: analysis.whyNotSelected,
    improvementSimulation: analysis.improvementSimulation,
    explainability: {
      scoreBreakdown: analysis.extractedData.scoreBreakdown,
      reasoning: analysis.explanations,
    },
    sectionScores: analysis.sectionScores,
    matchedSkills: analysis.matchedSkills,
    missingSkills: analysis.missingSkills,
    topStrength: analysis.strengths[0] || "Target skill alignment",
  });

  res.status(201).json({
    ...analysis,
    candidateId: candidate._id,
    candidate: {
      id: candidate._id,
      name: candidate.name,
      email: candidate.email,
    },
  });
};

export const rankCandidates = async (req, res) => {
  const { jobId, mode } = req.body;
  const job = await Job.findOne({ _id: jobId, userId: req.user._id });

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  const analyses = [];
  const parseErrors = [];

  for (const file of req.files || []) {
    try {
      const parsedResume = await parseResume({
        file,
        selectedMode: mode,
      });
      const analysis = await analyzeResumeAgainstJob({
        parsedResume,
        jobDescription: job.description,
        mode: mode || parsedResume.mode,
      });

      analyses.push({
        ...analysis,
        name: parsedResume.name,
        email: parsedResume.email,
        resume: {
          fileName: file.originalname,
          text: parsedResume.text,
        },
      });
    } catch (err) {
      console.error(`Failed to process resume "${file.originalname}":`, err.message);
      parseErrors.push({ fileName: file.originalname, error: err.message });
    }
  }

  if (analyses.length === 0) {
    return res.status(422).json({
      message: "No resumes could be processed.",
      errors: parseErrors,
    });
  }

  const batchResult = normalizeCandidateBatch(analyses);
  const normalizedCandidates = batchResult.rankedList;

  const VALID_MODES = ["auto", "fresher", "experienced"];
  const VALID_DETECTED_MODES = ["fresher", "experienced"];
  const VALID_MODE_SOURCES = ["manual", "auto"];

  await Candidate.deleteMany({
    ownerId: req.user._id,
    jobId: job._id,
    sourceType: "recruiter-upload",
  });

  let created;
  try {
    const docsToInsert = normalizedCandidates.map((candidate) => ({
      ownerId: req.user._id,
      jobId: job._id,
      sourceType: "recruiter-upload",
      name: candidate.name || "Unknown Candidate",
      email: candidate.email || "unknown@example.com",
      resume: candidate.resume,
      extractedData: candidate.extractedData,
      mode: VALID_MODES.includes(candidate.mode) ? candidate.mode : "auto",
      detectedMode: VALID_DETECTED_MODES.includes(candidate.detectedMode) ? candidate.detectedMode : "experienced",
      modeSource: VALID_MODE_SOURCES.includes(candidate.modeSource) ? candidate.modeSource : "auto",
      roleFamily: candidate.roleFamily,
      jdAnalysis: candidate.jdAnalysis,
      jdMatch: candidate.jdMatch,
      evidence: candidate.evidence,
      scores: candidate.scores,
      scoreModel: candidate.scoreModel,
      score: candidate.score ?? 0,
      normalizedScore: candidate.normalizedScore ?? 0,
      readinessLevel: candidate.readinessLevel,
      selectionProbability: candidate.selectionProbability,
      candidateType: candidate.candidateType,
      overallStrength: candidate.overallStrength,
      hiringReadiness: candidate.hiringReadiness,
      confidenceLevel: candidate.confidenceLevel,
      trust: candidate.trust,
      skillDepth: candidate.skillDepth,
      rank: candidate.rank,
      strengths: candidate.strengths,
      weaknesses: candidate.weaknesses,
      explanations: candidate.explanations,
      recruiterReasoning: candidate.recruiterReasoning,
      feedback: candidate.feedback,
      recommendations: candidate.recommendations,
      roadmap: candidate.roadmap,
      skillMatch: candidate.skillMatch,
      modeExplanation: candidate.modeExplanation,
      resumeQuality: candidate.resumeQuality,
      capabilityLevels: candidate.capabilityLevels,
      projectEvaluation: candidate.projectEvaluation,
      roleFit: candidate.roleFit,
      batchInsights: candidate.batchInsights,
      platformInsights: candidate.platformInsights,
      authenticityAssessment: candidate.authenticityAssessment,
      growthPotential: candidate.growthPotential,
      candidateSummary: candidate.candidateSummary,
      projectSummary: candidate.projectSummary,
      platformSummary: candidate.platformSummary,
      hiringRecommendation: candidate.hiringRecommendation,
      interviewFocusAreas: candidate.interviewFocusAreas,
      whyNotSelected: candidate.whyNotSelected,
      improvementSimulation: candidate.improvementSimulation,
      explainability: {
        scoreBreakdown: candidate.extractedData?.scoreBreakdown,
        reasoning: candidate.explanations,
      },
      sectionScores: candidate.sectionScores,
      matchedSkills: candidate.matchedSkills,
      missingSkills: candidate.missingSkills,
      topStrength: candidate.topStrength,
    }));

    // DEBUG: validate each doc individually to find which one fails
    for (let i = 0; i < docsToInsert.length; i++) {
      const doc = new Candidate(docsToInsert[i]);
      const validationError = doc.validateSync();
      if (validationError) {
        console.error(`[DEBUG] Candidate ${i} (${docsToInsert[i].name}) validation failed:`, JSON.stringify(validationError.errors, null, 2));
      } else {
        console.log(`[DEBUG] Candidate ${i} (${docsToInsert[i].name}) passed validation`);
      }
    }

    created = await Candidate.insertMany(docsToInsert, { ordered: false });
  } catch (insertErr) {
    // With ordered:false, partial inserts succeed; insertedDocs are on the error object
    if (insertErr.insertedDocs?.length) {
      console.error("Some candidates failed to save:", insertErr.message);
      created = insertErr.insertedDocs;
    } else {
      console.error("insertMany failed entirely:", insertErr.message);
      return res.status(500).json({ message: "Failed to save candidates", error: insertErr.message });
    }
  }

  return res.status(201).json({
    job: {
      id: job._id,
      title: job.title,
    },
    parseErrors: parseErrors.length ? parseErrors : undefined,
    candidates: created.map((candidate) => ({
      id: candidate._id,
      name: candidate.name,
      email: candidate.email,
      score: candidate.normalizedScore,
      abilityScore: candidate.scoreModel?.abilityScore || candidate.scores?.ability || candidate.score,
      confidenceScore: candidate.scoreModel?.confidenceScore || candidate.scores?.confidence || 0,
      jdMatch: candidate.jdMatch?.score || candidate.roleFit?.matchScore || 0,
      rank: candidate.rank,
      mode: candidate.mode,
      detectedMode: candidate.detectedMode,
      modeSource: candidate.modeSource,
      roleFamily: candidate.roleFamily,
      readinessLevel: candidate.readinessLevel,
      selectionProbability: candidate.selectionProbability,
      candidateType: candidate.candidateType,
      overallStrength: candidate.overallStrength,
      hiringReadiness: candidate.hiringReadiness,
      confidenceLevel: candidate.confidenceLevel,
      skills: candidate.matchedSkills,
      topStrength: candidate.topStrength,
      trustLevel: candidate.authenticityAssessment?.trustLevel,
      hiringRecommendation: candidate.hiringRecommendation,
      recruiterReasoning: candidate.recruiterReasoning,
      tags: [
        candidate.batchInsights?.isHiddenGem ? "Hidden Gem" : "",
        candidate.scores?.risk >= 45 ? "High Risk" : "",
        candidate.projectEvaluation?.tier1 > 0 ? "Strong Project" : "",
      ].filter(Boolean),
    })),
    rankedList: created.map((candidate) => ({
      id: candidate._id,
      name: candidate.name,
      email: candidate.email,
      rank: candidate.rank,
      score: candidate.normalizedScore,
      abilityScore: candidate.scoreModel?.abilityScore || candidate.scores?.ability || candidate.score,
      confidenceScore: candidate.scoreModel?.confidenceScore || candidate.scores?.confidence || 0,
      jdMatch: candidate.jdMatch?.score || candidate.roleFit?.matchScore || 0,
      decision: candidate.hiringRecommendation,
      confidence: candidate.confidenceLevel,
      percentile: candidate.batchInsights?.percentile || 0,
    })),
    topCandidates: batchResult.topCandidates.map((candidate) => ({
      name: candidate.name,
      email: candidate.email,
      rank: candidate.rank,
      score: candidate.normalizedScore,
      decision: candidate.hiringRecommendation,
    })),
    hiddenGems: batchResult.hiddenGems.map((candidate) => ({
      name: candidate.name,
      email: candidate.email,
      score: candidate.normalizedScore,
      reason: candidate.recruiterReasoning,
    })),
    highRiskCandidates: batchResult.highRiskCandidates.map((candidate) => ({
      name: candidate.name,
      email: candidate.email,
      risk: candidate.scores.risk,
      reason: candidate.weaknesses[0] || "High risk signal detected",
    })),
  });
};

export const getCandidateDetail = async (req, res) => {
  const candidate = await Candidate.findOne({
    _id: req.params.id,
    ownerId: req.user._id,
  });

  if (!candidate) {
    return res.status(404).json({ message: "Candidate not found" });
  }

  return res.json(candidate);
};

export const getCandidateSummary = async (req, res) => {
  const candidate = await Candidate.findOne({
    _id: req.params.id,
    ownerId: req.user._id,
  });

  if (!candidate) {
    return res.status(404).json({ message: "Candidate not found" });
  }

  return res.json({
    candidateSummary: candidate.candidateSummary,
    decision: candidate.hiringRecommendation,
    confidence: candidate.confidenceLevel,
    confidenceScore: candidate.scoreModel?.confidenceScore || candidate.scores?.confidence || 0,
    jdMatch: candidate.jdMatch?.score || candidate.roleFit?.matchScore || 0,
    topStrengths: candidate.strengths.slice(0, 3),
    risks: candidate.weaknesses.slice(0, 3),
    projectEvaluation: candidate.projectSummary,
    platformInsights: candidate.platformSummary,
    authenticityAssessment: candidate.authenticityAssessment,
    interviewProbability: candidate.scores?.interviewProbability || 0,
  });
};

export const updateCandidateReview = async (req, res) => {
  const { reviewStatus, recruiterNotes } = req.body;
  const candidate = await Candidate.findOneAndUpdate(
    {
      _id: req.params.id,
      ownerId: req.user._id,
      sourceType: "recruiter-upload",
    },
    {
      ...(reviewStatus ? { reviewStatus } : {}),
      ...(typeof recruiterNotes === "string" ? { recruiterNotes } : {}),
    },
    { new: true }
  );

  if (!candidate) {
    return res.status(404).json({ message: "Candidate not found" });
  }

  return res.json(candidate);
};

export const getMyCandidateAnalyses = async (req, res) => {
  const candidates = await Candidate.find({
    ownerId: req.user._id,
    sourceType: "candidate-self",
  }).sort({ createdAt: -1 });

  return res.json(candidates);
};
