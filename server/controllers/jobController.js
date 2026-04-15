import Job from "../models/Job.js";
import Candidate from "../models/Candidate.js";

export const createJob = async (req, res) => {
  const job = await Job.create({
    title: req.body.title,
    description: req.body.description,
    userId: req.user._id,
  });

  res.status(201).json(job);
};

export const getJobs = async (req, res) => {
  const jobs = await Job.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json(jobs);
};

export const updateJob = async (req, res) => {
  const job = await Job.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    {
      title: req.body.title,
      description: req.body.description,
    },
    { new: true }
  );

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  res.json(job);
};

export const deleteJob = async (req, res) => {
  const job = await Job.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  await Candidate.deleteMany({ ownerId: req.user._id, jobId: job._id });

  res.json({ message: "Job deleted" });
};

export const getJobCandidates = async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, userId: req.user._id });
  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  const candidates = await Candidate.find({
    ownerId: req.user._id,
    jobId: job._id,
    sourceType: "recruiter-upload",
  }).sort({ rank: 1, normalizedScore: -1 });

  res.json(candidates);
};
