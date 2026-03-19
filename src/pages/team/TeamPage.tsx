import { useState, useEffect, useMemo, useRef } from "react";
import {
  Card, Row, Col, Table, Tag, Typography, Avatar, Space, Statistic,
  Progress, Badge, Alert, Tooltip, Empty, Spin, Tabs, Button, Modal,
  Form, Input, Select, message, Drawer, Popconfirm, Divider,
} from "antd";
import {
  TeamOutlined, SendOutlined, EyeOutlined, TrophyOutlined,
  WarningOutlined, RiseOutlined, InfoCircleOutlined, UserOutlined,
  FundOutlined, EditOutlined, DeleteOutlined, PlusOutlined,
  DownloadOutlined, LinkOutlined, ClockCircleOutlined,
  DesktopOutlined, MobileOutlined, EnvironmentOutlined,
  StarOutlined, CheckCircleOutlined, BulbOutlined, AimOutlined,
  FileTextOutlined, SyncOutlined,
  CalendarOutlined, MessageOutlined, PlayCircleOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import * as api from "../../lib/api";
import { useAuthUser } from "../../lib/auth-context";
import {
  formatINR, getInitials, engagementStatus, formatDuration,
  stageLabel, stageColor, tierColor, downloadCSV, requestStatusColor,
} from "../../lib/helpers";
import type {
  User, Deal, ShareEvent, ContentRequest, RequestStatus, EngagementEvent,
  Content, RequestMessage, CoachingNote, CoachingCategory,
} from "../../types";
import type { ColumnsType } from "antd/es/table";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

// ── Data types ──

interface TeamData {
  users: User[];
  deals: Deal[];
  shareEvents: ShareEvent[];
  contentRequests: ContentRequest[];
  engagementEvents: EngagementEvent[];
  content: Content[];
}

interface RepStats {
  id: string;
  name: string;
  role: string;
  activeDeals: number;
  totalPipeline: number;
  sharesThisMonth: number;
  engagementRate: number;
  pendingRequests: number;
}

function computeRepStats(data: TeamData): RepStats[] {
  return data.users
    .filter((u) => u.role === "SALES_EXEC")
    .map((u) => {
      const repDeals = data.deals.filter((d) => d.ownerId === u.id);
      const repShares = data.shareEvents.filter((s) => s.repId === u.id);
      const engagedShares = repShares.filter((s) => s.avgTimeSpent > 30);
      const repRequests = data.contentRequests.filter(
        (r) => r.requesterId === u.id && !["DELIVERED", "CLOSED"].includes(r.status)
      );

      return {
        id: u.id,
        name: u.name,
        role: u.role,
        activeDeals: repDeals.filter(
          (d) => !["CLOSED_WON", "CLOSED_LOST"].includes(d.stage)
        ).length,
        totalPipeline: repDeals.reduce((sum, d) => sum + (d.value || 0), 0),
        sharesThisMonth: repShares.length,
        engagementRate:
          repShares.length > 0
            ? Math.round((engagedShares.length / repShares.length) * 100)
            : 0,
        pendingRequests: repRequests.length,
      };
    });
}

// ── Category config ──

const categoryConfig: Record<CoachingCategory, { label: string; color: string; icon: React.ReactNode }> = {
  FEEDBACK: { label: "Feedback", color: "blue", icon: <EditOutlined /> },
  GOAL: { label: "Goal", color: "green", icon: <AimOutlined /> },
  OBSERVATION: { label: "Observation", color: "orange", icon: <BulbOutlined /> },
  ACTION_ITEM: { label: "Action Item", color: "red", icon: <CheckCircleOutlined /> },
  PRAISE: { label: "Praise", color: "purple", icon: <StarOutlined /> },
};

// ─── My Performance (SALES_EXEC view) ───

function MyPerformance({ data }: { data: TeamData }) {
  const { currentUser } = useAuthUser();
  const myDeals = data.deals.filter((d) => d.ownerId === currentUser.id);
  const myShares = data.shareEvents.filter((s) => s.repId === currentUser.id);
  const myRequests = data.contentRequests.filter((r) => r.requesterId === currentUser.id);
  const engagedShares = myShares.filter((s) => s.avgTimeSpent > 30);
  const myEngagementRate = myShares.length > 0 ? Math.round((engagedShares.length / myShares.length) * 100) : 0;
  const totalPipeline = myDeals.reduce((sum, d) => sum + (d.value || 0), 0);
  const activeDeals = myDeals.filter((d) => !["CLOSED_WON", "CLOSED_LOST"].includes(d.stage));
  const pendingRequests = myRequests.filter((r) => !["DELIVERED", "CLOSED"].includes(r.status));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <UserOutlined />
        <Title level={4} style={{ margin: 0 }}>My Performance</Title>
      </div>

      {/* KPIs */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic title="Active Deals" value={activeDeals.length} prefix={<FundOutlined />} valueStyle={{ color: "var(--cds-blue-60)" }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic title="Pipeline Value" value={formatINR(totalPipeline)} valueStyle={{ color: "var(--cds-blue-60)" }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic
              title={
                <Tooltip title="Percentage of shared content engaged with (>30s view time)">
                  <Space size={4}>Engagement Rate <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                </Tooltip>
              }
              value={myEngagementRate}
              suffix="%"
              prefix={<EyeOutlined />}
              valueStyle={{ color: myEngagementRate >= 50 ? "var(--cds-support-success)" : "var(--cds-support-warning)" }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic title="Content Shared" value={myShares.length} prefix={<SendOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        {/* My Deals */}
        <Col span={14}>
          <Card title="My Active Deals">
            {activeDeals.length > 0 ? (
              activeDeals.map((deal) => {
                const dealShares = data.shareEvents.filter((s) => s.dealId === deal.id);
                return (
                  <div key={deal.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--cds-border-subtle)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <Text strong>{deal.name}</Text>
                        <div style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>{deal.client}</div>
                      </div>
                      <Space>
                        <Tag color={tierColor(deal.tier)}>{deal.tier.replace("_", " ")}</Tag>
                        <Tag color={stageColor(deal.stage)}>{stageLabel(deal.stage)}</Tag>
                        <Text strong>{formatINR(deal.value || 0)}</Text>
                      </Space>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--cds-text-secondary)", marginTop: 4 }}>
                      {dealShares.length} shares · Last updated {new Date(deal.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </div>
                  </div>
                );
              })
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No active deals" />
            )}
          </Card>
        </Col>

        {/* Recent Activity + Pending Requests */}
        <Col span={10}>
          <Card title="Recent Shares" style={{ marginBottom: 16 }}>
            {myShares.length > 0 ? (
              myShares.slice(0, 5).map((share) => {
                const status = engagementStatus(share.totalViews, share.avgTimeSpent, share.downloaded);
                return (
                  <div key={share.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--cds-border-subtle)" }}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{share.content?.name}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 2 }}>
                      <Text style={{ color: "var(--cds-text-secondary)" }}>
                        {share.recipientName} · {share.channel}
                      </Text>
                      <Tag color={status.color} style={{ fontSize: 10 }}>{status.label}</Tag>
                    </div>
                  </div>
                );
              })
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No shares yet" />
            )}
          </Card>

          <Card title="Pending Requests">
            {pendingRequests.length > 0 ? (
              pendingRequests.map((req) => (
                <div key={req.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--cds-border-subtle)" }}>
                  <Text strong style={{ fontSize: 12 }}>{req.contentType.replace(/_/g, " ")}</Text>
                  <div style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                    {req.deal?.name} · Due {new Date(req.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </div>
                  <Tag color={req.status === "IN_PROGRESS" ? "blue" : "default"} style={{ fontSize: 10, marginTop: 4 }}>
                    {req.status.replace(/_/g, " ")}
                  </Tag>
                </div>
              ))
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No pending requests" />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}

// ─── Coaching Notes Modal ───

function CoachingNoteModal({
  open,
  onClose,
  onNoteCreated,
  reps,
  deals,
}: {
  open: boolean;
  onClose: () => void;
  onNoteCreated: () => void;
  reps: User[];
  deals: Deal[];
}) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const categories: CoachingCategory[] = ["FEEDBACK", "GOAL", "OBSERVATION", "ACTION_ITEM", "PRAISE"];

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await api.createCoachingNote({
        repId: values.repId,
        managerId: currentUser.id,
        dealId: values.dealId || undefined,
        note: values.note,
        category: values.category,
      });
      message.success("Coaching note added");
      form.resetFields();
      onNoteCreated();
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) return;
      message.error("Failed to create note");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        <Space>
          <EditOutlined style={{ color: "var(--cds-blue-60)" }} />
          <span>Add Coaching Note</span>
        </Space>
      }
      open={open}
      onCancel={() => { form.resetFields(); onClose(); }}
      onOk={handleSubmit}
      okText="Add Note"
      confirmLoading={submitting}
      width={520}
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 16 }}>
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="repId" label="Rep" rules={[{ required: true, message: "Select a rep" }]}>
              <Select placeholder="Select rep...">
                {reps.map((u) => (
                  <Select.Option key={u.id} value={u.id}>
                    <Space>
                      <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
                        {getInitials(u.name)}
                      </Avatar>
                      {u.name}
                    </Space>
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="category" label="Category" rules={[{ required: true, message: "Select category" }]}>
              <Select placeholder="Select type...">
                {categories.map((c) => (
                  <Select.Option key={c} value={c}>
                    <Space size={4}>
                      {categoryConfig[c].icon}
                      <span>{categoryConfig[c].label}</span>
                    </Space>
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="dealId" label="Related Deal (optional)">
          <Select placeholder="Link to a deal..." allowClear>
            {deals.map((d) => (
              <Select.Option key={d.id} value={d.id}>
                {d.name} — {d.client}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item name="note" label="Note" rules={[{ required: true, message: "Enter your coaching note" }]}>
          <TextArea rows={4} placeholder="Write feedback, set goals, or note observations..." maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// ─── Link Tracking Detail Drawer ───

function ShareDetailDrawer({
  share,
  open,
  onClose,
  engagementEvents,
}: {
  share: ShareEvent | null;
  open: boolean;
  onClose: () => void;
  engagementEvents: EngagementEvent[];
}) {
  if (!share) return null;

  const events = engagementEvents.filter((e) => e.shareId === share.id);
  const status = engagementStatus(share.totalViews, share.avgTimeSpent, share.downloaded);

  const eventTypeIcon: Record<string, React.ReactNode> = {
    OPENED: <EyeOutlined style={{ color: "var(--cds-blue-60)" }} />,
    VIEWED: <ClockCircleOutlined style={{ color: "var(--cds-support-warning)" }} />,
    ENGAGED: <CheckCircleOutlined style={{ color: "var(--cds-support-success)" }} />,
    SCROLLED: <FileTextOutlined style={{ color: "var(--cds-text-secondary)" }} />,
    PAGE_VIEW: <FileTextOutlined style={{ color: "var(--cds-blue-60)" }} />,
    DOWNLOADED: <DownloadOutlined style={{ color: "purple" }} />,
    REVISITED: <LinkOutlined style={{ color: "var(--cds-support-warning)" }} />,
  };

  return (
    <Drawer
      title={
        <Space>
          <LinkOutlined style={{ color: "var(--cds-blue-60)" }} />
          <span>Share Details</span>
        </Space>
      }
      placement="right"
      width={520}
      open={open}
      onClose={onClose}
    >
      {/* Content info */}
      <Card size="small" style={{ marginBottom: 16, borderLeft: "3px solid var(--cds-blue-60)" }}>
        <Text strong style={{ fontSize: 14 }}>{share.content?.name}</Text>
        <div style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 4 }}>
          Sent to <Text strong style={{ fontSize: 12 }}>{share.recipientName}</Text>
          {share.recipientEmail && ` (${share.recipientEmail})`}
        </div>
        <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
          <Tag color={status.color}>{status.label}</Tag>
          <Tag>{share.channel}</Tag>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
            by {share.rep?.name} · {new Date(share.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </Text>
        </div>
      </Card>

      {/* Metrics */}
      <Row gutter={12} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small" style={{ textAlign: "center" }}>
            <Statistic title="Views" value={share.totalViews} valueStyle={{ fontSize: 20 }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ textAlign: "center" }}>
            <Statistic title="Unique" value={share.uniqueViewers} valueStyle={{ fontSize: 20 }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ textAlign: "center" }}>
            <Statistic title="Avg Time" value={share.avgTimeSpent > 0 ? formatDuration(share.avgTimeSpent) : "—"} valueStyle={{ fontSize: 20 }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ textAlign: "center" }}>
            <Statistic
              title="Downloaded"
              value={share.downloaded ? "Yes" : "No"}
              valueStyle={{ fontSize: 20, color: share.downloaded ? "var(--cds-support-success)" : "var(--cds-text-secondary)" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Tracked URL */}
      <Card size="small" style={{ marginBottom: 16, background: "var(--cds-layer-01)" }}>
        <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block", marginBottom: 4 }}>
          Tracked URL
        </Text>
        <Text copyable style={{ fontSize: 12, wordBreak: "break-all" }}>{share.trackedUrl}</Text>
      </Card>

      {/* Deal info */}
      {share.deal && (
        <Card size="small" style={{ marginBottom: 16, background: "var(--cds-layer-01)" }}>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block", marginBottom: 4 }}>
            Deal
          </Text>
          <Text strong>{share.deal.name}</Text>
          <div style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>
            {share.deal.client} · {stageLabel(share.deal.stage)}
          </div>
        </Card>
      )}

      {/* Activity Timeline */}
      <Divider style={{ margin: "12px 0" }}>
        <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32 }}>
          Activity Timeline ({events.length} events)
        </Text>
      </Divider>

      {events.length > 0 ? (
        <div>
          {events.map((evt) => (
            <div
              key={evt.id}
              style={{
                display: "flex",
                gap: 12,
                padding: "10px 0",
                borderBottom: "1px solid var(--cds-border-subtle)",
              }}
            >
              <div style={{ paddingTop: 2 }}>
                {eventTypeIcon[evt.type] || <InfoCircleOutlined />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Text strong style={{ fontSize: 12 }}>{evt.type.replace(/_/g, " ")}</Text>
                  <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                    {new Date(evt.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </div>
                <Space size={12} style={{ marginTop: 4 }}>
                  {evt.device && (
                    <Space size={4} style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      {evt.device === "desktop" ? <DesktopOutlined /> : <MobileOutlined />}
                      <span>{evt.device}</span>
                    </Space>
                  )}
                  {evt.location && (
                    <Space size={4} style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      <EnvironmentOutlined />
                      <span>{evt.location}</span>
                    </Space>
                  )}
                  {evt.duration && (
                    <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      {formatDuration(evt.duration)}
                    </Text>
                  )}
                  {evt.page && (
                    <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      Page {evt.page}
                    </Text>
                  )}
                  {evt.scrollDepth && (
                    <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      {evt.scrollDepth}% scrolled
                    </Text>
                  )}
                </Space>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No engagement events recorded yet" />
      )}
    </Drawer>
  );
}

// ─── Team Management (SALES_MANAGER / ADMIN view) ───

function TeamManagementView({ data }: { data: TeamData }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [coachingNotes, setCoachingNotes] = useState<CoachingNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteRepFilter, setNoteRepFilter] = useState<string | null>(null);
  const [selectedShare, setSelectedShare] = useState<ShareEvent | null>(null);
  const [shareRepFilter, setShareRepFilter] = useState<string | null>(null);

  const stats = computeRepStats(data);
  const reps = data.users.filter((u) => u.role === "SALES_EXEC");
  const totalShares = data.shareEvents.length;
  const totalEngaged = data.shareEvents.filter((s) => s.avgTimeSpent > 30).length;
  const avgEngagementRate =
    totalShares > 0 ? Math.round((totalEngaged / totalShares) * 100) : 0;
  const contentCoverage = data.deals.length > 0
    ? Math.round(
        (data.deals.filter((d) =>
          data.shareEvents.some((s) => s.dealId === d.id)
        ).length /
          data.deals.length) *
          100
      )
    : 0;

  const inactiveReps = stats.filter((s) => s.sharesThisMonth === 0);
  const lowEngagementDeals = data.deals.filter((d) => {
    const shares = data.shareEvents.filter((s) => s.dealId === d.id);
    return shares.length === 0 && !["CLOSED_WON", "CLOSED_LOST"].includes(d.stage);
  });

  // Load coaching notes
  useEffect(() => {
    setLoadingNotes(true);
    api.fetchCoachingNotes()
      .then(setCoachingNotes)
      .catch(console.error)
      .finally(() => setLoadingNotes(false));
  }, []);

  const reloadNotes = () => {
    api.fetchCoachingNotes().then(setCoachingNotes).catch(console.error);
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await api.deleteCoachingNote(noteId);
      message.success("Note deleted");
      reloadNotes();
    } catch {
      message.error("Failed to delete note");
    }
  };

  const filteredNotes = noteRepFilter
    ? coachingNotes.filter((n) => n.repId === noteRepFilter)
    : coachingNotes;

  // Share tracking data
  const filteredShares = useMemo(() => {
    if (shareRepFilter) return data.shareEvents.filter((s) => s.repId === shareRepFilter);
    return data.shareEvents;
  }, [data.shareEvents, shareRepFilter]);

  // ── CSV Export ──
  const handleExportTeam = () => {
    const rows = stats.map((s) => ({
      "Rep Name": s.name,
      "Active Deals": s.activeDeals,
      "Pipeline (INR)": s.totalPipeline,
      "Shares This Month": s.sharesThisMonth,
      "Engagement Rate (%)": s.engagementRate,
      "Pending Requests": s.pendingRequests,
    }));
    downloadCSV(rows, `team-performance-${new Date().toISOString().slice(0, 10)}.csv`);
    message.success("Team performance exported to CSV");
  };

  const handleExportDeals = () => {
    const rows = data.deals.map((d) => ({
      "Deal Name": d.name,
      "Client": d.client,
      "Tier": d.tier.replace("_", " "),
      "Stage": stageLabel(d.stage),
      "Value (INR)": d.value || 0,
      "Owner": d.owner?.name || "—",
      "Shares": data.shareEvents.filter((s) => s.dealId === d.id).length,
      "Created": new Date(d.createdAt).toLocaleDateString("en-IN"),
      "Updated": new Date(d.updatedAt).toLocaleDateString("en-IN"),
    }));
    downloadCSV(rows, `deals-export-${new Date().toISOString().slice(0, 10)}.csv`);
    message.success("Deals exported to CSV");
  };

  const handleExportShares = () => {
    const rows = data.shareEvents.map((s) => ({
      "Content": s.content?.name || "—",
      "Deal": s.deal?.name || "—",
      "Rep": s.rep?.name || "—",
      "Channel": s.channel,
      "Recipient": s.recipientName || "—",
      "Recipient Email": s.recipientEmail || "—",
      "Total Views": s.totalViews,
      "Unique Viewers": s.uniqueViewers,
      "Avg Time (s)": s.avgTimeSpent,
      "Downloaded": s.downloaded ? "Yes" : "No",
      "Tracked URL": s.trackedUrl,
      "Shared On": new Date(s.createdAt).toLocaleDateString("en-IN"),
    }));
    downloadCSV(rows, `share-tracking-${new Date().toISOString().slice(0, 10)}.csv`);
    message.success("Share tracking data exported to CSV");
  };

  // ── Table columns ──
  const repColumns: ColumnsType<RepStats> = [
    {
      title: "Rep",
      key: "name",
      render: (_, record) => (
        <Space>
          <Avatar style={{ backgroundColor: "var(--cds-blue-60)" }}>
            {getInitials(record.name)}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600 }}>{record.name}</div>
            <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
              {record.role.replace(/_/g, " ")}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Active Deals",
      dataIndex: "activeDeals",
      key: "activeDeals",
      sorter: (a, b) => a.activeDeals - b.activeDeals,
    },
    {
      title: "Pipeline",
      dataIndex: "totalPipeline",
      key: "pipeline",
      render: (v) => <Text strong>{formatINR(v)}</Text>,
      sorter: (a, b) => a.totalPipeline - b.totalPipeline,
    },
    {
      title: "Shares (Month)",
      dataIndex: "sharesThisMonth",
      key: "shares",
      render: (v) => (
        <Badge
          count={v}
          showZero
          style={{ backgroundColor: v > 0 ? "var(--cds-blue-60)" : "var(--cds-gray-50)" }}
        />
      ),
      sorter: (a, b) => a.sharesThisMonth - b.sharesThisMonth,
    },
    {
      title: (
        <Tooltip title="Percentage of shared content that was engaged with (>30s view time)">
          <Space size={4}>Engagement <InfoCircleOutlined style={{ fontSize: 12 }} /></Space>
        </Tooltip>
      ),
      dataIndex: "engagementRate",
      key: "engagement",
      render: (v) => (
        <Progress
          percent={v}
          size="small"
          status={v >= 50 ? "success" : v >= 25 ? "normal" : "exception"}
          style={{ width: 100 }}
        />
      ),
      sorter: (a, b) => a.engagementRate - b.engagementRate,
    },
    {
      title: "Pending Requests",
      dataIndex: "pendingRequests",
      key: "requests",
      render: (v) =>
        v > 0 ? <Tag color="orange">{v} pending</Tag> : <Tag color="green">None</Tag>,
    },
  ];

  // Share tracking columns
  const shareColumns: ColumnsType<ShareEvent> = [
    {
      title: "Content",
      key: "content",
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{record.content?.name}</div>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
            {record.content?.contentType.replace(/_/g, " ")} · {record.content?.format}
          </Text>
        </div>
      ),
    },
    {
      title: "Recipient",
      key: "recipient",
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500, fontSize: 12 }}>{record.recipientName}</div>
          {record.recipientEmail && (
            <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>{record.recipientEmail}</Text>
          )}
        </div>
      ),
    },
    {
      title: "Rep",
      key: "rep",
      render: (_, record) => (
        <Space size={4}>
          <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
            {record.rep ? getInitials(record.rep.name) : "?"}
          </Avatar>
          <Text style={{ fontSize: 12 }}>{record.rep?.name}</Text>
        </Space>
      ),
    },
    {
      title: "Channel",
      dataIndex: "channel",
      key: "channel",
      render: (v) => <Tag>{v}</Tag>,
    },
    {
      title: "Views",
      dataIndex: "totalViews",
      key: "views",
      sorter: (a, b) => a.totalViews - b.totalViews,
      render: (v) => (
        <Text strong style={{ color: v > 0 ? "var(--cds-blue-60)" : "var(--cds-text-secondary)" }}>
          {v}
        </Text>
      ),
    },
    {
      title: "Avg Time",
      dataIndex: "avgTimeSpent",
      key: "avgTime",
      sorter: (a, b) => a.avgTimeSpent - b.avgTimeSpent,
      render: (v) => (v > 0 ? formatDuration(v) : "—"),
    },
    {
      title: "Status",
      key: "status",
      render: (_, record) => {
        const s = engagementStatus(record.totalViews, record.avgTimeSpent, record.downloaded);
        return <Tag color={s.color}>{s.label}</Tag>;
      },
      filters: [
        { text: "Downloaded", value: "downloaded" },
        { text: "Engaged", value: "engaged" },
        { text: "Opened", value: "opened" },
        { text: "Not Opened", value: "not_opened" },
      ],
      onFilter: (value, record) => {
        const s = engagementStatus(record.totalViews, record.avgTimeSpent, record.downloaded);
        return s.label.toLowerCase().replace(" ", "_") === value;
      },
    },
    {
      title: "Shared",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (v) => new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      defaultSortOrder: "descend",
    },
  ];

  const leaderboard = [...stats].sort(
    (a, b) => b.sharesThisMonth - a.sharesThisMonth
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <TeamOutlined />
          <Title level={4} style={{ margin: 0 }}>Team Management</Title>
        </div>
        <Space>
          <Tooltip title="Export team performance as CSV">
            <Button icon={<DownloadOutlined />} onClick={handleExportTeam}>Export Team</Button>
          </Tooltip>
          <Tooltip title="Export all deals as CSV">
            <Button icon={<DownloadOutlined />} onClick={handleExportDeals}>Export Deals</Button>
          </Tooltip>
        </Space>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "overview",
            label: (
              <Space size={4}>
                <FundOutlined />
                <span>Overview</span>
              </Space>
            ),
            children: (
              <>
                {/* Alerts */}
                {inactiveReps.length > 0 && (
                  <Alert
                    message={`${inactiveReps.map((r) => r.name).join(", ")} — zero shares this month`}
                    type="warning"
                    showIcon
                    icon={<WarningOutlined />}
                    style={{ marginBottom: 12 }}
                    closable
                  />
                )}
                {lowEngagementDeals.length > 0 && (
                  <Alert
                    message={`${lowEngagementDeals.length} active deal(s) with no content shared yet`}
                    type="info"
                    showIcon
                    style={{ marginBottom: 12 }}
                    closable
                  />
                )}

                {/* KPI summary */}
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={6}>
                    <Card style={{ background: "var(--cds-layer-02)", borderTop: "3px solid var(--cds-blue-60)" }}>
                      <Statistic
                        title={
                          <Tooltip title="Total content items shared by the team this period">
                            <Space size={4}>Total Shares <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                          </Tooltip>
                        }
                        value={totalShares}
                        prefix={<SendOutlined />}
                        valueStyle={{ color: "var(--cds-blue-60)" }}
                      />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card style={{ background: "var(--cds-layer-02)", borderTop: "3px solid var(--cds-blue-60)" }}>
                      <Statistic
                        title={
                          <Tooltip title="Percentage of shares where recipient spent >30 seconds viewing">
                            <Space size={4}>Engagement Rate <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                          </Tooltip>
                        }
                        value={avgEngagementRate}
                        suffix="%"
                        prefix={<EyeOutlined />}
                        valueStyle={{ color: avgEngagementRate >= 50 ? "var(--cds-support-success)" : "var(--cds-support-warning)" }}
                      />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card style={{ background: "var(--cds-layer-02)", borderTop: "3px solid var(--cds-blue-60)" }}>
                      <Statistic
                        title={
                          <Tooltip title="Percentage of active deals that have at least one content share">
                            <Space size={4}>Content Coverage <InfoCircleOutlined style={{ fontSize: 11 }} /></Space>
                          </Tooltip>
                        }
                        value={contentCoverage}
                        suffix="%"
                        prefix={<RiseOutlined />}
                        valueStyle={{ color: contentCoverage >= 75 ? "var(--cds-support-success)" : "var(--cds-support-warning)" }}
                      />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card style={{ background: "var(--cds-layer-02)", borderTop: "3px solid var(--cds-blue-60)" }}>
                      <Statistic
                        title="Active Reps"
                        value={stats.length}
                        prefix={<TeamOutlined />}
                      />
                    </Card>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={17}>
                    <Card title="Team Activity">
                      <Table
                        columns={repColumns}
                        dataSource={stats}
                        rowKey="id"
                        pagination={false}
                        size="middle"
                      />
                    </Card>
                  </Col>

                  <Col span={7}>
                    <Card title={<Space><TrophyOutlined style={{ color: "var(--cds-support-warning)" }} /><span>Leaderboard</span></Space>}>
                      {leaderboard.map((rep, i) => (
                        <div
                          key={rep.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "8px 0",
                            borderBottom: i < leaderboard.length - 1 ? "1px solid var(--cds-border-subtle)" : undefined,
                          }}
                        >
                          <Space>
                            <Text
                              strong
                              style={{
                                width: 20,
                                color: i === 0 ? "var(--cds-support-warning)" : i === 1 ? "var(--cds-gray-40)" : i === 2 ? "#cd7f32" : "var(--cds-text-secondary)",
                              }}
                            >
                              #{i + 1}
                            </Text>
                            <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)" }}>
                              {getInitials(rep.name)}
                            </Avatar>
                            <Text>{rep.name}</Text>
                          </Space>
                          <Text strong>{rep.sharesThisMonth} shares</Text>
                        </div>
                      ))}
                    </Card>

                    <Card title="Recent Shares" style={{ marginTop: 16 }}>
                      {data.shareEvents.slice(0, 5).map((share) => {
                        const status = engagementStatus(
                          share.totalViews,
                          share.avgTimeSpent,
                          share.downloaded
                        );
                        return (
                          <div
                            key={share.id}
                            style={{
                              padding: "8px 0",
                              borderBottom: "1px solid var(--cds-border-subtle)",
                              cursor: "pointer",
                            }}
                            onClick={() => setSelectedShare(share)}
                          >
                            <div style={{ fontSize: 12, fontWeight: 600 }}>
                              {share.content?.name}
                            </div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: 11,
                                marginTop: 2,
                              }}
                            >
                              <Text style={{ color: "var(--cds-text-secondary)" }}>
                                {share.recipientName} · {share.channel}
                              </Text>
                              <Tag color={status.color} style={{ fontSize: 10 }}>
                                {status.label}
                              </Tag>
                            </div>
                          </div>
                        );
                      })}
                    </Card>
                  </Col>
                </Row>
              </>
            ),
          },
          {
            key: "coaching",
            label: (
              <Space size={4}>
                <EditOutlined />
                <span>Coaching & Notes</span>
                <Badge count={coachingNotes.length} style={{ backgroundColor: "var(--cds-blue-60)" }} size="small" />
              </Space>
            ),
            children: (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <Space>
                    <Select
                      placeholder="All Reps"
                      allowClear
                      style={{ width: 200 }}
                      value={noteRepFilter}
                      onChange={(v) => setNoteRepFilter(v ?? null)}
                    >
                      {reps.map((u) => (
                        <Select.Option key={u.id} value={u.id}>
                          <Space size={4}>
                            <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
                              {getInitials(u.name)}
                            </Avatar>
                            {u.name}
                          </Space>
                        </Select.Option>
                      ))}
                    </Select>
                    {noteRepFilter && (
                      <Tag>{filteredNotes.length} notes</Tag>
                    )}
                  </Space>
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setNoteModalOpen(true)}>
                    Add Note
                  </Button>
                </div>

                {/* Notes by rep */}
                {loadingNotes ? (
                  <div style={{ textAlign: "center", padding: "40px 0" }}>
                    <Spin />
                  </div>
                ) : filteredNotes.length > 0 ? (
                  <Row gutter={16}>
                    {filteredNotes.map((note) => {
                      const cat = categoryConfig[note.category];
                      return (
                        <Col span={12} key={note.id} style={{ marginBottom: 16 }}>
                          <Card
                            size="small"
                            style={{
                              borderLeft: `3px solid ${
                                note.category === "PRAISE" ? "var(--cds-support-success)" :
                                note.category === "ACTION_ITEM" ? "var(--cds-support-error)" :
                                note.category === "GOAL" ? "var(--cds-support-success)" :
                                note.category === "OBSERVATION" ? "var(--cds-support-warning)" :
                                "var(--cds-blue-60)"
                              }`,
                            }}
                            extra={
                              <Popconfirm
                                title="Delete this note?"
                                onConfirm={() => handleDeleteNote(note.id)}
                                okText="Delete"
                                okButtonProps={{ danger: true }}
                              >
                                <Button type="text" size="small" icon={<DeleteOutlined />} style={{ color: "var(--cds-text-secondary)" }} />
                              </Popconfirm>
                            }
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                              <Space size={8}>
                                <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
                                  {note.rep ? getInitials(note.rep.name) : "?"}
                                </Avatar>
                                <Text strong style={{ fontSize: 13 }}>{note.rep?.name}</Text>
                              </Space>
                              <Tag color={cat.color} style={{ fontSize: 10 }}>
                                {cat.icon} {cat.label}
                              </Tag>
                            </div>

                            <Paragraph style={{ fontSize: 13, margin: 0, marginBottom: 8 }}>
                              {note.note}
                            </Paragraph>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              {note.deal ? (
                                <Tag color="blue" style={{ fontSize: 10 }}>
                                  <FundOutlined /> {note.deal.name.split(" - ")[0]}
                                </Tag>
                              ) : (
                                <span />
                              )}
                              <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                                {new Date(note.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                              </Text>
                            </div>
                          </Card>
                        </Col>
                      );
                    })}
                  </Row>
                ) : (
                  <Card>
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description={noteRepFilter ? "No coaching notes for this rep" : "No coaching notes yet"}
                    >
                      <Button type="primary" icon={<PlusOutlined />} onClick={() => setNoteModalOpen(true)}>
                        Add First Note
                      </Button>
                    </Empty>
                  </Card>
                )}
              </>
            ),
          },
          {
            key: "tracking",
            label: (
              <Space size={4}>
                <LinkOutlined />
                <span>Link Tracking</span>
                <Badge count={data.shareEvents.length} style={{ backgroundColor: "var(--cds-blue-60)" }} size="small" />
              </Space>
            ),
            children: (
              <>
                {/* Tracking KPIs */}
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={6}>
                    <Card size="small" style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
                      <Statistic title="Total Links" value={data.shareEvents.length} prefix={<LinkOutlined />} valueStyle={{ color: "var(--cds-blue-60)" }} />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card size="small" style={{ borderTop: "3px solid var(--cds-support-success)" }}>
                      <Statistic
                        title="Opened"
                        value={data.shareEvents.filter((s) => s.totalViews > 0).length}
                        prefix={<EyeOutlined />}
                        valueStyle={{ color: "var(--cds-support-success)" }}
                      />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card size="small" style={{ borderTop: "3px solid purple" }}>
                      <Statistic
                        title="Downloaded"
                        value={data.shareEvents.filter((s) => s.downloaded).length}
                        prefix={<DownloadOutlined />}
                        valueStyle={{ color: "purple" }}
                      />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card size="small" style={{ borderTop: "3px solid var(--cds-support-error)" }}>
                      <Statistic
                        title="Not Opened"
                        value={data.shareEvents.filter((s) => s.totalViews === 0).length}
                        prefix={<WarningOutlined />}
                        valueStyle={{ color: "var(--cds-support-error)" }}
                      />
                    </Card>
                  </Col>
                </Row>

                {/* Filters + Export */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <Space>
                    <Select
                      placeholder="All Reps"
                      allowClear
                      style={{ width: 200 }}
                      value={shareRepFilter}
                      onChange={(v) => setShareRepFilter(v ?? null)}
                    >
                      {reps.map((u) => (
                        <Select.Option key={u.id} value={u.id}>
                          <Space size={4}>
                            <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
                              {getInitials(u.name)}
                            </Avatar>
                            {u.name}
                          </Space>
                        </Select.Option>
                      ))}
                    </Select>
                  </Space>
                  <Button icon={<DownloadOutlined />} onClick={handleExportShares}>Export Shares</Button>
                </div>

                {/* Shares table */}
                <Card>
                  <Table
                    columns={shareColumns}
                    dataSource={filteredShares}
                    rowKey="id"
                    pagination={{ pageSize: 10, showSizeChanger: false }}
                    size="middle"
                    onRow={(record) => ({
                      onClick: () => setSelectedShare(record),
                      style: { cursor: "pointer" },
                    })}
                    locale={{ emptyText: "No shared links yet" }}
                  />
                  <div style={{ padding: "8px 0", fontSize: 12, color: "var(--cds-text-secondary)" }}>
                    {filteredShares.length} shared links · Click a row to view engagement details
                  </div>
                </Card>
              </>
            ),
          },
        ]}
      />

      {/* Modals & Drawers */}
      <CoachingNoteModal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        onNoteCreated={reloadNotes}
        reps={reps}
        deals={data.deals}
      />

      <ShareDetailDrawer
        share={selectedShare}
        open={!!selectedShare}
        onClose={() => setSelectedShare(null)}
        engagementEvents={data.engagementEvents}
      />
    </div>
  );
}

// ─── Content Performance (MARKETING_LEAD view) ───

// Status maps for request display
const mktStatusIcon: Record<RequestStatus, React.ReactNode> = {
  SUBMITTED: <SendOutlined />,
  ACKNOWLEDGED: <CheckCircleOutlined />,
  IN_PROGRESS: <SyncOutlined spin />,
  REVIEW: <ClockCircleOutlined />,
  DELIVERED: <CheckCircleOutlined style={{ color: "var(--cds-support-success)" }} />,
  CLOSED: <CheckCircleOutlined />,
};

const mktStatusLabel: Record<RequestStatus, string> = {
  SUBMITTED: "New",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
};

// ── Request Detail Drawer (Marketing) ──

function MarketingRequestDrawer({
  request,
  open,
  onClose,
  onRequestUpdated,
}: {
  request: ContentRequest | null;
  open: boolean;
  onClose: () => void;
  onRequestUpdated: (updated: ContentRequest) => void;
}) {
  const { currentUser } = useAuthUser();
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<RequestMessage[]>([]);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load messages when request changes
  useEffect(() => {
    if (request) {
      api.fetchMessages(request.id).then(setMessages).catch(console.error);
    } else {
      setMessages([]);
    }
    setMsgText("");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (!request) return null;

  const isOverdue =
    new Date(request.deadline) < new Date() &&
    request.status !== "DELIVERED" &&
    request.status !== "CLOSED";

  const canStartWorking =
    request.status === "SUBMITTED" || request.status === "ACKNOWLEDGED";
  const canMarkDelivered = request.status === "IN_PROGRESS" || request.status === "REVIEW";
  const isUnassigned = !request.assigneeId;

  const handleSend = async () => {
    if (!msgText.trim() || sending) return;
    const text = msgText;
    setMsgText("");
    setSending(true);
    try {
      const newMsg = await api.sendMessage({
        requestId: request.id,
        authorId: currentUser.id,
        body: text,
      });
      setMessages((prev) => [...prev, newMsg]);
    } catch {
      setMsgText(text);
      message.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (newStatus: RequestStatus) => {
    setStatusUpdating(true);
    try {
      const updated = await api.updateContentRequestStatus(request.id, newStatus);
      // Preserve the messages we've loaded locally
      updated.messages = messages;
      onRequestUpdated(updated);
      message.success(`Request marked as "${mktStatusLabel[newStatus]}"`);
    } catch {
      message.error("Failed to update status");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleAssignToSelf = async () => {
    setAssigning(true);
    try {
      const updated = await api.assignContentRequest(request.id, currentUser.id);
      updated.messages = messages;
      onRequestUpdated(updated);
      message.success("Request assigned to you");
    } catch {
      message.error("Failed to assign request");
    } finally {
      setAssigning(false);
    }
  };

  return (
    <Drawer
      title={null}
      placement="right"
      width={520}
      open={open}
      onClose={onClose}
      styles={{ body: { padding: "12px 16px", display: "flex", flexDirection: "column", height: "100%" } }}
    >
      {/* Header */}
      <div style={{ flexShrink: 0, borderBottom: "1px solid var(--cds-border-subtle)", paddingBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Text strong style={{ fontSize: 15 }}>
              {request.contentType.replace(/_/g, " ")}
            </Text>
            <Tag color={requestStatusColor(request.status)} style={{ fontSize: 11 }}>
              {mktStatusIcon[request.status]} {mktStatusLabel[request.status]}
            </Tag>
            {isOverdue && <Tag color="error" style={{ fontSize: 10 }}>OVERDUE</Tag>}
          </div>
        </div>

        {/* Action Buttons */}
        <Space size={8} style={{ marginBottom: 10 }}>
          {isUnassigned && (
            <Button
              icon={<UserAddOutlined />}
              size="small"
              type="primary"
              ghost
              loading={assigning}
              onClick={handleAssignToSelf}
            >
              Assign to Me
            </Button>
          )}
          {canStartWorking && (
            <Button
              icon={<PlayCircleOutlined />}
              size="small"
              type="primary"
              loading={statusUpdating}
              onClick={() => handleStatusChange("IN_PROGRESS")}
            >
              Start Working
            </Button>
          )}
          {canMarkDelivered && (
            <Button
              icon={<CheckCircleOutlined />}
              size="small"
              style={{ backgroundColor: "var(--cds-support-success)", borderColor: "var(--cds-support-success)", color: "#fff" }}
              loading={statusUpdating}
              onClick={() => handleStatusChange("DELIVERED")}
            >
              Mark Delivered
            </Button>
          )}
        </Space>

        {/* Meta */}
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <div>
            <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500, display: "block" }}>
              Requester
            </Text>
            <Space size={4}>
              <Avatar size={14} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 7 }}>
                {getInitials(request.requester?.name || "")}
              </Avatar>
              <Text style={{ fontSize: 12, fontWeight: 500 }}>{request.requester?.name}</Text>
            </Space>
          </div>
          <div>
            <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500, display: "block" }}>
              Assignee
            </Text>
            <Text style={{ fontSize: 12, fontWeight: 500, color: request.assignee ? "var(--cds-text-primary)" : "var(--cds-text-secondary)" }}>
              {request.assignee?.name || "Unassigned"}
            </Text>
          </div>
          <div>
            <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500, display: "block" }}>
              Deal
            </Text>
            <Text style={{ fontSize: 12, fontWeight: 500 }}>{request.deal?.name || "—"}</Text>
          </div>
          <div>
            <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500, display: "block" }}>
              Deadline
            </Text>
            <Text style={{ fontSize: 12, fontWeight: 500, color: isOverdue ? "var(--cds-support-error)" : "var(--cds-text-primary)" }}>
              <CalendarOutlined /> {new Date(request.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </Text>
          </div>
          {request.targetPersona && (
            <div>
              <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500, display: "block" }}>
                Target Persona
              </Text>
              <Text style={{ fontSize: 12, fontWeight: 500 }}>
                <UserOutlined /> {request.targetPersona.replace(/_/g, " ")}
              </Text>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <div style={{ padding: "10px 0", borderBottom: "1px solid var(--cds-border-subtle)", flexShrink: 0 }}>
        <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500 }}>
          Description
        </Text>
        <Paragraph style={{ margin: "4px 0 0", fontSize: 13 }}>
          {request.description}
        </Paragraph>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
        <div style={{ textAlign: "center", margin: "8px 0 16px" }}>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", background: "var(--cds-layer-01)", padding: "2px 10px" }}>
            Request created · {new Date(request.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </Text>
        </div>

        {messages.length > 0 ? (
          messages.map((msg) => {
            const isMe = msg.authorId === currentUser.id;
            return (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  flexDirection: isMe ? "row-reverse" : "row",
                  gap: 8,
                  marginBottom: 12,
                  alignItems: "flex-start",
                }}
              >
                <Avatar
                  size={26}
                  style={{
                    backgroundColor: isMe ? "var(--cds-blue-60)" : "var(--cds-gray-60)",
                    fontSize: 10,
                    flexShrink: 0,
                  }}
                >
                  {getInitials(msg.author?.name || "")}
                </Avatar>
                <div style={{ maxWidth: "80%" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2, flexDirection: isMe ? "row-reverse" : "row" }}>
                    <Text strong style={{ fontSize: 11 }}>{msg.author?.name}</Text>
                    <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)" }}>
                      {new Date(msg.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </div>
                  <div
                    style={{
                      padding: "8px 12px",
                      background: isMe ? "var(--cds-blue-10)" : "var(--cds-layer-01)",
                      borderLeft: isMe ? "2px solid var(--cds-blue-60)" : "2px solid var(--cds-gray-30)",
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  >
                    {msg.body}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No messages yet — start the conversation" />
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Message Input */}
      <div style={{ flexShrink: 0, borderTop: "1px solid var(--cds-border-subtle)", paddingTop: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <TextArea
            placeholder="Type a reply..."
            value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
            onPressEnter={(e) => {
              if (!e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
            maxLength={500}
            autoSize={{ minRows: 1, maxRows: 3 }}
            style={{ flex: 1 }}
            disabled={sending}
          />
          <Button type="primary" icon={<SendOutlined />} onClick={handleSend} disabled={!msgText.trim()} loading={sending}>
            Send
          </Button>
        </div>
        <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", marginTop: 2, display: "block" }}>
          Enter to send · Shift+Enter for new line · {msgText.length}/500
        </Text>
      </div>
    </Drawer>
  );
}

// ── Main ContentPerformanceView ──

function ContentPerformanceView({ data, onDataRefresh }: { data: TeamData; onDataRefresh: () => void }) {
  const { currentUser } = useAuthUser();
  const [selectedRequest, setSelectedRequest] = useState<ContentRequest | null>(null);
  const [requestTab, setRequestTab] = useState<string>("pending");

  const topContent = data.content
    .map((c) => {
      const shares = data.shareEvents.filter((s) => s.contentId === c.id);
      const views = shares.reduce((sum, s) => sum + s.totalViews, 0);
      const avgTime = shares.length > 0 ? Math.round(shares.reduce((sum, s) => sum + s.avgTimeSpent, 0) / shares.length) : 0;
      const downloads = shares.filter((s) => s.downloaded).length;
      return { ...c, shareCount: shares.length, views, avgTime, downloads };
    })
    .sort((a, b) => b.views - a.views);

  const pendingRequests = data.contentRequests.filter((r) => !["DELIVERED", "CLOSED"].includes(r.status));
  const deliveredRequests = data.contentRequests.filter((r) => r.status === "DELIVERED" || r.status === "CLOSED");
  const myRequests = data.contentRequests.filter((r) => r.assigneeId === currentUser.id);
  const unassignedRequests = data.contentRequests.filter((r) => !r.assigneeId && !["DELIVERED", "CLOSED"].includes(r.status));

  const handleRequestUpdated = (updated: ContentRequest) => {
    setSelectedRequest(updated);
    onDataRefresh();
  };

  const contentColumns: ColumnsType<typeof topContent[0]> = [
    {
      title: "Content",
      key: "name",
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 600 }}>{record.name}</div>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
            {record.contentType.replace(/_/g, " ")} · {record.format}
          </Text>
        </div>
      ),
    },
    { title: "Shares", dataIndex: "shareCount", key: "shares", sorter: (a, b) => a.shareCount - b.shareCount },
    { title: "Views", dataIndex: "views", key: "views", sorter: (a, b) => a.views - b.views },
    {
      title: "Avg Time",
      dataIndex: "avgTime",
      key: "avgTime",
      render: (v: number) => (v > 0 ? formatDuration(v) : "—"),
      sorter: (a, b) => a.avgTime - b.avgTime,
    },
    {
      title: "Downloads",
      dataIndex: "downloads",
      key: "downloads",
      sorter: (a, b) => a.downloads - b.downloads,
    },
  ];

  const requestColumns: ColumnsType<ContentRequest> = [
    {
      title: "Type",
      key: "type",
      width: 160,
      render: (_, req) => (
        <div>
          <Text strong style={{ fontSize: 13 }}>{req.contentType.replace(/_/g, " ")}</Text>
          <div style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
            {req.deal?.client || req.deal?.name}
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 120,
      render: (_, req) => (
        <Tag color={requestStatusColor(req.status)} style={{ fontSize: 11 }}>
          {mktStatusIcon[req.status]} {mktStatusLabel[req.status]}
        </Tag>
      ),
      filters: [
        { text: "New", value: "SUBMITTED" },
        { text: "Acknowledged", value: "ACKNOWLEDGED" },
        { text: "In Progress", value: "IN_PROGRESS" },
        { text: "Review", value: "REVIEW" },
        { text: "Delivered", value: "DELIVERED" },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: "Requester",
      key: "requester",
      width: 140,
      render: (_, req) => (
        <Space size={4}>
          <Avatar size={18} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 9 }}>
            {getInitials(req.requester?.name || "")}
          </Avatar>
          <Text style={{ fontSize: 12 }}>{req.requester?.name}</Text>
        </Space>
      ),
    },
    {
      title: "Assignee",
      key: "assignee",
      width: 120,
      render: (_, req) => req.assignee ? (
        <Space size={4}>
          <Avatar size={18} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 9 }}>
            {getInitials(req.assignee.name)}
          </Avatar>
          <Text style={{ fontSize: 12 }}>{req.assignee.name}</Text>
        </Space>
      ) : (
        <Tag color="warning" style={{ fontSize: 10 }}>Unassigned</Tag>
      ),
    },
    {
      title: "Deadline",
      key: "deadline",
      width: 100,
      render: (_, req) => {
        const isOverdue = new Date(req.deadline) < new Date() && !["DELIVERED", "CLOSED"].includes(req.status);
        return (
          <Text style={{ fontSize: 12, color: isOverdue ? "var(--cds-support-error)" : "var(--cds-text-primary)" }}>
            {isOverdue && <WarningOutlined style={{ marginRight: 4 }} />}
            {new Date(req.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </Text>
        );
      },
      sorter: (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
    },
    {
      title: "Messages",
      key: "msgs",
      width: 70,
      render: (_, req) => (
        <Badge count={req.messages?.length || 0} showZero style={{ backgroundColor: (req.messages?.length || 0) > 0 ? "var(--cds-blue-60)" : "var(--cds-gray-40)" }} size="small" />
      ),
    },
    {
      title: "",
      key: "action",
      width: 60,
      render: (_, req) => (
        <Button type="link" size="small" onClick={() => setSelectedRequest(req)}>
          Open
        </Button>
      ),
    },
  ];

  const requestTabItems = [
    {
      key: "pending",
      label: <Space size={4}>Pending <Badge count={pendingRequests.length} size="small" style={{ backgroundColor: pendingRequests.length > 0 ? "var(--cds-support-warning)" : "var(--cds-gray-40)" }} /></Space>,
    },
    {
      key: "mine",
      label: <Space size={4}>My Requests <Badge count={myRequests.length} size="small" style={{ backgroundColor: "var(--cds-blue-60)" }} /></Space>,
    },
    {
      key: "unassigned",
      label: <Space size={4}>Unassigned <Badge count={unassignedRequests.length} size="small" style={{ backgroundColor: unassignedRequests.length > 0 ? "var(--cds-support-error)" : "var(--cds-gray-40)" }} /></Space>,
    },
    {
      key: "delivered",
      label: <Space size={4}>Delivered <Badge count={deliveredRequests.length} size="small" style={{ backgroundColor: "var(--cds-support-success)" }} /></Space>,
    },
    {
      key: "all",
      label: <Space size={4}>All <Badge count={data.contentRequests.length} size="small" style={{ backgroundColor: "var(--cds-gray-40)" }} /></Space>,
    },
  ];

  const filteredRequests = useMemo(() => {
    switch (requestTab) {
      case "pending": return pendingRequests;
      case "mine": return myRequests;
      case "unassigned": return unassignedRequests;
      case "delivered": return deliveredRequests;
      case "all": return data.contentRequests;
      default: return data.contentRequests;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestTab, data.contentRequests]);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <RiseOutlined />
        <Title level={4} style={{ margin: 0 }}>Content Performance</Title>
      </div>

      {/* KPI Cards */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic title="Total Content" value={data.content.length} prefix={<SendOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <Statistic title="Total Shares" value={data.shareEvents.length} prefix={<EyeOutlined />} valueStyle={{ color: "var(--cds-blue-60)" }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-support-warning)" }}>
            <Statistic title="Pending Requests" value={pendingRequests.length} prefix={<WarningOutlined />} valueStyle={{ color: "var(--cds-support-warning)" }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderTop: "3px solid var(--cds-support-success)" }}>
            <Statistic title="Delivered" value={deliveredRequests.length} prefix={<CheckCircleOutlined />} valueStyle={{ color: "var(--cds-support-success)" }} />
          </Card>
        </Col>
      </Row>

      {/* Requests Queue */}
      <Card
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <MessageOutlined />
            <span>Content Requests Queue</span>
          </div>
        }
        style={{ marginBottom: 16 }}
      >
        <Tabs
          activeKey={requestTab}
          onChange={setRequestTab}
          items={requestTabItems}
          size="small"
          style={{ marginBottom: 0 }}
        />
        <Table
          columns={requestColumns}
          dataSource={filteredRequests}
          rowKey="id"
          pagination={false}
          size="middle"
          onRow={(record) => ({
            onClick: () => setSelectedRequest(record),
            style: { cursor: "pointer" },
          })}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`No ${requestTab} requests`} /> }}
        />
      </Card>

      {/* Content performance table */}
      <Card title="Content by Engagement">
        <Table columns={contentColumns} dataSource={topContent} rowKey="id" pagination={false} size="middle" />
      </Card>

      {/* Request Detail Drawer */}
      <MarketingRequestDrawer
        request={selectedRequest}
        open={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onRequestUpdated={handleRequestUpdated}
      />
    </div>
  );
}

// ─── Role-based export with shared data loading ───

export default function TeamPage() {
  const { currentUser } = useAuthUser();

  const [users, setUsers] = useState<User[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [shareEvents, setShareEvents] = useState<ShareEvent[]>([]);
  const [contentRequests, setContentRequests] = useState<ContentRequest[]>([]);
  const [engagementEvents, setEngagementEvents] = useState<EngagementEvent[]>([]);
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = () => {
    return Promise.all([
      api.fetchUsers(),
      api.fetchDeals("", "ADMIN"),
      api.fetchShareEvents(),
      api.fetchContentRequests(),
      api.fetchEngagementEvents(),
      api.fetchContent(),
    ]).then(([u, d, s, r, e, c]) => {
      setUsers(u);
      setDeals(d);
      setShareEvents(s);
      setContentRequests(r);
      setEngagementEvents(e);
      setContent(c);
    });
  };

  useEffect(() => {
    loadAll()
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: "var(--cds-text-secondary)" }}>Loading team data...</div>
      </div>
    );
  }

  const data: TeamData = { users, deals, shareEvents, contentRequests, engagementEvents, content };

  if (currentUser.role === "SALES_EXEC") {
    return <MyPerformance data={data} />;
  }
  if (currentUser.role === "MARKETING_LEAD") {
    return <ContentPerformanceView data={data} onDataRefresh={() => loadAll().catch(console.error)} />;
  }
  return <TeamManagementView data={data} />;
}
