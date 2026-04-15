import { Router } from "express";
import {
  analyzeCandidateResume,
  candidateUpload,
  getCandidateDetail,
  getCandidateSummary,
  getMyCandidateAnalyses,
  rankCandidates,
  recruiterUpload,
  updateCandidateReview,
} from "../controllers/candidateController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.post(
  "/analyze",
  protect,
  requireRole("candidate"),
  candidateUpload,
  analyzeCandidateResume
);
router.get(
  "/my-analyses",
  protect,
  requireRole("candidate"),
  getMyCandidateAnalyses
);
router.post(
  "/rank-candidates",
  protect,
  requireRole("recruiter"),
  recruiterUpload,
  rankCandidates
);
router.get(
  "/candidates/:id/summary",
  protect,
  requireRole("recruiter"),
  getCandidateSummary
);
router.get("/candidates/:id", protect, getCandidateDetail);
router.patch(
  "/candidates/:id/review",
  protect,
  requireRole("recruiter"),
  updateCandidateReview
);

export default router;
