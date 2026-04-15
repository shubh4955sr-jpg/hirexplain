import { Router } from "express";
import {
  createJob,
  deleteJob,
  getJobCandidates,
  getJobs,
  updateJob,
} from "../controllers/jobController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(protect, requireRole("recruiter"));

router.post("/", createJob);
router.get("/", getJobs);
router.put("/:id", updateJob);
router.delete("/:id", deleteJob);
router.get("/:id/candidates", getJobCandidates);

export default router;
