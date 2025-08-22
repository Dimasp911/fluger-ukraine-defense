import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth.tsx";
import LoginPage from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import SecurityPanel from "@/pages/security-panel.tsx";
import QuickLoginPage from "@/pages/quick-login";
import ApiTestPage from "@/pages/api-test";
import RegionsPage from "@/pages/regions";
import AIAnalysisPage from "@/pages/ai-analysis";
import TelegramChannelsPage from "@/pages/telegram-channels";
import AnalyticsPage from "@/pages/analytics";
import ThreatTrackingPage from "@/pages/threat-tracking";
import RealTimeMapPage from "@/pages/real-time-map";
import NotFound from "@/pages/not-found";
import DataSources from "@/pages/data-sources";
import { ProtectedRoute } from "@/lib/auth.tsx";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/quick-login" component={QuickLoginPage} /> {/* SECURED: Now redirects to login */}
      <Route path="/">
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/api-test">
        <ProtectedRoute>
          <ApiTestPage />
        </ProtectedRoute>
      </Route>
      <Route path="/regions">
        <ProtectedRoute>
          <RegionsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/ai-analysis">
        <ProtectedRoute>
          <AIAnalysisPage />
        </ProtectedRoute>
      </Route>
      <Route path="/telegram-channels">
        <ProtectedRoute>
          <TelegramChannelsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/analytics">
        <ProtectedRoute>
          <AnalyticsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/threat-tracking">
        <ProtectedRoute>
          <ThreatTrackingPage />
        </ProtectedRoute>
      </Route>
      <Route path="/real-time-map">
        <ProtectedRoute>
          <RealTimeMapPage />
        </ProtectedRoute>
      </Route>
      <Route path="/data-sources">
        <ProtectedRoute>
          <DataSources />
        </ProtectedRoute>
      </Route>
      <Route path="/security">
        <ProtectedRoute requiredRole="admin">
          <SecurityPanel />
        </ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
