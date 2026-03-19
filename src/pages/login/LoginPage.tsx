import { useState } from "react";
import { Card, Form, Input, Button, Typography, Alert, Divider } from "antd";
import { UserOutlined, LockOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { fetchUserById } from "../../lib/api";
import { VisiLeanMark } from "../../components/VisiLeanLogo";

const { Title, Text } = Typography;

// Role-based default landing page
const roleLandingPage: Record<string, string> = {
  SALES_EXEC: "/deals",
  SALES_MANAGER: "/deals",
  MARKETING_LEAD: "/requests",
  ADMIN: "/settings",
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (values: { email: string; password: string }) => {
    setError(null);
    setLoading(true);
    try {
      const success = await login(values.email, values.password);
      if (success) {
        // Determine role-based landing page
        const savedId = localStorage.getItem("visilean_user");
        if (savedId) {
          const user = await fetchUserById(savedId);
          navigate(user ? roleLandingPage[user.role] || "/deals" : "/deals");
        } else {
          navigate("/deals");
        }
      } else {
        setError("Invalid email or password");
        setLoading(false);
      }
    } catch {
      setError("Login failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#1A202C",
      }}
    >
      <div style={{ width: 400 }}>
        {/* Brand header with logo */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ marginBottom: 12 }}>
            <VisiLeanMark size={48} />
          </div>
          <Text strong style={{ fontSize: 14, color: "var(--cds-blue-40)", letterSpacing: 0.32 }}>
            VisiLean Connect
          </Text>
          <Title level={2} style={{ color: "#fff", margin: "8px 0 0 0", fontWeight: 600 }}>
            Sign in
          </Title>
          <Text style={{ color: "var(--cds-gray-40)", fontSize: 14 }}>
            Sales Content Intelligence Platform
          </Text>
        </div>

        <Card
          style={{
            border: "none",
            background: "var(--cds-layer-02)",
            boxShadow: "var(--cds-shadow-lg)",
          }}
          styles={{ body: { padding: 32 } }}
        >
          <Form layout="vertical" onFinish={handleLogin} autoComplete="off">
            {error && (
              <Alert
                type="error"
                message={error}
                showIcon
                closable
                onClose={() => setError(null)}
                style={{ marginBottom: 16 }}
              />
            )}

            <Form.Item
              name="email"
              label={<Text style={{ fontSize: 12, color: "var(--cds-text-secondary)", fontWeight: 500 }}>Email</Text>}
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Please enter a valid email" },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: "var(--cds-icon-secondary)" }} />}
                placeholder="Enter your email"
                size="large"
                autoFocus
              />
            </Form.Item>

            <Form.Item
              name="password"
              label={<Text style={{ fontSize: 12, color: "var(--cds-text-secondary)", fontWeight: 500 }}>Password</Text>}
              rules={[
                { required: true, message: "Please enter your password" },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: "var(--cds-icon-secondary)" }} />}
                placeholder="Enter password"
                size="large"
              />
            </Form.Item>

            <Divider style={{ margin: "16px 0" }} />

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={loading}
                icon={<ArrowRightOutlined />}
                iconPosition="end"
              >
                Sign in
              </Button>
            </Form.Item>
          </Form>
        </Card>

        {/* Default credentials hint for demo */}
        <Card
          size="small"
          style={{
            marginTop: 12,
            background: "rgba(43, 108, 176, 0.1)",
            border: "1px solid rgba(43, 108, 176, 0.3)",
          }}
        >
          <Text style={{ color: "var(--cds-gray-30)", fontSize: 12 }}>
            <strong>Demo Credentials:</strong>
          </Text>
          <div style={{ marginTop: 4, fontSize: 11, color: "var(--cds-gray-40)", lineHeight: 1.8 }}>
            <div>Admin: <code style={{ color: "var(--cds-blue-40)" }}>admin@visilean.com</code> / <code style={{ color: "var(--cds-blue-40)" }}>admin123</code></div>
            <div>Manager: <code style={{ color: "var(--cds-blue-40)" }}>manager@visilean.com</code> / <code style={{ color: "var(--cds-blue-40)" }}>manager123</code></div>
            <div>Sales: <code style={{ color: "var(--cds-blue-40)" }}>rep1@visilean.com</code> / <code style={{ color: "var(--cds-blue-40)" }}>sales123</code></div>
            <div>Marketing: <code style={{ color: "var(--cds-blue-40)" }}>marketing@visilean.com</code> / <code style={{ color: "var(--cds-blue-40)" }}>marketing123</code></div>
          </div>
        </Card>

        <div style={{ marginTop: 16, textAlign: "center" }}>
          <Text style={{ color: "var(--cds-gray-50)", fontSize: 12 }}>
            Need help? Contact your administrator
          </Text>
        </div>
      </div>
    </div>
  );
}
