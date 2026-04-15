import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import candidateRoutes from "./routes/candidateRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import { connectDatabase } from "./config/db.js";

dotenv.config();

// Fail fast if critical env vars are missing
if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is not set.");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.warn("WARNING: MONGODB_URI not set, falling back to local MongoDB.");
}

const app = express();
const port = process.env.PORT || 5055;

app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map(s => s.trim());
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin || allowed.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "hirexplain-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api", candidateRoutes);
app.use("/api/jobs", jobRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Global error handler — catches both sync throws and next(err)
app.use((err, _req, res, _next) => {
  console.error("[Error]", err.message || err);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

connectDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`HireXplain API running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed", error);
    process.exit(1);
  });
