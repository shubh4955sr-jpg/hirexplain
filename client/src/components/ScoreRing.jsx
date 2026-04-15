import { motion } from "framer-motion";

export function ScoreRing({ score }) {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg className="-rotate-90" height="160" width="160">
        <circle cx="80" cy="80" r={radius} stroke="rgba(148,163,184,0.14)" strokeWidth="14" fill="transparent" />
        <motion.circle
          cx="80"
          cy="80"
          r={radius}
          stroke="url(#scoreGradient)"
          strokeWidth="14"
          fill="transparent"
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          strokeDasharray={circumference}
        />
        <defs>
          <linearGradient id="scoreGradient">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <div className="text-4xl font-bold text-white">{score}</div>
        <div className="text-xs uppercase tracking-[0.35em] text-slate-400">Overall</div>
      </div>
    </div>
  );
}
