import { useState } from "react";
import { BriefcaseBusiness, ChevronLeft, Home, LayoutDashboard, LogOut, Menu, PanelLeftOpen, SearchCheck, UserCircle2, X } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Logo } from "./Logo";
import { Button } from "./ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function AppShell({ children, role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems =
    role === "candidate"
      ? [
          { to: "/", icon: Home, label: "Home" },
          { to: "/candidate", icon: SearchCheck, label: "Resume Intelligence" },
        ]
      : [
          { to: "/", icon: Home, label: "Home" },
          { to: "/recruiter", icon: BriefcaseBusiness, label: "Hiring Command" },
          { to: "/recruiter", icon: LayoutDashboard, label: "Job Ranking" },
        ];

  return (
    <div className="min-h-screen bg-hero-grid text-white">
      <div className="mx-auto flex min-h-screen max-w-[1780px] p-4 lg:p-6">
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}>
            <aside
              className="glass-panel absolute left-3 top-3 flex h-[calc(100vh-1.5rem)] w-[min(320px,calc(100vw-1.5rem))] flex-col rounded-[32px] p-5 shadow-[0_24px_80px_rgba(2,8,23,0.55)] lg:left-6 lg:top-6 lg:h-[calc(100vh-3rem)]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <Logo />
                <Button variant="secondary" size="icon" onClick={() => setSidebarOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-10 space-y-3">
                {navItems.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={label}
                    to={to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-slate-300 transition hover:bg-white/8 hover:text-white",
                        isActive && "bg-white/10 text-white shadow-glow"
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
              <div className="mt-auto rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                Navigation stays hidden until you need it so the full workspace can focus on the report.
              </div>
            </aside>
          </div>
        )}
        <main className="w-full">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel relative min-h-[calc(100vh-2rem)] overflow-hidden rounded-[36px] p-5 lg:p-7"
          >
            <div className="canva-orb -left-10 top-20 h-44 w-44 bg-primary/10" />
            <div className="canva-orb right-12 top-12 h-36 w-36 bg-accent/10" />
            <div className="canva-orb bottom-12 left-1/3 h-28 w-28 bg-amber-200/10" />
            <div className="relative mb-7 overflow-hidden rounded-[30px] border border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(110,231,216,0.13),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-5 md:p-6">
              <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
              <div className="absolute bottom-0 right-1/4 h-20 w-20 rounded-full bg-accent/10 blur-2xl" />
              <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="mb-3 flex flex-wrap gap-2">
                    <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-primary/90">
                      {role === "candidate" ? "Candidate Workspace" : "Recruiter Workspace"}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-slate-300">
                      Secure multi-user data
                    </span>
                  </div>
                  <p className="section-label text-primary/90">
                    {role === "candidate" ? "Explainable Resume AI" : "Explainable Hiring AI"}
                  </p>
                  <h1 className="editorial-title mt-2 text-3xl font-bold md:text-[2.2rem]">
                    {role === "candidate"
                      ? "Transparent resume intelligence"
                      : "Fair and explainable candidate ranking"}
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                    Everything here is tied to your account, stored per user, and designed to make scoring easier to trust and review.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <div className="stat-pill rounded-full px-4 py-2 text-sm text-slate-200">Secure user isolation</div>
                    <div className="stat-pill rounded-full px-4 py-2 text-sm text-slate-200">Explainable scoring</div>
                    <div className="stat-pill rounded-full px-4 py-2 text-sm text-slate-200">Evidence-aware decisions</div>
                  </div>
                </div>
                <div className="grid gap-3 md:min-w-[320px]">
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Button variant="secondary" onClick={() => setSidebarOpen(true)}>
                      <PanelLeftOpen className="mr-2 h-4 w-4" />
                      Sidebar
                    </Button>
                    <Button variant="secondary" onClick={() => navigate(-1)}>
                      <ChevronLeft className="mr-2 h-4 w-4" />
                      Previous Page
                    </Button>
                    <Button variant="secondary" onClick={() => navigate("/")}>
                      <Home className="mr-2 h-4 w-4" />
                      Home
                    </Button>
                    <div className="relative">
                      <Button variant="secondary" onClick={() => setMenuOpen((value) => !value)}>
                        <Menu className="mr-2 h-4 w-4" />
                        Menu
                      </Button>
                      {menuOpen && (
                        <div className="absolute right-0 top-14 z-20 w-80 rounded-3xl border border-white/10 bg-slate-950/95 p-4 shadow-[0_24px_80px_rgba(2,8,23,0.55)] backdrop-blur-xl">
                          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10">
                              <UserCircle2 className="h-6 w-6 text-primary" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-white">{user?.name}</p>
                              <p className="truncate text-sm text-slate-400">{user?.email}</p>
                            </div>
                          </div>
                          <div className="space-y-2">
                            {navItems.map(({ to, icon: Icon, label }) => (
                              <NavLink
                                key={`menu-${label}`}
                                to={to}
                                onClick={() => setMenuOpen(false)}
                                className={({ isActive }) =>
                                  cn(
                                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-slate-300 transition hover:bg-white/8 hover:text-white",
                                    isActive && "bg-white/10 text-white"
                                  )
                                }
                              >
                                <Icon className="h-4 w-4" />
                                <span>{label}</span>
                              </NavLink>
                            ))}
                          </div>
                          <Button variant="secondary" className="mt-4 w-full" onClick={logout}>
                            <LogOut className="mr-2 h-4 w-4" />
                            Logout
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="rounded-[24px] border border-white/10 bg-slate-950/45 px-4 py-4 text-sm text-slate-300 shadow-[0_18px_50px_rgba(2,8,23,0.35)]">
                    <p className="section-label">Workspace state</p>
                    <p className="mt-2 font-medium text-white">Live, persistent, and isolated to your login</p>
                  </div>
                </div>
              </div>
            </div>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
