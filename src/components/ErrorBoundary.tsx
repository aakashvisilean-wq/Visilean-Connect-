import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { Button, Typography, Result } from "antd";
import { WarningOutlined } from "@ant-design/icons";

const { Paragraph } = Typography;

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleGoHome = () => {
    window.location.href = "/deals";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "var(--cds-background)",
          }}
        >
          <Result
            icon={<WarningOutlined style={{ color: "var(--cds-support-error)" }} />}
            title="Something went wrong"
            subTitle="An unexpected error occurred. You can try again or return to the home page."
            extra={[
              <Button key="retry" type="primary" onClick={this.handleReset}>
                Try Again
              </Button>,
              <Button key="home" onClick={this.handleGoHome}>
                Go to Deals
              </Button>,
            ]}
          >
            {this.state.error && (
              <Paragraph
                style={{
                  fontSize: 12,
                  color: "var(--cds-text-secondary)",
                  maxWidth: 480,
                  margin: "0 auto",
                  wordBreak: "break-word",
                }}
              >
                {this.state.error.message}
              </Paragraph>
            )}
          </Result>
        </div>
      );
    }

    return this.props.children;
  }
}
