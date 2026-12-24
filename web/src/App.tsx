import { Suspense, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AppProvider, useApp } from "./context/AppContext";
import { LandingPage } from "./pages/LandingPage";
import { WebAppPage } from "./pages/WebAppPage";
import { AuthPage } from "./pages/AuthPage";
import { LegalPage } from "./pages/LegalPage";

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, authReady } = useApp();
  const location = useLocation();
  if (!authReady) return <div className="app-loading">Checking your session...</div>;
  if (!session) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?next=${next}`} replace />;
  }
  return <>{children}</>;
}

function ToastHost() {
  const { toast } = useApp();
  if (!toast) return null;
  return <div className="toast" role="status">{toast}</div>;
}

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="app-loading">Loading Vervin...</div>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/app"
                element={
                  <RequireAuth>
                    <WebAppPage />
                  </RequireAuth>
                }
              />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/privacy" element={<LegalPage kind="privacy" />} />
              <Route path="/terms" element={<LegalPage kind="terms" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <ToastHost />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
