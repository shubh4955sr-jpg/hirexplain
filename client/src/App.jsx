import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const LandingPage = lazy(() => import("@/pages/LandingPage"));
const AuthPage = lazy(() => import("@/auth/AuthPage"));
const CandidateDashboard = lazy(() => import("@/dashboard/CandidateDashboard"));
const RecruiterDashboard = lazy(() => import("@/dashboard/RecruiterDashboard"));
const CandidateDetailPage = lazy(() => import("@/pages/CandidateDetailPage"));

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <div className="grid min-h-screen place-items-center bg-background">
            <div className="space-y-3">
              <Skeleton className="h-12 w-72" />
              <Skeleton className="h-80 w-[640px]" />
            </div>
          </div>
        }
      >
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/candidate"
          element={
            <ProtectedRoute role="candidate">
              <CandidateDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recruiter"
          element={
            <ProtectedRoute role="recruiter">
              <RecruiterDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recruiter/candidates/:id"
          element={
            <ProtectedRoute role="recruiter">
              <CandidateDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
