import { useState, useEffect } from "react";
import {
  Card, Row, Col, Statistic, Typography, Table, Tag, Space, Progress, Tooltip, Spin,
} from "antd";
import {
  BarChartOutlined, FileOutlined, SendOutlined, EyeOutlined,
  DownloadOutlined, ClockCircleOutlined, RiseOutlined, InfoCircleOutlined,
} from "@ant-design/icons";
import * as api from "../../lib/api";
import { formatFileSize, formatDuration, formatINR } from "../../lib/helpers";
import type { Content, ShareEvent, ContentRequest, Deal, EngagementEvent } from "../../types";
import type { ColumnsType } from "antd/es/table";

const { Title, Text } = Typography;

interface ContentMetric {
  id: string;
  name: string;
  format: string;
  shares: number;
  views: number;
  avgTime: number;
  downloads: number;
}

function computeContentMetrics(contentList: Content[], shareEventsList: ShareEvent[]): ContentMetric[] {
  return contentList.map((c) => {
    const shares = shareEventsList.filter((s) => s.contentId === c.id);
    const views = shares.reduce((sum, s) => sum + s.totalViews, 0);
    const avgTime =
      shares.length > 0
        ? Math.round(shares.reduce((sum, s) => sum + s.avgTimeSpent, 0) / shares.length)
        : 0;
    const downloads = shares.filter((s) => s.downloaded).length;

    return {
      id: c.id,
      name: c.name,
      format: c.format,
      shares: shares.length,
      views,
      avgTime,
      downloads,
    };
  });
}

