import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Download, FileUp, Lightbulb, ListFilter, PanelLeftOpen, ScanSearch, Share2, Sparkles, Target, TrendingUp, X } from "lucide-react";
import api from "@/lib/api";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ScoreRing";
import { SkillsRadarChart } from "@/charts/SkillsRadarChart";
import { SectionBarChart } from "@/charts/SectionBarChart";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";

const jdExamples = [
  "Frontend Developer using React, TypeScript, and REST APIs",
  "Marketing Manager focused on campaigns, SEO, analytics, and content strategy",
  "Sales Executive responsible for lead generation, CRM, negotiation, and revenue growth",
  "Financial Analyst with reporting, forecasting, Excel, and budgeting",
  "HR Recruiter handling sourcing, talent acquisition, onboarding, and stakeholder management",
  "UI/UX Designer with Figma, wireframing, prototyping, and user research",
];

const sectionMeta = [
  ["skills", "Role fit"],
  ["projects", "Impact"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["resumeQuality", "Resume quality"],
];

export default function CandidateDashboard() {
  const [mode, setMode] = useState("auto");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [result, setResult] = useState(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      const { data } = await api.get("/my-analyses");
      setHistory(data);
    } catch {
      toast.error("Could not load past analyses");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const onAnalyze = async () => {
    if (!resumeFile || !jobDescription.trim()) {
      toast.error("Upload a resume and add a job description");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      formData.append("jobDescription", jobDescription);
      formData.append("mode", mode);
      const { data } = await api.post("/analyze", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(data);
      setWorkspaceOpen(false);
      await fetchHistory();
      toast.success("Analysis completed");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const openSavedAnalysis = async (candidateId) => {
    try {
      const { data } = await api.get(`/candidates/${candidateId}`);
      setResult(data);
      setWorkspaceOpen(false);
      toast.success("Past analysis loaded");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Could not open saved analysis");
    }
  };

  const exportCurrentReport = () => {
    if (!result) return;
    const lines = [
      ["Overall Score", result.normalizedScore],
      ["Readiness", result.readinessLevel],
      ["Selection Probability", result.selectionProbability],
      ["Role Family", result.roleFamily],
      ["Detected Mode", result.detectedMode],
      ["Skill Match", result.skillMatch],
      ["Top Strength", result.strengths?.[0] || ""],
    ];
    const csv = ["Metric,Value", ...lines.map(([label, value]) => `"${label}","${value}"`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hirexplain-candidate-report.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const shareCurrentReport = async () => {
    if (!result) return;
    const text = `HireXplain report: ${result.normalizedScore}% overall, ${result.readinessLevel} readiness, ${result.selectionProbability} selection outlook, role family ${result.roleFamily}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "HireXplain Candidate Report", text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("Summary copied to clipboard");
      }
    } catch {
      toast.error("Could not share report");
    }
  };

  const summaryCards = useMemo(() => {
    if (!result) return [];
    return [
      ["Readiness", result.readinessLevel, "Current job-readiness classification", "border-primary/20 bg-primary/10 text-primary"],
      ["Selection outlook", result.selectionProbability, "Shortlist probability tier", "border-accent/20 bg-accent/10 text-accent"],
      ["Career level", result.detectedMode, result.modeSource === "auto" ? "Auto-detected from resume" : "Used as selected for scoring", "border-white/10 bg-white/5 text-white"],
      ["Role family", result.roleFamily, "Profession category inferred from the job description", "border-emerald-400/20 bg-emerald-500/10 text-emerald-200"],
    ];
  }, [result]);

  const qualityCards = useMemo(() => {
    if (!result) return [];
    return [
      ["ATS score", result.resumeQuality.atsScore],
      ["Readability", result.resumeQuality.readability],
      ["Structure", result.resumeQuality.structure],
    ];
  }, [result]);

  return (
    <AppShell role="candidate">
      <div className="space-y-6">
        <div className="rounded-[30px] border border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(110,231,216,0.08),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="section-label">Candidate Report Workspace</p>
            <h2 className="editorial-title mt-2 text-3xl font-bold text-white">Continuous full analysis report</h2>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">The main canvas is reserved for the report itself, while setup and history stay tucked into the workspace panel so the reading experience stays cleaner.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {result && (
              <>
                <Button variant="secondary" onClick={exportCurrentReport}><Download className="mr-2 h-4 w-4" />Export report</Button>
                <Button variant="secondary" onClick={shareCurrentReport}><Share2 className="mr-2 h-4 w-4" />Share summary</Button>
              </>
            )}
            <Button variant="secondary" onClick={() => setWorkspaceOpen(true)}><PanelLeftOpen className="mr-2 h-4 w-4" />Workspace panel</Button>
          </div>
        </div>
        </div>

        {!result ? (
          <Card className="premium-card grid min-h-[620px] place-items-center">
            <div className="max-w-xl space-y-5 px-6 text-center">
              <div className="mx-auto grid h-24 w-24 place-items-center rounded-[32px] bg-gradient-to-br from-primary/20 to-accent/20">
                <ListFilter className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-3xl font-bold text-white">Your full report will appear here</h3>
              <p className="text-base leading-7 text-slate-400">Run one analysis and this screen becomes a complete scrollable report with score explanation, charts, strengths, weaknesses, ATS quality, feedback, and roadmap in one place.</p>
              <Button size="lg" onClick={() => setWorkspaceOpen(true)}><PanelLeftOpen className="mr-2 h-4 w-4" />Start from workspace</Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
            <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
              <Card className="premium-card overflow-hidden rounded-[30px]">
                <CardContent className="space-y-5 pt-6">
                  <div className="rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.95),rgba(15,23,42,0.55))] p-5">
                    <div className="flex items-center justify-center"><ScoreRing score={result.normalizedScore} /></div>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <Badge className="capitalize border-primary/20 bg-primary/10 text-primary">{result.mode} mode</Badge>
                      <Badge className="capitalize border-white/10 bg-white/5">{result.roleFamily}</Badge>
                    </div>
                    <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Analysis signal</p>
                      <p className="mt-2 text-sm leading-6 text-white">{result.modeExplanation}</p>
                    </div>
                  </div>
                  <div className="grid gap-3">
                    {summaryCards.map(([label, value, hint, tone]) => (
                      <div key={label} className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                        <div className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-medium ${tone}`}>{label}</div>
                        <p className="mt-4 text-xl font-semibold capitalize text-white">{value}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-400">{hint}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-3">
                    {qualityCards.map(([label, value]) => (
                      <div key={label} className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-400">{label}</p>
                        <p className="mt-3 text-3xl font-bold text-white">{value}%</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="premium-card overflow-hidden rounded-[30px]">
                  <CardContent className="space-y-6 pt-6">
                    <div className="grid gap-6 2xl:grid-cols-[1.15fr_0.85fr]">
                      <div className="space-y-4">
                        <Badge className="w-fit border-primary/20 bg-primary/10 text-primary">Executive summary</Badge>
                        <div>
                          <h3 className="text-3xl font-bold text-white">Transparent report for this job match</h3>
                          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">This report combines role-fit scoring, evidence quality, ATS readiness, and explainable feedback so you can understand both your current position and the fastest path to improvement.</p>
                        </div>
                        <div className="grid gap-4 lg:grid-cols-2">
                          <div className="rounded-[26px] border border-emerald-400/20 bg-emerald-500/10 p-5">
                            <p className="text-xs uppercase tracking-[0.24em] text-emerald-200/80">Top strength</p>
                            <p className="mt-3 text-lg leading-7 text-white">{result.strengths?.[0] || "No primary strength captured yet."}</p>
                          </div>
                          <div className="rounded-[26px] border border-amber-300/20 bg-amber-500/10 p-5">
                            <p className="text-xs uppercase tracking-[0.24em] text-amber-100/80">Main improvement gap</p>
                            <p className="mt-3 text-lg leading-7 text-white">{result.weaknesses?.[0] || "No major weakness captured yet."}</p>
                          </div>
                        </div>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
                          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Role fit coverage</p>
                          <p className="mt-3 text-3xl font-bold text-white">{result.skillMatch}%</p>
                          <p className="mt-2 text-sm leading-6 text-slate-400">Relevant skill and capability coverage against the job description.</p>
                        </div>
                        <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
                          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Detected profile</p>
                          <p className="mt-3 text-3xl font-bold capitalize text-white">{result.detectedMode}</p>
                          <p className="mt-2 text-sm leading-6 text-slate-400">{result.modeSource === "auto" ? "Detected from resume signals automatically." : "Chosen directly before scoring."}</p>
                        </div>
                        <div className="rounded-[24px] border border-white/10 bg-white/5 p-5 sm:col-span-2">
                          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Section scoring snapshot</p>
                          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {sectionMeta.map(([key, label]) => (
                              <div key={key} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</p>
                                <p className="mt-2 text-2xl font-semibold text-white">{result.sectionScores[key]}%</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <div className="grid gap-6 2xl:grid-cols-2">
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />Matched capabilities</CardTitle>
                    <CardDescription>Skills and signals already aligned with the target role.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-3">
                    {result.matchedSkills.map((item) => <Badge key={item} className="bg-emerald-500/15 text-emerald-200">{item}</Badge>)}
                  </CardContent>
                </Card>
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><ScanSearch className="h-5 w-5 text-rose-300" />Missing capabilities</CardTitle>
                    <CardDescription>The most important role signals that are still missing or under-evidenced.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-3">
                    {result.missingSkills.map((item) => <Badge key={item} className="bg-rose-500/15 text-rose-200">{item}</Badge>)}
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 2xl:grid-cols-2">
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle>Radar chart</CardTitle>
                    <CardDescription>Section balance across your resume profile.</CardDescription>
                  </CardHeader>
                  <CardContent><SkillsRadarChart sectionScores={result.sectionScores} /></CardContent>
                </Card>
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle>Bar chart</CardTitle>
                    <CardDescription>Transparent section-wise scoring so you can see where the score came from.</CardDescription>
                  </CardHeader>
                  <CardContent><SectionBarChart sectionScores={result.sectionScores} /></CardContent>
                </Card>
              </div>

              <div className="grid gap-6 2xl:grid-cols-2">
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-300" />Strengths</CardTitle>
                    <CardDescription>Your strongest signals for this role.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {result.strengths.map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">{item}</div>)}
                  </CardContent>
                </Card>
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><AlertCircle className="h-5 w-5 text-amber-300" />Weaknesses</CardTitle>
                    <CardDescription>The gaps currently reducing your score.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {result.weaknesses.map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">{item}</div>)}
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 2xl:grid-cols-2">
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" />Explainable AI reasoning</CardTitle>
                    <CardDescription>Why the platform gave this score and what influenced it most.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="space-y-3">
                      {result.explanations.map((item, index) => (
                        <AccordionItem value={`item-${index}`} key={item}>
                          <AccordionTrigger>Reason {index + 1}</AccordionTrigger>
                          <AccordionContent>{item}</AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Lightbulb className="h-5 w-5 text-secondary" />Improvement feedback</CardTitle>
                    <CardDescription>Specific actions that can lift your role fit and clarity.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(result.feedback || []).map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">{item}</div>)}
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 2xl:grid-cols-2">
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Target className="h-5 w-5 text-primary" />Weekly roadmap</CardTitle>
                    <CardDescription>A simple week-by-week plan to improve the next version of this resume.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {result.roadmap.map((item, index) => (
                      <div key={item} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{index + 1}</div>
                          {index !== result.roadmap.length - 1 && <div className="mt-2 h-full w-px bg-white/10" />}
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">{item}</div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card className="premium-card">
                  <CardHeader>
                    <CardTitle>Industry recommendations</CardTitle>
                    <CardDescription>Suggested capabilities and focus areas based on this role family.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-3">
                    {result.recommendations.map((item) => <Badge key={item} className="border-accent/30 bg-accent/10 px-4 py-2 text-accent">{item}</Badge>)}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {workspaceOpen && (
          <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/55 backdrop-blur-sm">
            <motion.div initial={{ x: 440 }} animate={{ x: 0 }} exit={{ x: 440 }} className="dashboard-scroll h-full w-full max-w-[480px] overflow-y-auto border-l border-white/10 bg-[#081224] p-5 shadow-[0_0_80px_rgba(2,8,23,0.5)]">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-primary/80">Workspace Panel</p>
                  <h3 className="mt-2 text-2xl font-bold text-white">Resume setup and saved reports</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">Use this side panel only for running a new analysis or reopening an older one. The report stays in the main canvas.</p>
                </div>
                <Button variant="secondary" size="icon" onClick={() => setWorkspaceOpen(false)}><X className="h-4 w-4" /></Button>
              </div>

              <Card className="premium-card overflow-hidden">
                <CardHeader>
                  <Badge className="w-fit border-primary/20 bg-primary/10 text-primary">Resume Upload + JD Matching</Badge>
                  <CardTitle className="text-xl">Analyze your resume</CardTitle>
                  <CardDescription>Everything needed to run a fresh report lives here.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
                    event.preventDefault();
                    const file = event.dataTransfer.files?.[0];
                    if (file) setResumeFile(file);
                  }} className="rounded-[28px] border border-dashed border-primary/30 bg-primary/5 p-6 text-center">
                    <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-primary/20 to-accent/20">
                      <FileUp className="h-8 w-8 text-primary" />
                    </div>
                    <p className="font-semibold">Drop your resume here</p>
                    <p className="mt-2 text-sm text-slate-400">Current file: {resumeFile?.name || "none selected"}</p>
                    <input type="file" accept=".pdf,.txt" className="mt-4 block w-full text-sm text-slate-300 file:mr-4 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-white/20" onChange={(event) => setResumeFile(event.target.files?.[0] || null)} />
                  </div>

                  <div className="grid gap-3">
                    {["auto", "fresher", "experienced"].map((entry) => (
                      <button key={entry} type="button" onClick={() => setMode(entry)} className={`rounded-2xl border p-4 text-left transition ${mode === entry ? "border-primary/40 bg-primary/10 shadow-glow" : "border-white/10 bg-white/5"}`}>
                        <p className="font-semibold capitalize">{entry}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          {entry === "auto"
                            ? "Automatically detect whether the profile is fresher or experienced from resume signals."
                            : entry === "fresher"
                              ? "Skills, projects, education, and resume quality carry more weight."
                              : "Skills, experience, projects, and leadership signals drive the score."}
                        </p>
                      </button>
                    ))}
                  </div>

                  <Textarea placeholder="Paste the target job description here..." value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} />

                  <div className="flex flex-wrap gap-2">
                    {jdExamples.map((example) => (
                      <button key={example} type="button" onClick={() => setJobDescription(example)} className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition hover:border-primary/30 hover:bg-primary/10 hover:text-white">
                        {example}
                      </button>
                    ))}
                  </div>

                  <Button className="w-full" size="lg" onClick={onAnalyze} disabled={loading}>{loading ? "Processing resume..." : "Run explainable analysis"}</Button>
                </CardContent>
              </Card>

              <Card className="premium-card mt-6">
                <CardHeader>
                  <CardTitle className="text-xl">Previous analyses</CardTitle>
                  <CardDescription>Reopen your saved reports and compare progress over time.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {historyLoading ? (
                    <>
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-24 w-full" />
                    </>
                  ) : history.length ? (
                    history.slice(0, 10).map((item) => (
                      <motion.div key={item._id} whileHover={{ y: -2 }} className="premium-card rounded-2xl border border-white/10 bg-white/5 p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">{item.name}</p>
                            <p className="text-sm text-slate-400">{formatDate(item.createdAt)}</p>
                          </div>
                          <div className="flex flex-wrap justify-end gap-2">
                            <Badge>{item.normalizedScore}%</Badge>
                            <Badge className="border-primary/20 bg-primary/10 text-primary">{item.readinessLevel}</Badge>
                          </div>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-slate-300">{item.topStrength}</p>
                        <Button variant="secondary" className="mt-4 w-full" onClick={() => openSavedAnalysis(item._id)}>Open saved report</Button>
                      </motion.div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-400">Your analyses will appear here after your first run.</div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
