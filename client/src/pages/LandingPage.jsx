import { motion } from "framer-motion";
import { ArrowRight, BarChart3, FileSearch, ShieldCheck, Sparkles, Users2, LineChart, ScanSearch } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/Logo";

const features = [
  {
    icon: FileSearch,
    title: "Candidate Resume Analysis",
    description: "Upload a resume, align it to a real JD, and receive explainable section-by-section scoring.",
  },
  {
    icon: BarChart3,
    title: "Recruiter Ranking Intelligence",
    description: "Rank multiple applicants with fair weighting, normalization, filters, and evidence-based detail views.",
  },
  {
    icon: ShieldCheck,
    title: "Bias Reduction Layer",
    description: "Normalize scores, penalize stuffing, reward measurable impact, and explain every major scoring decision.",
  },
];

const proofPoints = [
  ["Explainable scoring", "Every score includes reasons, strengths, weaknesses, and role-fit evidence."],
  ["Fairer ranking", "Dynamic weighting, normalization, and anti-keyword-stuffing penalties reduce noisy ranking."],
  ["Built for multiple professions", "Supports engineering, sales, marketing, finance, HR, design, operations, and broader corporate roles."],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-hero-grid">
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link to="/auth">Login</Link>
            </Button>
            <Button asChild>
              <Link to="/auth">Get Started</Link>
            </Button>
          </div>
        </header>

        <section className="grid gap-10 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:py-20">
          <div className="space-y-8">
            <Badge className="border-primary/30 bg-primary/10 text-primary">
              Explainable AI hiring platform
            </Badge>
            <div className="space-y-5">
              <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="editorial-title max-w-4xl text-5xl font-bold leading-[0.96] md:text-7xl">
                JD-aware hiring intelligence with cleaner decisions and better trust.
              </motion.h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-300">
                HireXplain helps candidates improve faster and helps recruiters rank talent with evidence-first reasoning, fair weighting, and a premium decision workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Button size="lg" asChild>
                <Link to="/auth">
                  Enter the platform
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <Link to="/auth">Choose candidate or recruiter</Link>
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { icon: Users2, title: "Multi-user ready" },
                { icon: ScanSearch, title: "JD-aware scoring" },
                { icon: LineChart, title: "Recruiter-grade reporting" },
              ].map((item) => (
                <div key={item.title} className="premium-card rounded-[28px] p-5">
                  <item.icon className="h-5 w-5 text-primary" />
                  <p className="mt-4 font-semibold text-white">{item.title}</p>
                </div>
              ))}
            </div>
          </div>

          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="spotlight-card rounded-[38px] p-6 md:p-7">
            <div className="grid gap-5">
              <div className="grid gap-4 rounded-[30px] border border-white/10 bg-slate-950/55 p-5 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="section-label">Live platform snapshot</p>
                  <h3 className="mt-3 text-3xl font-bold text-white">From raw resume to recruiter-ready decision</h3>
                  <p className="mt-3 max-w-md text-sm leading-7 text-slate-300">
                    Score, confidence, JD match, risk, and human-readable reasoning stay together in one clean workflow.
                  </p>
                </div>
                <div className="animate-float rounded-[28px] border border-primary/20 bg-gradient-to-br from-primary/15 to-accent/15 p-5">
                  <Sparkles className="h-12 w-12 text-primary" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ["Ability score", "82", "Skill depth + project quality"],
                  ["Confidence", "68", "Proof and consistency signals"],
                  ["Decision", "Hire", "Fast recruiter summary"],
                ].map(([label, value, note]) => (
                  <div key={label} className="rounded-[26px] border border-white/10 bg-white/5 p-5">
                    <p className="section-label">{label}</p>
                    <p className="mt-3 text-3xl font-bold text-white">{value}</p>
                    <p className="mt-2 text-sm text-slate-400">{note}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4">
                {features.map((feature) => (
                  <Card key={feature.title} className="bg-white/5 transition hover:border-primary/30 hover:shadow-glow">
                    <CardHeader className="pb-3">
                      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20">
                        <feature.icon className="h-5 w-5 text-primary" />
                      </div>
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription>{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        <section className="grid gap-6 pb-16 lg:grid-cols-3">
          {proofPoints.map(([title, description]) => (
            <div key={title} className="premium-card rounded-[32px] p-6">
              <p className="section-label text-primary/80">Why it stands out</p>
              <h3 className="mt-4 text-2xl font-bold text-white">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">{description}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