export default function AnalyticsPage() {
  const [contentList, setContentList] = useState<Content[]>([]);
  const [shareEventsList, setShareEventsList] = useState<ShareEvent[]>([]);
  const [requestsList, setRequestsList] = useState<ContentRequest[]>([]);
  const [dealsList, setDealsList] = useState<Deal[]>([]);
  const [engagementList, setEngagementList] = useState<EngagementEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.fetchContent(),
      api.fetchShareEvents(),
      api.fetchContentRequests(),
      api.fetchDeals("", "ADMIN"), // fetch all deals
      api.fetchEngagementEvents(),
    ]).then(([c, s, r, d, e]) => {
      setContentList(c);
      setShareEventsList(s);
      setRequestsList(r);
      setDealsList(d);
      setEngagementList(e);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: "var(--cds-text-secondary)" }}>Loading analytics...</div>
      </div>
    );
  }

  const metrics = computeContentMetrics(contentList, shareEventsList);
  const totalShares = shareEventsList.length;
  const totalViews = shareEventsList.reduce((s, e) => s + e.totalViews, 0);
  const totalDownloads = shareEventsList.filter((s) => s.downloaded).length;
  const avgEngagement = engagementList.filter((e) => e.type === "ENGAGED").length;

  const totalPipeline = dealsList.reduce((s, d) => s + (d.value || 0), 0);
  const requestFulfilment = requestsList.filter(
    (r) => r.status === "DELIVERED" || r.status === "CLOSED"
  ).length;
  const requestTotal = requestsList.length;
  const fulfilmentPct = requestTotal > 0 ? Math.round((requestFulfilment / requestTotal) * 100) : 0;

  const contentColumns: ColumnsType<ContentMetric> = [
    { title: "Content", dataIndex: "name", key: "name",
      render: (name, record) => (
        <Space>
          <Tag style={{ minWidth: 40, textAlign: "center" }}>{record.format}</Tag>
          <Text style={{ fontWeight: 600 }}>{name}</Text>
        </Space>
      ),
    },
    { title: "Shares", dataIndex: "shares", key: "shares", sorter: (a, b) => a.shares - b.shares },
    { title: "Views", dataIndex: "views", key: "views", sorter: (a, b) => a.views - b.views },
    {
      title: "Avg Time",
      dataIndex: "avgTime",
      key: "avgTime",
      render: (v) => (v > 0 ? formatDuration(v) : "—"),
      sorter: (a, b) => a.avgTime - b.avgTime,
    },
    {
      title: "Downloads",
      dataIndex: "downloads",
      key: "downloads",
      sorter: (a, b) => a.downloads - b.downloads,
    },
  ];

  const stageDistribution = [
    { stage: "Prospecting", count: dealsList.filter((d) => d.stage === "PROSPECTING").length },
    { stage: "Qualification", count: dealsList.filter((d) => d.stage === "QUALIFICATION").length },
    { stage: "Discovery", count: dealsList.filter((d) => d.stage === "DISCOVERY").length },
    { stage: "Proposal", count: dealsList.filter((d) => d.stage === "PROPOSAL").length },
    { stage: "Negotiation", count: dealsList.filter((d) => d.stage === "NEGOTIATION").length },
  ];

  const typeUsage = [
    { type: "Case Study", count: contentList.filter((c) => c.contentType === "CASE_STUDY").length },
    { type: "Presentation", count: contentList.filter((c) => c.contentType === "PRESENTATION").length },
    { type: "Video", count: contentList.filter((c) => c.contentType === "VIDEO").length },
    { type: "Pricing", count: contentList.filter((c) => c.contentType === "PRICING").length },
  ];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <BarChartOutlined />
        <Title level={4} style={{ margin: 0 }}>Analytics</Title>
      </div>

      {/* KPI cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic
              title={
                <Tooltip title="Total number of content items in the library">
                  <Space size={4}>Content <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={contentList.length}
              prefix={<FileOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic
              title={
                <Tooltip title="Total times content has been shared with prospects">
                  <Space size={4}>Shares <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={totalShares}
              prefix={<SendOutlined />}
              valueStyle={{ color: "var(--cds-blue-60)" }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic
              title={
                <Tooltip title="Total number of times shared content was viewed">
                  <Space size={4}>Views <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={totalViews}
              prefix={<EyeOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic
              title={
                <Tooltip title="Number of times content was downloaded by recipients">
                  <Space size={4}>Downloads <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={totalDownloads}
              prefix={<DownloadOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: "3px solid var(--cds-support-success)" }}>
            <Statistic
              title={
                <Tooltip title="Views where recipients spent significant time (deep engagement)">
                  <Space size={4}>Engaged <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={avgEngagement}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: "var(--cds-support-success)" }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ borderTop: "3px solid var(--cds-gray-70)" }}>
            <Statistic
              title={
                <Tooltip title="Total value of all deals in the pipeline">
                  <Space size={4}>Pipeline <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={formatINR(totalPipeline)}
              prefix={<RiseOutlined />}
              valueStyle={{ color: "var(--cds-gray-70)" }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={16}>
          <Card title="Content Performance">
            <Table
              columns={contentColumns}
              dataSource={[...metrics].sort((a, b) => b.views - a.views)}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        <Col span={8}>
          <Card title="Request Fulfilment" style={{ marginBottom: 16 }}>
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <Progress
                type="circle"
                percent={fulfilmentPct}
                format={(pct) => `${pct}%`}
                strokeColor="var(--cds-blue-60)"
              />
            </div>
            <Text style={{ display: "block", textAlign: "center", color: "var(--cds-text-secondary)" }}>
              {requestFulfilment} of {requestTotal} requests delivered
            </Text>
          </Card>

          <Card title="Deal Stage Distribution" style={{ marginBottom: 16 }}>
            {stageDistribution.map(({ stage, count }) => (
              <div
                key={stage}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 0",
                  borderBottom: "1px solid var(--cds-border-subtle)",
                }}
              >
                <Text>{stage}</Text>
                <Tag color="blue">{count}</Tag>
              </div>
            ))}
          </Card>

          <Card title="Content by Type">
            {typeUsage.map(({ type, count }) => (
              <div
                key={type}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 0",
                  borderBottom: "1px solid var(--cds-border-subtle)",
                }}
              >
                <Text>{type}</Text>
                <Tag>{count}</Tag>
              </div>
            ))}
          </Card>
        </Col>
      </Row>

      {/* Storage info */}
      <Card title="Storage">
        <Row gutter={16}>
          <Col span={6}>
            <Statistic
              title="Total Storage Used"
              value={formatFileSize(contentList.reduce((s, c) => s + c.fileSize, 0))}
            />
          </Col>
          <Col span={6}>
            <Statistic title="Largest File" value={formatFileSize(contentList.length > 0 ? Math.max(...contentList.map((c) => c.fileSize)) : 0)} />
          </Col>
          <Col span={6}>
            <Statistic title="Avg File Size" value={formatFileSize(contentList.length > 0 ? Math.round(contentList.reduce((s, c) => s + c.fileSize, 0) / contentList.length) : 0)} />
          </Col>
          <Col span={6}>
            <Statistic title="File Formats" value={new Set(contentList.map((c) => c.format)).size} />
          </Col>
        </Row>
      </Card>
    </div>
  );
}
