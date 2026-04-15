import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  BriefcaseBusiness, CheckCircle2, ChevronDown, ChevronUp,
  Download, Eye, EyeOff, FileUp, Pencil, Plus, Search,
  Star, Trash2, UserCheck, XCircle
} from "lucide-react";
import api from "@/lib/api";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";

const initialJobForm = { title: "", description: "", id: null };

const scoreColor = (s) => s >= 75 ? "text-emerald-400" : s >= 50 ? "text-amber-400" : "text-rose-400";
const scoreBorder = (s) => s >= 75 ? "border-emerald-500/40 bg-emerald-500/10" : s >= 50 ? "border-amber-500/40 bg-amber-500/10" : "border-rose-500/40 bg-rose-500/10";

const STATUS = {
  shortlisted: { label: "Shortlisted", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300", Icon: CheckCircle2 },
  hold:        { label: "On Hold",     cls: "border-amber-500/30 bg-amber-500/10 text-amber-300",   Icon: Star },
  rejected:    { label: "Rejected",    cls: "border-rose-500/30 bg-rose-500/10 text-rose-300",     Icon: XCircle },
  new:         { label: "New",         cls: "border-white/10 bg-white/5 text-slate-400",            Icon: Eye },
};

function ScoreBadge({ score }) {
  const s = score ?? 0;
  return (
    <div className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl border font-bold ${scoreBorder(s)}`}>
      <span className={`text-lg leading-none ${scoreColor(s)}`}>{s}</span>
      <span className="text-[9px] uppercase tracking-widest text-slate-500">score</span>
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-center">
      <p className="text-[10px] uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value || "—"}</p>
    </div>
  );
}

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [jobForm, setJobForm] = useState(initialJobForm);
  const [files, setFiles] = useState([]);
  const [mode, setMode] = useState("auto");
  const [ranking, setRanking] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [savingJob, setSavingJob] = useState(false);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [compareIds, setCompareIds] = useState([]);
  const [blindReview, setBlindReview] = useState(false);
  const [compareDetails, setCompareDetails] = useState([]);
  const [compareLoading, setCompareLoading] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [expandedDetail, setExpandedDetail] = useState(null);
  const [expandedLoading, setExpandedLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("jobs"); // "jobs" | "upload"

  const fetchJobs = async () => {
    try {
      const { data } = await api.get("/jobs");
      setJobs(data);
      if (!selectedJobId && data.length) setSelectedJobId(data[0]._id);
    } catch { toast.error("Unable to load jobs"); }
    finally { setLoadingJobs(false); }
  };

  const fetchCandidates = async (jobId) => {
    if (!jobId) return setRanking([]);
    try {
      const { data } = await api.get(`/jobs/${jobId}/candidates`);
      setRanking(data);
    } catch { toast.error("Could not load candidates"); }
  };

  useEffect(() => { fetchJobs(); }, []);
  useEffect(() => { if (selectedJobId) fetchCandidates(selectedJobId); }, [selectedJobId]);

  const submitJob = async () => {
    if (!jobForm.title.trim() || !jobForm.description.trim()) return toast.error("Add a title and description");
    setSavingJob(true);
    try {
      if (jobForm.id) {
        await api.put(`/jobs/${jobForm.id}`, { title: jobForm.title, description: jobForm.description });
        toast.success("Job updated");
      } else {
        await api.post("/jobs", { title: jobForm.title, description: jobForm.description });
        toast.success("Job created");
      }
      setJobForm(initialJobForm);
      await fetchJobs();
    } catch (e) { toast.error(e.response?.data?.message || "Failed to save job"); }
    finally { setSavingJob(false); }
  };

  const removeJob = async (id) => {
    try {
      await api.delete(`/jobs/${id}`);
      toast.success("Job deleted");
      if (selectedJobId === id) { setSelectedJobId(""); setRanking([]); }
      await fetchJobs();
    } catch { toast.error("Failed to delete job"); }
  };

  const runRanking = async () => {
    if (!selectedJobId || !files.length) return toast.error("Choose a job and upload resumes");
    setRankingLoading(true);
    try {
      const fd = new FormData();
      fd.append("jobId", selectedJobId);
      fd.append("mode", mode);
      Array.from(files).forEach(f => fd.append("resumes", f));
      const { data } = await api.post("/rank-candidates", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setRanking(data.candidates);
      setActiveTab("jobs");
      toast.success(`${data.candidates.length} candidates ranked`);
    } catch (e) { toast.error(e.response?.data?.message || "Ranking failed"); }
    finally { setRankingLoading(false); }
  };

  const filteredRanking = useMemo(() => {
    const list = ranking.filter(c => {
      const q = search.toLowerCase();
      const nameMatch = c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q);
      const skills = c.skills || c.matchedSkills || [];
      const skillMatch = skillFilter ? skills.some(s => s.toLowerCase().includes(skillFilter.toLowerCase())) : true;
      return nameMatch && skillMatch;
    });
    return list.sort((a, b) => sortOrder === "desc"
      ? (b.score || b.normalizedScore || 0) - (a.score || a.normalizedScore || 0)
      : (a.score || a.normalizedScore || 0) - (b.score || b.normalizedScore || 0));
  }, [ranking, search, skillFilter, sortOrder]);

  useEffect(() => {
    if (!compareIds.length) { setCompareDetails([]); return; }
    setCompareLoading(true);
    const ids = compareIds.slice(0, 2);
    Promise.all(ids.map(id => api.get(`/candidates/${id}`)))
      .then(results => {
        const ordered = ids.map(id => results.map(r => r.data).find(c => (c._id || c.id) === id)).filter(Boolean);
        setCompareDetails(ordered);
      })
      .catch(() => { setCompareDetails([]); toast.error("Could not load comparison"); })
      .finally(() => setCompareLoading(false));
  }, [compareIds]);

  const toggleCompare = (id) => setCompareIds(cur => {
    if (cur.includes(id)) return cur.filter(x => x !== id);
    if (cur.length >= 2) return [...cur.slice(1), id];
    return [...cur, id];
  });

  const toggleExpand = async (id) => {
    if (expandedId === id) { setExpandedId(null); setExpandedDetail(null); return; }
    setExpandedId(id);
    setExpandedLoading(true);
    try {
      const { data } = await api.get(`/candidates/${id}`);
      setExpandedDetail(data);
    } catch { setExpandedDetail(null); toast.error("Could not load details"); }
    finally { setExpandedLoading(false); }
  };

  const updateStatus = async (id, reviewStatus) => {
    try {
      const { data } = await api.patch(`/candidates/${id}/review`, { reviewStatus });
      setRanking(cur => cur.map(c => (c.id || c._id) === id ? { ...c, reviewStatus: data.reviewStatus } : c));
      toast.success(`Marked as ${reviewStatus}`);
    } catch { toast.error("Could not update status"); }
  };

  const exportCSV = () => {
    if (!filteredRanking.length) return toast.error("No candidates to export");
    const rows = [
      ["Rank","Name","Email","Score","Readiness","Selection","Role","Status","Top Strength"].join(","),
      ...filteredRanking.map(c => [c.rank, `"${c.name}"`, `"${c.email}"`, c.score||c.normalizedScore, c.readinessLevel, c.selectionProbability, c.roleFamily, c.reviewStatus||"new", `"${c.topStrength||""}"`].join(",")),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "hirexplain-ranking.csv";
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  const selectedJob = jobs.find(j => j._id === selectedJobId);
  const shortlisted = filteredRanking.filter(c => c.reviewStatus === "shortlisted").length;
  const onHold = filteredRanking.filter(c => c.reviewStatus === "hold").length;

  return (
    <AppShell role="recruiter">
      <div className="space-y-6">

        {/* ── Page Header ── */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary/70">Recruiter Workspace</p>
            <h1 className="mt-0.5 text-xl font-bold text-white">Hiring Intelligence Dashboard</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {filteredRanking.length > 0 && (
              <>
                <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">{shortlisted} Shortlisted</span>
                <span className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">{onHold} On Hold</span>
                <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300">{filteredRanking.length} Total</span>
              </>
            )}
            <button type="button" onClick={() => setBlindReview(v => !v)} className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${blindReview ? "border-primary/40 bg-primary/10 text-primary" : "border-white/10 bg-white/5 text-slate-400 hover:text-white"}`}>
              {blindReview ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {blindReview ? "Blind ON" : "Blind OFF"}
            </button>
            <button type="button" onClick={exportCSV} className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-400 transition hover:text-white">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* ── Main Layout ── */}
        <div className="grid gap-6 xl:grid-cols-[340px_1fr]">

          {/* ── LEFT PANEL ── */}
          <div className="space-y-4">

            {/* Tab switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
              {[["jobs","Jobs & Setup"],["upload","Upload & Rank"]].map(([tab, label]) => (
                <button key={tab} type="button" onClick={() => setActiveTab(tab)}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition ${activeTab === tab ? "bg-white text-slate-950 shadow" : "text-slate-400 hover:text-white"}`}>
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "jobs" && (
              <div className="space-y-4">
                {/* Job form */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{jobForm.id ? "Edit Job" : "New Job"}</p>
                  <Input placeholder="Job title e.g. Senior React Developer" value={jobForm.title} onChange={e => setJobForm(c => ({ ...c, title: e.target.value }))} />
                  <Textarea rows={4} placeholder="Paste the full job description here..." value={jobForm.description} onChange={e => setJobForm(c => ({ ...c, description: e.target.value }))} />
                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={submitJob} disabled={savingJob}>
                      {jobForm.id ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                      {savingJob ? "Saving..." : jobForm.id ? "Update Job" : "Create Job"}
                    </Button>
                    {jobForm.id && <Button variant="secondary" onClick={() => setJobForm(initialJobForm)}>Cancel</Button>}
                  </div>
                </div>

                {/* Job list */}
                <div className="space-y-2">
                  <p className="px-1 text-xs font-semibold uppercase tracking-widest text-slate-500">Your Jobs ({jobs.length})</p>
                  {loadingJobs ? (
                    <><Skeleton className="h-20 w-full rounded-2xl" /><Skeleton className="h-20 w-full rounded-2xl" /></>
                  ) : jobs.length ? jobs.map(job => (
                    <motion.div key={job._id} whileHover={{ x: 2 }}
                      className={`group relative rounded-2xl border p-4 transition cursor-pointer ${selectedJobId === job._id ? "border-primary/50 bg-primary/10" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}
                      onClick={() => setSelectedJobId(job._id)}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selectedJobId === job._id ? "bg-primary/20" : "bg-white/5"}`}>
                            <BriefcaseBusiness className={`h-4 w-4 ${selectedJobId === job._id ? "text-primary" : "text-slate-400"}`} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white text-sm">{job.title}</p>
                            <p className="text-xs text-slate-500">{formatDate(job.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1 opacity-0 group-hover:opacity-100 transition">
                          <button type="button" onClick={e => { e.stopPropagation(); setJobForm({ id: job._id, title: job.title, description: job.description }); setActiveTab("jobs"); }}
                            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={e => { e.stopPropagation(); removeJob(job._id); }}
                            className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-400 hover:text-rose-300">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {selectedJobId === job._id && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-400">{job.description}</p>
                      )}
                    </motion.div>
                  )) : (
                    <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-500">
                      Create your first job to start ranking candidates.
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "upload" && (
              <div className="space-y-4">
                {/* Job selector */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Selected Job</p>
                  {selectedJob ? (
                    <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2">
                      <BriefcaseBusiness className="h-4 w-4 shrink-0 text-primary" />
                      <p className="truncate text-sm font-semibold text-white">{selectedJob.title}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">Select a job from the Jobs tab first.</p>
                  )}
                </div>

                {/* File upload */}
                <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/20">
                      <FileUp className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Upload Resumes</p>
                      <p className="text-xs text-slate-400">{files.length ? `${files.length} file${files.length > 1 ? "s" : ""} selected` : "PDF or TXT, up to 20 files"}</p>
                    </div>
                  </div>
                  <input type="file" accept=".pdf,.txt" multiple
                    className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-white/20"
                    onChange={e => setFiles(e.target.files || [])} />
                  {files.length > 0 && (
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {Array.from(files).map((f, i) => (
                        <div key={i} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                          <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                          <p className="truncate text-xs text-slate-300">{f.name}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mode selector */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Scoring Mode</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[["auto","Auto","Smart detect"],["fresher","Fresher","Projects first"],["experienced","Expert","Experience first"]].map(([val, label, hint]) => (
                      <button key={val} type="button" onClick={() => setMode(val)}
                        className={`rounded-xl border p-3 text-left transition ${mode === val ? "border-primary/50 bg-primary/10" : "border-white/10 bg-white/5 hover:border-white/20"}`}>
                        <p className={`text-xs font-bold capitalize ${mode === val ? "text-primary" : "text-white"}`}>{label}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">{hint}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <Button className="w-full" size="lg" onClick={runRanking} disabled={rankingLoading || !selectedJobId || !files.length}>
                  {rankingLoading ? (
                    <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Analyzing resumes...</span>
                  ) : "Analyze & Rank Candidates"}
                </Button>
                {rankingLoading && (
                  <p className="text-center text-xs text-slate-500">Image-based PDFs use OCR — this may take 30–60 seconds per resume.</p>
                )}
              </div>
            )}
          </div>

          {/* ── RIGHT PANEL — Candidate Rankings ── */}
          <div className="space-y-4">

            {/* Compare panel */}
            <AnimatePresence>
              {compareIds.length > 0 && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-white">Side-by-Side Compare ({compareIds.length}/2)</p>
                    <button type="button" onClick={() => setCompareIds([])} className="text-xs text-slate-400 hover:text-white">Clear</button>
                  </div>
                  {compareLoading ? (
                    <div className="grid gap-3 md:grid-cols-2"><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /></div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {compareDetails.map(c => (
                        <div key={c._id || c.id} className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-white">{blindReview ? `Candidate ${c.rank}` : c.name}</p>
                              <p className="text-xs text-slate-400">{blindReview ? "—" : c.email}</p>
                            </div>
                            <ScoreBadge score={c.score || c.normalizedScore} />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {[["Role Fit", c.sectionScores?.skills], ["Impact", c.sectionScores?.projects], ["Experience", c.sectionScores?.experience], ["Quality", c.sectionScores?.resumeQuality]].map(([l, v]) => (
                              <div key={l} className="rounded-lg border border-white/10 bg-slate-950/40 px-2 py-1.5">
                                <p className="text-[10px] uppercase tracking-widest text-slate-500">{l}</p>
                                <p className={`text-sm font-bold ${scoreColor(v ?? 0)}`}>{v ?? "—"}%</p>
                              </div>
                            ))}
                          </div>
                          <p className="text-xs text-slate-400 leading-5">{c.recruiterReasoning}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Search + filter bar */}
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input className="pl-9 h-10 text-sm" placeholder="Search name or email..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Input className="h-10 w-40 text-sm" placeholder="Filter by skill" value={skillFilter} onChange={e => setSkillFilter(e.target.value)} />
              <select value={sortOrder} onChange={e => setSortOrder(e.target.value)}
                className="h-10 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none">
                <option value="desc">Score: High → Low</option>
                <option value="asc">Score: Low → High</option>
              </select>
            </div>

            {/* Candidate list */}
            {!filteredRanking.length ? (
              <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
                <FileUp className="mx-auto h-10 w-10 text-slate-600" />
                <p className="mt-3 text-sm font-semibold text-slate-400">No candidates yet</p>
                <p className="mt-1 text-xs text-slate-600">Upload resumes and run analysis to see ranked results here.</p>
                <button type="button" onClick={() => setActiveTab("upload")} className="mt-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/20">
                  Go to Upload
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRanking.map((c, idx) => {
                  const cid = c.id || c._id;
                  const score = c.score || c.normalizedScore || 0;
                  const status = STATUS[c.reviewStatus || "new"];
                  const StatusIcon = status.Icon;
                  const isExpanded = expandedId === cid;
                  const isComparing = compareIds.includes(cid);

                  return (
                    <motion.div key={cid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
                      className={`rounded-2xl border transition ${isExpanded ? "border-primary/40 bg-primary/5" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}>

                      {/* ── Candidate Header Row ── */}
                      <div className="flex items-start gap-4 p-4">

                        {/* Rank + Score */}
                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-xs font-bold text-slate-400">
                            #{c.rank || idx + 1}
                          </div>
                          <ScoreBadge score={score} />
                        </div>

                        {/* Main info */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-base font-bold text-white">{blindReview ? `Candidate #${c.rank || idx + 1}` : c.name}</p>
                              <p className="text-xs text-slate-400">{blindReview ? "Identity hidden" : c.email}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold ${status.cls}`}>
                                <StatusIcon className="h-3 w-3" />{status.label}
                              </span>
                              {c.hiringRecommendation && (
                                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-300">{c.hiringRecommendation}</span>
                              )}
                              <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs capitalize text-slate-400">{c.roleFamily}</span>
                            </div>
                          </div>

                          {/* Score bar */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-500">
                              <span>Overall Score</span><span className={`font-bold ${scoreColor(score)}`}>{score}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <div className={`h-full rounded-full transition-all ${score >= 75 ? "bg-emerald-400" : score >= 50 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${score}%` }} />
                            </div>
                          </div>

                          {/* Stats row */}
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            <StatPill label="Readiness" value={c.readinessLevel} />
                            <StatPill label="Confidence" value={c.confidenceLevel} />
                            <StatPill label="Trust" value={c.trustLevel || c.authenticityAssessment?.trustLevel} />
                            <StatPill label="Profile" value={c.candidateType} />
                          </div>

                          {/* Section scores mini-bar */}
                          {c.sectionScores && (
                            <div className="grid grid-cols-4 gap-1.5">
                              {[["Role Fit", c.sectionScores.skills], ["Impact", c.sectionScores.projects], ["Experience", c.sectionScores.experience], ["Quality", c.sectionScores.resumeQuality]].map(([l, v]) => (
                                <div key={l} className="space-y-1">
                                  <div className="flex justify-between text-[9px] text-slate-500"><span>{l}</span><span className={scoreColor(v ?? 0)}>{v ?? 0}%</span></div>
                                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                                    <div className={`h-full rounded-full ${(v ?? 0) >= 75 ? "bg-emerald-400" : (v ?? 0) >= 50 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${v ?? 0}%` }} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Top strength */}
                          {c.topStrength && (
                            <p className="text-xs text-slate-400 leading-5 line-clamp-1">
                              <span className="text-slate-500">Top strength: </span>{c.topStrength}
                            </p>
                          )}

                          {/* Skills */}
                          {(c.skills || c.matchedSkills || []).length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {(c.skills || c.matchedSkills || []).slice(0, 6).map(s => (
                                <span key={s} className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">{s}</span>
                              ))}
                              {(c.skills || c.matchedSkills || []).length > 6 && (
                                <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">+{(c.skills || c.matchedSkills).length - 6} more</span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button type="button" onClick={() => updateStatus(cid, "shortlisted")}
                            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20">
                            <UserCheck className="h-3.5 w-3.5" /> Shortlist
                          </button>
                          <button type="button" onClick={() => updateStatus(cid, "hold")}
                            className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20">
                            <Star className="h-3.5 w-3.5" /> Hold
                          </button>
                          <button type="button" onClick={() => updateStatus(cid, "rejected")}
                            className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                          <button type="button" onClick={() => toggleCompare(cid)}
                            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${isComparing ? "border-primary/40 bg-primary/10 text-primary" : "border-white/10 bg-white/5 text-slate-400 hover:text-white"}`}>
                            {isComparing ? "✓ Compare" : "Compare"}
                          </button>
                          <Link to={`/recruiter/candidates/${cid}`}
                            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10">
                            Full Report
                          </Link>
                        </div>
                      </div>

                      {/* ── Expand toggle ── */}
                      <button type="button" onClick={() => toggleExpand(cid)}
                        className="flex w-full items-center justify-between border-t border-white/5 px-4 py-2.5 text-left transition hover:bg-white/5">
                        <span className="text-xs font-semibold text-slate-400">
                          {isExpanded ? "Hide details" : "Show skills, projects & AI reasoning"}
                        </span>
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
                      </button>

                      {/* ── Expanded detail ── */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden border-t border-white/5">
                            {expandedLoading ? (
                              <div className="grid gap-3 p-4 md:grid-cols-3">
                                <Skeleton className="h-36 rounded-xl" /><Skeleton className="h-36 rounded-xl" /><Skeleton className="h-36 rounded-xl" />
                              </div>
                            ) : expandedDetail ? (
                              <div className="grid gap-3 p-4 md:grid-cols-3">
                                {/* Skills */}
                                <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 space-y-3">
                                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Matched Skills</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(expandedDetail.matchedSkills || []).slice(0, 10).map(s => (
                                      <span key={s} className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">{s}</span>
                                    ))}
                                  </div>
                                  {(expandedDetail.missingSkills || []).length > 0 && (
                                    <>
                                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Missing Skills</p>
                                      <div className="flex flex-wrap gap-1.5">
                                        {(expandedDetail.missingSkills || []).slice(0, 5).map(s => (
                                          <span key={s} className="rounded-md border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300">{s}</span>
                                        ))}
                                      </div>
                                    </>
                                  )}
                                </div>
                                {/* Projects */}
                                <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 space-y-2">
                                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Project Signal</p>
                                  <p className="text-xs text-slate-300 leading-5">{expandedDetail.projectEvaluation?.summary || "No project summary available."}</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {[["T1", expandedDetail.projectEvaluation?.tier1], ["T2", expandedDetail.projectEvaluation?.tier2], ["T3", expandedDetail.projectEvaluation?.tier3]].map(([l, v]) => (
                                      <span key={l} className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">{l}: {v ?? 0}</span>
                                    ))}
                                  </div>
                                  {(expandedDetail.projectEvaluation?.projects || []).slice(0, 2).map(p => (
                                    <div key={p.name} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                                        <span className="shrink-0 rounded border border-white/10 px-1.5 py-0.5 text-[9px] text-slate-400">{p.tier}</span>
                                      </div>
                                      <p className="mt-1 text-[10px] text-slate-400 line-clamp-2">{p.summary}</p>
                                    </div>
                                  ))}
                                </div>
                                {/* AI Reasoning */}
                                <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 space-y-2">
                                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">AI Reasoning</p>
                                  <p className="text-xs text-slate-300 leading-5">{expandedDetail.recruiterReasoning}</p>
                                  {(expandedDetail.strengths || []).slice(0, 2).map(s => (
                                    <div key={s} className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
                                      <span className="mt-0.5 text-emerald-400">✓</span>
                                      <p className="text-[10px] text-slate-300">{s}</p>
                                    </div>
                                  ))}
                                  {(expandedDetail.weaknesses || []).slice(0, 1).map(w => (
                                    <div key={w} className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2">
                                      <span className="mt-0.5 text-rose-400">✗</span>
                                      <p className="text-[10px] text-slate-300">{w}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <p className="p-4 text-xs text-slate-500">Could not load candidate details.</p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
