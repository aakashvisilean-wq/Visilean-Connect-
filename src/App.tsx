import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ConfigProvider, Spin } from "antd";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider, useAuth } from "./lib/auth-context";
import AppLayout from "./components/layout/AppLayout";
import LoginPage from "./pages/login/LoginPage";
import ContentLibraryPage from "./pages/content/ContentLibraryPage";
import DealsPage from "./pages/deals/DealsPage";
import TeamPage from "./pages/team/TeamPage";
import AnalyticsPage from "./pages/analytics/AnalyticsPage";
import RequestsQueuePage from "./pages/requests/RequestsQueuePage";
import SettingsPage from "./pages/settings/SettingsPage";

const theme = {
  token: {
    // Chakra UI Blue 600
    colorPrimary: "#2B6CB0",
    colorPrimaryBg: "#EBF8FF",
    colorPrimaryText: "#2A4365",

    // Chakra UI Typography — Inter
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    fontSize: 14,

    // Chakra UI Shape — rounded corners
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,

    // Chakra UI Surface
    colorBgContainer: "#ffffff",
    colorBgElevated: "#ffffff",
    colorBgLayout: "#F7FAFC",
    colorBorder: "#E2E8F0",
    colorBorderSecondary: "#EDF2F7",

    // Chakra UI Text (Gray 800 / 600 / 500)
    colorText: "#1A202C",
    colorTextSecondary: "#4A5568",
    colorTextTertiary: "#718096",

    // Chakra UI Spacing
    padding: 16,
    paddingLG: 24,
    paddingSM: 12,

    // Chakra UI Semantic
    colorError: "#E53E3E",
    colorSuccess: "#38A169",
    colorWarning: "#DD6B20",
    colorInfo: "#3182CE",
  },
};

/** Route guard — redirects to /login if not authenticated */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F7FAFC" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

/** Redirect authenticated users away from login page */
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading, currentUser } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#1A202C" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (isAuthenticated && currentUser) {
    const landingPages: Record<string, string> = {
      SALES_EXEC: "/deals",
      SALES_MANAGER: "/deals",
      MARKETING_LEAD: "/requests",
      ADMIN: "/settings",
    };
    return <Navigate to={landingPages[currentUser.role] || "/deals"} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConfigProvider theme={theme}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/deals" element={<DealsPage />} />
                <Route path="/content" element={<ContentLibraryPage />} />
                <Route path="/requests" element={<RequestsQueuePage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/deals" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ConfigProvider>
    </ErrorBoundary>
  );
}
