import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";

export default function AuthPage() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "candidate" });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login({ email: form.email, password: form.password });
      }
    } catch (error) {
      const message = error.response?.data?.message || "Authentication failed";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-hero-grid px-4 py-6">
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={() => navigate("/")} className="mb-6">
          <Logo />
        </button>
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel rounded-[36px] p-8">
            <Badge className="border-primary/20 bg-primary/10 text-primary">Role-based onboarding</Badge>
            <h1 className="mt-6 text-4xl font-bold">Select your workflow and sign in.</h1>
            <div className="mt-8 grid gap-4">
              {[
                ["candidate", "Candidate", "Resume analysis, skill gaps, roadmap, ATS insights"],
                ["recruiter", "Recruiter", "Job management, bulk ranking, filters, and explainable scorecards"],
              ].map(([role, label, description]) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, role }))}
                  className={`rounded-3xl border p-5 text-left transition ${
                    form.role === role ? "border-primary/40 bg-primary/10 shadow-glow" : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xl font-semibold">{label}</p>
                    <Badge>{form.role === role ? "Selected" : "Choose"}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-slate-400">{description}</p>
                </button>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="rounded-[36px] p-3">
              <CardHeader>
                <CardTitle className="text-3xl">{isSignup ? "Create your account" : "Welcome back"}</CardTitle>
                <CardDescription>Secure multi-user auth with role-based workspaces.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/5 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignup(false);
                      setErrorMessage("");
                    }}
                    className={`rounded-2xl px-4 py-3 text-sm font-medium transition ${
                      !isSignup ? "bg-white text-slate-950" : "text-slate-300"
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignup(true);
                      setErrorMessage("");
                    }}
                    className={`rounded-2xl px-4 py-3 text-sm font-medium transition ${
                      isSignup ? "bg-gradient-to-r from-primary via-cyan-300 to-accent text-slate-950" : "text-slate-300"
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
                <form className="space-y-4" onSubmit={onSubmit}>
                  {isSignup && (
                    <Input placeholder="Full name" value={form.name} onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))} required />
                  )}
                  <Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm((current) => ({ ...current, email: e.target.value }))} required />
                  <Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))} required />
                  {errorMessage && (
                    <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                      {errorMessage}
                    </div>
                  )}
                  <Button className="w-full" size="lg" disabled={submitting}>
                    {submitting ? "Please wait..." : isSignup ? "Create account" : "Login"}
                  </Button>
                </form>
                <button type="button" onClick={() => {
                  setIsSignup((value) => !value);
                  setErrorMessage("");
                }} className="mt-4 text-sm text-slate-300 transition hover:text-white">
                  {isSignup ? "Already have an account? Login" : "Need an account? Sign up"}
                </button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
