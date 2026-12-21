import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AppProvider, useApp } from "./context/AppContext";
import { LandingPage } from "./pages/LandingPage";
import { WebAppPage } from "./pages/WebAppPage";
import { AuthPage } from "./pages/AuthPage";
import { LegalPage } from "./pages/LegalPage";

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
          <Suspense fallback={<div style={{ padding: 32 }}>Loading Vervin...</div>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/app" element={<WebAppPage />} />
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
