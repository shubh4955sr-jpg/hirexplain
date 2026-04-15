import mongoose from "mongoose";

const candidateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sourceType: {
      type: String,
      enum: ["candidate-self", "recruiter-upload"],
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    resume: {
      fileName: String,
      text: String,
    },
    extractedData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    mode: {
      type: String,
      enum: ["auto", "fresher", "experienced"],
      required: true,
    },
    detectedMode: {
      type: String,
      enum: ["fresher", "experienced"],
    },
    modeSource: {
      type: String,
      enum: ["manual", "auto"],
    },
    roleFamily: String,
    jdAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    jdMatch: {
      score: { type: Number, default: 0 },
      missingSkills: [String],
      strongSkills: [String],
      skillDepth: { type: mongoose.Schema.Types.Mixed, default: [] },
    },
    evidence: {
      githubRepos: { type: Number, default: 0 },
      githubActive: { type: Boolean, default: false },
      hasLiveProject: { type: Boolean, default: false },
      metricsCount: { type: Number, default: 0 },
      githubStars: { type: Number, default: 0 },
      githubForks: { type: Number, default: 0 },
    },
    scores: {
      overall: { type: Number, default: 0 },
      skill: { type: Number, default: 0 },
      realWorld: { type: Number, default: 0 },
      risk: { type: Number, default: 0 },
      growth: { type: Number, default: 0 },
      behavior: { type: Number, default: 0 },
      confidence: { type: Number, default: 0 },
      ability: { type: Number, default: 0 },
      final: { type: Number, default: 0 },
      ranking: { type: Number, default: 0 },
      interviewProbability: { type: Number, default: 0 },
    },
    scoreModel: {
      abilityScore: { type: Number, default: 0 },
      confidenceScore: { type: Number, default: 0 },
      finalScore: { type: Number, default: 0 },
      rankingScore: { type: Number, default: 0 },
      realWorldScore: { type: Number, default: 0 },
      growthScore: { type: Number, default: 0 },
      riskScore: { type: Number, default: 0 },
      experienceScore: { type: Number, default: 0 },
    },
    score: {
      type: Number,
      required: true,
    },
    normalizedScore: {
      type: Number,
      required: true,
    },
    readinessLevel: String,
    selectionProbability: String,
    candidateType: String,
    overallStrength: String,
    hiringReadiness: String,
    confidenceLevel: String,
    trust: {
      level: String,
      authenticityScore: Number,
    },
    skillDepth: {
      beginner: { type: Number, default: 0 },
      intermediate: { type: Number, default: 0 },
      advanced: { type: Number, default: 0 },
    },
    rank: Number,
    reviewStatus: {
      type: String,
      enum: ["new", "shortlisted", "hold", "rejected"],
      default: "new",
    },
    recruiterNotes: {
      type: String,
      default: "",
    },
    strengths: [String],
    weaknesses: [String],
    explanations: [String],
    feedback: [String],
    recommendations: [String],
    roadmap: [String],
    skillMatch: Number,
    modeExplanation: String,
    recruiterReasoning: String,
    resumeQuality: {
      atsScore: Number,
      readability: Number,
      structure: Number,
    },
    capabilityLevels: {
      knowledgeLevel: {
        level: String,
        reasoning: String,
      },
      applicationLevel: {
        level: String,
        reasoning: String,
      },
      experienceLevel: {
        level: String,
        reasoning: String,
      },
    },
    projectEvaluation: {
      tier1: { type: Number, default: 0 },
      tier2: { type: Number, default: 0 },
      tier3: { type: Number, default: 0 },
      projects: [
        {
          name: String,
          tier: String,
          summary: String,
          evidenceSignals: [String],
        },
      ],
      tierDistribution: {
        tier1: Number,
        tier2: Number,
        tier3: Number,
      },
      realWorldStrength: String,
      summary: String,
    },
    roleFit: {
      roleFamily: String,
      matchScore: Number,
    },
    batchInsights: {
      percentile: { type: Number, default: 0 },
      isTopPerformer: { type: Boolean, default: false },
      isHiddenGem: { type: Boolean, default: false },
    },
    platformInsights: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    authenticityAssessment: {
      trustLevel: String,
      notes: [String],
    },
    growthPotential: {
      level: String,
      reasoning: String,
      score: Number,
    },
    candidateSummary: {
      candidateType: String,
      overallStrength: String,
      hiringReadiness: String,
      confidenceLevel: String,
    },
    projectSummary: {
      tierDistribution: {
        tier1: Number,
        tier2: Number,
        tier3: Number,
      },
      realWorldStrength: String,
      summary: String,
    },
    platformSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    hiringRecommendation: String,
    interviewFocusAreas: [String],
    whyNotSelected: [String],
    improvementSimulation: {
      currentScore: Number,
      potentialScore: Number,
      summary: String,
    },
    explainability: {
      scoreBreakdown: {
        skill: Number,
        realWorld: Number,
        growth: Number,
        risk: Number,
      },
      reasoning: [String],
    },
    sectionScores: {
      skills: Number,
      projects: Number,
      experience: Number,
      education: Number,
      resumeQuality: Number,
    },
    matchedSkills: [String],
    missingSkills: [String],
    topStrength: String,
  },
  { timestamps: true }
);

candidateSchema.index({ ownerId: 1, jobId: 1, sourceType: 1 });
candidateSchema.index({ ownerId: 1, sourceType: 1, createdAt: -1 });

export default mongoose.model("Candidate", candidateSchema);
