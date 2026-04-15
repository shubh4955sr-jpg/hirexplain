import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, ClipboardList, Download, Share2, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ScoreRing";
import { SkillsRadarChart } from "@/charts/SkillsRadarChart";
import { SectionBarChart } from "@/charts/SectionBarChart";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";

export default function CandidateDetailPage() {
  const { id } = useParams();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    api
      .get(`/candidates/${id}`)
      .then(({ data }) => {
        setCandidate(data);
        setNotes(data.recruiterNotes || "");
      })
      .catch(() => toast.error("Unable to load candidate detail"))
      .finally(() => setLoading(false));
  }, [id]);

  const saveReview = async (reviewStatus) => {
    try {
      const { data } = await api.patch(`/candidates/${id}/review`, {
        reviewStatus,
        recruiterNotes: notes,
      });
      setCandidate(data);
      setNotes(data.recruiterNotes || "");
      toast.success("Review updated");
    } catch {
      toast.error("Could not save review update");
    }
  };

  const exportCandidateReport = () => {
    if (!candidate) return;
    const csv = [
      "Metric,Value",
      `"Candidate","${candidate.name}"`,
      `"Score","${candidate.normalizedScore}"`,
      `"Readiness","${candidate.readinessLevel}"`,
      `"Selection Probability","${candidate.selectionProbability}"`,
      `"Role Family","${candidate.roleFamily}"`,
      `"Top Strength","${candidate.topStrength}"`,
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "hirexplain-recruiter-candidate-report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const shareCandidateSummary = async () => {
    if (!candidate) return;
    const text = `${candidate.name} scored ${candidate.normalizedScore}% with ${candidate.readinessLevel} readiness and ${candidate.selectionProbability} selection outlook for ${candidate.roleFamily}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "HireXplain Candidate Summary", text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("Candidate summary copied to clipboard");
      }
    } catch {
      toast.error("Could not share candidate summary");
    }
  };

  return (
    <AppShell role="recruiter">
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : candidate ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={exportCandidateReport} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10">
              <Download className="mr-2 inline h-4 w-4" />
              Export report
            </button>
            <button type="button" onClick={shareCandidateSummary} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10">
              <Share2 className="mr-2 inline h-4 w-4" />
              Share summary
            </button>
          </div>
          <Card>
            <CardContent className="grid gap-6 pt-6 xl:grid-cols-[260px_1fr]">
              <div className="flex flex-col items-center justify-center gap-4 rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.95),rgba(15,23,42,0.55))] p-5">
                <ScoreRing score={candidate.normalizedScore} />
                <Badge>Rank #{candidate.rank || "-"}</Badge>
                <div className="grid w-full gap-3">
                  <div className="rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-center">
                    <p className="text-xs uppercase tracking-[0.24em] text-primary/80">Readiness</p>
                    <p className="mt-2 font-semibold text-white">{candidate.readinessLevel}</p>
                  </div>
                  <div className="rounded-2xl border border-accent/20 bg-accent/10 px-4 py-3 text-center">
                    <p className="text-xs uppercase tracking-[0.24em] text-accent/80">Selection outlook</p>
                    <p className="mt-2 font-semibold text-white">{candidate.selectionProbability}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                  <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
                    <p className="text-sm text-slate-400">Candidate snapshot</p>
                    <p className="mt-3 text-2xl font-bold">{candidate.name}</p>
                    <p className="mt-2 text-slate-300">{candidate.email}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge className="border-emerald-400/20 bg-emerald-500/10 text-emerald-200">{candidate.hiringRecommendation}</Badge>
                      <Badge className="border-white/10 bg-white/5">{candidate.confidenceLevel} confidence</Badge>
                      <Badge className="border-white/10 bg-white/5">Trust {candidate.authenticityAssessment?.trustLevel}</Badge>
                      <Badge className="capitalize border-white/10 bg-white/5">{candidate.roleFamily}</Badge>
                      <Badge className="capitalize border-white/10 bg-white/5">
                        {candidate.modeSource === "auto" ? `Detected ${candidate.detectedMode}` : candidate.detectedMode}
                      </Badge>
                      {(candidate.matchedSkills || []).map((skill) => <Badge key={skill} className="bg-emerald-500/10 text-emerald-200">{skill}</Badge>)}
                    </div>
                  </div>
                  <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
                    <p className="text-sm text-slate-400">Hiring call</p>
                    <p className="mt-3 text-lg text-white">{candidate.hiringRecommendation}</p>
                    <p className="mt-4 text-sm text-slate-300">{candidate.recruiterReasoning}</p>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    ["Overall Strength", candidate.overallStrength],
                    ["Hiring Readiness", candidate.hiringReadiness],
                    ["Candidate Type", candidate.candidateType],
                    ["Growth Potential", candidate.growthPotential?.level],
                    ["Project Strength", candidate.projectEvaluation?.realWorldStrength],
                    ["Trust Level", candidate.authenticityAssessment?.trustLevel],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{label}</p>
                      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 xl:grid-cols-3">
            {[
              ["Knowledge Level", candidate.capabilityLevels?.knowledgeLevel],
              ["Application Level", candidate.capabilityLevels?.applicationLevel],
              ["Experience Level", candidate.capabilityLevels?.experienceLevel],
            ].map(([label, data]) => (
              <Card key={label}>
                <CardHeader>
                  <CardTitle>{label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge className="border-white/10 bg-white/5">{data?.level}</Badge>
                  <p className="mt-4 text-sm leading-6 text-slate-300">{data?.reasoning}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Radar chart</CardTitle><CardDescription>Section-level balance for this candidate.</CardDescription></CardHeader>
              <CardContent><SkillsRadarChart sectionScores={candidate.sectionScores} /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Bar chart</CardTitle><CardDescription>Transparent section scores.</CardDescription></CardHeader>
              <CardContent><SectionBarChart sectionScores={candidate.sectionScores} /></CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-300" />Strengths</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {(candidate.strengths || []).map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">{item}</div>)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><AlertCircle className="h-5 w-5 text-amber-300" />Weaknesses</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {(candidate.weaknesses || []).map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">{item}</div>)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" />Explainable AI</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {(candidate.explanations || []).map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">{item}</div>)}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Project evaluation</CardTitle>
                <CardDescription>{candidate.projectEvaluation?.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge>Tier 1: {candidate.projectEvaluation?.tierDistribution?.tier1 || 0}</Badge>
                  <Badge>Tier 2: {candidate.projectEvaluation?.tierDistribution?.tier2 || 0}</Badge>
                  <Badge>Tier 3: {candidate.projectEvaluation?.tierDistribution?.tier3 || 0}</Badge>
                </div>
                {(candidate.projectEvaluation?.projects || []).map((project) => (
                  <div key={`${project.name}-${project.tier}`} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-semibold text-white">{project.name}</p>
                      <Badge>{project.tier}</Badge>
                    </div>
                    <p className="mt-3 text-sm text-slate-300">{project.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(project.evidenceSignals || []).map((signal) => <Badge key={signal} className="border-white/10 bg-slate-950/45">{signal}</Badge>)}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Platform insights</CardTitle>
                <CardDescription>Confidence is based on the amount of verifiable external proof available.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold text-white">GitHub</p>
                  <p className="mt-2 text-sm text-slate-300">Strength: {candidate.platformInsights?.github?.strength} | Ownership: {candidate.platformInsights?.github?.ownershipLevel} | Authenticity: {candidate.platformInsights?.github?.authenticitySignals}</p>
                  <p className="mt-2 text-sm text-slate-400">{candidate.platformInsights?.github?.reasoning}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold text-white">LeetCode / DSA</p>
                  <p className="mt-2 text-sm text-slate-300">Level: {candidate.platformInsights?.leetcode?.dsaLevel} | Consistency: {candidate.platformInsights?.leetcode?.consistency}</p>
                  <p className="mt-2 text-sm text-slate-400">{candidate.platformInsights?.leetcode?.reasoning}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold text-white">LinkedIn / professional signal</p>
                  <p className="mt-2 text-sm text-slate-300">Signal: {candidate.platformInsights?.linkedin?.professionalSignal}</p>
                  <p className="mt-2 text-sm text-slate-400">{candidate.platformInsights?.linkedin?.reasoning}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-accent" />Recruiter summary</CardTitle>
              <CardDescription>Quick summary for a hiring review discussion.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
                This candidate is currently classified as <span className="font-semibold text-white">{candidate.readinessLevel}</span> with a <span className="font-semibold text-white">{candidate.selectionProbability}</span> selection outlook and <span className="font-semibold text-white">{candidate.confidenceLevel}</span> evidence confidence.
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
                Role family: <span className="font-semibold capitalize text-white">{candidate.roleFamily}</span>. Candidate type: <span className="font-semibold text-white">{candidate.candidateType}</span>. Top strength: <span className="font-semibold text-white">{candidate.topStrength}</span>.
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
                Growth potential is <span className="font-semibold text-white">{candidate.growthPotential?.level}</span>. {candidate.growthPotential?.reasoning}
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
                Trust level is <span className="font-semibold text-white">{candidate.authenticityAssessment?.trustLevel}</span>. {(candidate.authenticityAssessment?.notes || []).join(" ")}
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 text-sm text-slate-200 md:col-span-2">
                <p className="font-semibold text-white">Interview focus areas</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(candidate.interviewFocusAreas || []).map((item) => <Badge key={item} className="border-white/10 bg-slate-950/45">{item}</Badge>)}
                </div>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 md:col-span-2">
                <p className="text-sm font-semibold text-white">Recruiter notes</p>
                <textarea
                  className="mt-3 min-h-28 w-full rounded-2xl border border-white/10 bg-slate-950/45 px-4 py-3 text-sm text-white outline-none"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Add interviewer notes, concerns, or hiring comments..."
                />
                <div className="mt-4 flex flex-wrap gap-3">
                  <Badge className="capitalize border-white/10 bg-white/5">Current status: {candidate.reviewStatus || "new"}</Badge>
                  <button type="button" onClick={() => saveReview("shortlisted")} className="rounded-2xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary transition hover:bg-primary/20">Shortlist</button>
                  <button type="button" onClick={() => saveReview("hold")} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10">Hold</button>
                  <button type="button" onClick={() => saveReview("rejected")} className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-200 transition hover:bg-rose-500/20">Reject</button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </AppShell>
  );
}
