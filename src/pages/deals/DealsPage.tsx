import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  Table, Tag, Card, Typography, Space, Input, Select, Button, Avatar,
  Tooltip, Row, Col, Badge, Empty, Divider, Modal, message,
  Popconfirm, Drawer, Form, DatePicker, Tabs, InputNumber, Spin,
} from "antd";
import {
  PlusOutlined, SearchOutlined, InfoCircleOutlined, ArrowLeftOutlined,
  ThunderboltOutlined, EyeOutlined, SendOutlined,
  MailOutlined, WhatsAppOutlined, CopyOutlined, DownloadOutlined,
  FormOutlined, ClockCircleOutlined, FundOutlined, ExclamationCircleOutlined,
  MessageOutlined, CalendarOutlined, WarningOutlined, UserOutlined,
  CheckCircleOutlined, SyncOutlined, EditOutlined,
  StarOutlined, StarFilled, HistoryOutlined, BulbOutlined, RocketOutlined,
  CheckOutlined, CloseOutlined, LoadingOutlined, SwapOutlined,
} from "@ant-design/icons";
import { useSearchParams } from "react-router-dom";
import { useAuthUser } from "../../lib/auth-context";
import * as api from "../../lib/api";
import {
  formatINR, tierLabel, tierColor, stageLabel, stageColor, getInitials,
  formatFileSize, formatBadgeColor, engagementStatus, requestStatusColor,
  formatDuration,
} from "../../lib/helpers";
import type {
  Deal, DealStage, ClientTier, Content, ContentType, ContentRequest,
  RequestStatus, StakeholderPersona, ProjectType, ShareEvent,
  EngagementEvent, RequestMessage, ApprovalStatus, User,
} from "../../types";
import type { ColumnsType } from "antd/es/table";

const { Title, Text, Paragraph } = Typography;

// ─── Favorites (localStorage) ───

function useFavorites() {
  const STORAGE_KEY = "visilean_favorites";
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  const toggle = useCallback((contentId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(contentId)
        ? prev.filter((id) => id !== contentId)
        : [...prev, contentId];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isFavorite = useCallback(
    (contentId: string) => favorites.includes(contentId),
    [favorites]
  );

  return { favorites, toggle, isFavorite };
}

// ─── New Deal Modal ───

function NewDealModal({
  open,
  onClose,
  onDealCreated,
}: {
  open: boolean;
  onClose: () => void;
  onDealCreated: (deal: Deal) => void;
}) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const stages: DealStage[] = [
    "PROSPECTING", "QUALIFICATION", "DISCOVERY", "PROPOSAL", "NEGOTIATION",
  ];
  const tiers: ClientTier[] = ["TIER_1", "TIER_2", "TIER_3"];
  const projectTypes: ProjectType[] = [
    "RESIDENTIAL", "COMMERCIAL", "INFRASTRUCTURE", "INDUSTRIAL", "MIXED_USE",
  ];

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const newDeal = await api.createDeal({
        name: values.name,
        client: values.client,
        tier: values.tier,
        stage: values.stage,
        projectType: values.projectType,
        value: values.value,
        ownerId: currentUser.id,
      });
      message.success(`Deal "${values.name}" created — pending approval`);
      form.resetFields();
      onDealCreated(newDeal);
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) return; // form validation
      message.error("Failed to create deal. Please try again.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Create New Deal"
      open={open}
      onCancel={() => { form.resetFields(); onClose(); }}
      onOk={handleSubmit}
      okText="Create Deal"
      confirmLoading={submitting}
      width={520}
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 16 }}>
        <Form.Item
          name="name"
          label="Deal Name"
          rules={[{ required: true, message: "Enter a deal name" }]}
        >
          <Input placeholder="e.g. L&T - Enterprise Rollout Phase 2" />
        </Form.Item>

        <Form.Item
          name="client"
          label="Client"
          rules={[{ required: true, message: "Enter client name" }]}
        >
          <Input placeholder="e.g. Larsen & Toubro" />
        </Form.Item>

        <Row gutter={12}>
          <Col span={8}>
            <Form.Item
              name="tier"
              label="Client Tier"
              rules={[{ required: true, message: "Select tier" }]}
            >
              <Select placeholder="Tier">
                {tiers.map((t) => (
                  <Select.Option key={t} value={t}>{tierLabel(t)}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="stage"
              label="Stage"
              rules={[{ required: true, message: "Select stage" }]}
            >
              <Select placeholder="Stage">
                {stages.map((s) => (
                  <Select.Option key={s} value={s}>{stageLabel(s)}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="projectType"
              label="Project Type"
              rules={[{ required: true, message: "Select type" }]}
            >
              <Select placeholder="Type">
                {projectTypes.map((p) => (
                  <Select.Option key={p} value={p}>{p.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="value" label="Deal Value (₹)">
          <InputNumber
            placeholder="e.g. 45000000"
            style={{ width: "100%" }}
            min={0}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
            parser={(v: string | undefined) => Number(v?.replace(/,/g, "")) as unknown as 0}
          />
        </Form.Item>

        <div style={{ padding: "8px 12px", background: "var(--cds-layer-01)", borderLeft: "3px solid var(--cds-support-warning)", fontSize: 12, color: "var(--cds-text-secondary)" }}>
          <WarningOutlined style={{ color: "var(--cds-support-warning)", marginRight: 6 }} />
          New deals require approval from a Sales Manager or Admin before content can be shared.
        </div>
      </Form>
    </Modal>
  );
}

// ─── Edit Deal Modal ───

function EditDealModal({
  deal,
  open,
  onClose,
  onDealUpdated,
}: {
  deal: Deal | null;
  open: boolean;
  onClose: () => void;
  onDealUpdated: (deal: Deal) => void;
}) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const stages: DealStage[] = [
    "PROSPECTING", "QUALIFICATION", "DISCOVERY", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST",
  ];
  const tiers: ClientTier[] = ["TIER_1", "TIER_2", "TIER_3"];
  const projectTypes: ProjectType[] = [
    "RESIDENTIAL", "COMMERCIAL", "INFRASTRUCTURE", "INDUSTRIAL", "MIXED_USE",
  ];

  useEffect(() => {
    if (deal && open) {
      form.setFieldsValue({
        name: deal.name,
        client: deal.client,
        tier: deal.tier,
        stage: deal.stage,
        projectType: deal.projectType,
        value: deal.value,
      });
    }
  }, [deal, open, form]);

  const handleSubmit = async () => {
    if (!deal) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const updated = await api.updateDeal(deal.id, values, currentUser.role);
      message.success(`Deal "${values.name}" updated successfully`);
      onDealUpdated(updated);
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) return;
      const errMsg = err instanceof Error ? err.message : "Failed to update deal";
      message.error(errMsg);
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!deal) return null;

  return (
    <Modal
      title="Edit Deal"
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      okText="Save Changes"
      confirmLoading={submitting}
      width={520}
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 16 }}>
        <Form.Item
          name="name"
          label="Deal Name"
          rules={[{ required: true, message: "Enter a deal name" }]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="client"
          label="Client"
          rules={[{ required: true, message: "Enter client name" }]}
        >
          <Input />
        </Form.Item>

        <Row gutter={12}>
          <Col span={8}>
            <Form.Item name="tier" label="Client Tier" rules={[{ required: true }]}>
              <Select>
                {tiers.map((t) => (
                  <Select.Option key={t} value={t}>{tierLabel(t)}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="stage" label="Stage" rules={[{ required: true }]}>
              <Select>
                {stages.map((s) => (
                  <Select.Option key={s} value={s}>{stageLabel(s)}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="projectType" label="Project Type" rules={[{ required: true }]}>
              <Select>
                {projectTypes.map((p) => (
                  <Select.Option key={p} value={p}>{p.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="value" label="Deal Value (₹)">
          <InputNumber
            style={{ width: "100%" }}
            min={0}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
            parser={(v: string | undefined) => Number(v?.replace(/,/g, "")) as unknown as 0}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// ─── Reassign Deal Modal ───

function ReassignDealModal({
  deal,
  open,
  onClose,
  onDealReassigned,
}: {
  deal: Deal | null;
  open: boolean;
  onClose: () => void;
  onDealReassigned: (deal: Deal) => void;
}) {
  const { currentUser } = useAuthUser();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (open) {
      setLoadingUsers(true);
      setSelectedUserId(null);
      api.fetchUsers().then((u) => {
        // Show only sales execs (not the current owner)
        const reps = u.filter(
          (usr) => usr.role === "SALES_EXEC" && usr.id !== deal?.ownerId
        );
        setUsers(reps);
      }).catch(console.error).finally(() => setLoadingUsers(false));
    }
  }, [open, deal?.ownerId]);

  const handleReassign = async () => {
    if (!deal || !selectedUserId) return;
    setSubmitting(true);
    try {
      const updated = await api.reassignDeal(deal.id, selectedUserId, currentUser.role);
      const newOwner = users.find((u) => u.id === selectedUserId);
      message.success(`Deal reassigned to ${newOwner?.name || "new owner"}`);
      onDealReassigned(updated);
      onClose();
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to reassign deal";
      message.error(errMsg);
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!deal) return null;

  const selectedUser = users.find((u) => u.id === selectedUserId);

  return (
    <Modal
      title={
        <Space>
          <SwapOutlined style={{ color: "var(--cds-blue-60)" }} />
          <span>Reassign Deal</span>
        </Space>
      }
      open={open}
      onCancel={onClose}
      onOk={handleReassign}
      okText="Reassign"
      okButtonProps={{ disabled: !selectedUserId }}
      confirmLoading={submitting}
      width={480}
    >
      <div style={{ marginBottom: 16, padding: "12px 16px", background: "var(--cds-layer-01)", borderRadius: 8 }}>
        <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block", marginBottom: 4 }}>
          Deal
        </Text>
        <Text strong>{deal.name}</Text>
        <div style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 2 }}>
          {deal.client} · {formatINR(deal.value || 0)}
        </div>
        <div style={{ marginTop: 8 }}>
          <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block", marginBottom: 4 }}>
            Current Owner
          </Text>
          <Space>
            <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
              {deal.owner ? getInitials(deal.owner.name) : "?"}
            </Avatar>
            <Text>{deal.owner?.name || "Unknown"}</Text>
          </Space>
        </div>
      </div>

      <Form layout="vertical">
        <Form.Item label="New Owner" required>
          {loadingUsers ? (
            <Spin size="small" />
          ) : (
            <Select
              placeholder="Select a sales rep..."
              value={selectedUserId}
              onChange={(v) => setSelectedUserId(v)}
              style={{ width: "100%" }}
              showSearch
              optionFilterProp="label"
            >
              {users.map((u) => (
                <Select.Option key={u.id} value={u.id} label={u.name}>
                  <Space>
                    <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
                      {getInitials(u.name)}
                    </Avatar>
                    <div>
                      <div style={{ fontWeight: 500 }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>{u.email}</div>
                    </div>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          )}
        </Form.Item>
      </Form>

      {selectedUser && (
        <div style={{ padding: "8px 12px", background: "var(--cds-layer-01)", borderLeft: "3px solid var(--cds-blue-60)", fontSize: 12, color: "var(--cds-text-secondary)" }}>
          <InfoCircleOutlined style={{ color: "var(--cds-blue-60)", marginRight: 6 }} />
          This deal will be moved from <strong>{deal.owner?.name}</strong>'s pipeline to <strong>{selectedUser.name}</strong>'s pipeline. All share history and content requests will be preserved.
        </div>
      )}
    </Modal>
  );
}

// ─── My Shares Drawer ───

function MySharesDrawer({
  open,
  onClose,
  shareEvents,
  engagementEvents,
}: {
  open: boolean;
  onClose: () => void;
  shareEvents: ShareEvent[];
  engagementEvents: EngagementEvent[];
}) {
  const { currentUser } = useAuthUser();
  const myShares = shareEvents.filter((s) => s.repId === currentUser.id);

  return (
    <Drawer
      title="My Share History"
      placement="right"
      width={520}
      open={open}
      onClose={onClose}
    >
      {myShares.length > 0 ? (
        myShares.map((share) => {
          const status = engagementStatus(share.totalViews, share.avgTimeSpent, share.downloaded);
          const shareEngagements = engagementEvents.filter((e) => e.shareId === share.id);

          return (
            <Card key={share.id} size="small" style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div>
                  <Text strong style={{ fontSize: 14 }}>{share.content?.name}</Text>
                  <div style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 2 }}>
                    Sent to <Text strong style={{ fontSize: 12 }}>{share.recipientName}</Text>
                    {share.recipientEmail && ` (${share.recipientEmail})`}
                  </div>
                </div>
                <Tag color={status.color}>{status.label}</Tag>
              </div>

              <Row gutter={16} style={{ marginBottom: 8 }}>
                <Col span={6}>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Channel</Text>
                  <Tag style={{ fontSize: 11 }}>{share.channel}</Tag>
                </Col>
                <Col span={6}>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Views</Text>
                  <Text strong>{share.totalViews} ({share.uniqueViewers} unique)</Text>
                </Col>
                <Col span={6}>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Avg. Time</Text>
                  <Text strong>{share.avgTimeSpent > 0 ? formatDuration(share.avgTimeSpent) : "—"}</Text>
                </Col>
                <Col span={6}>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Deal</Text>
                  <Text style={{ fontSize: 12 }}>{share.deal?.name?.split(" - ")[0] || "—"}</Text>
                </Col>
              </Row>

              {shareEngagements.length > 0 && (
                <div style={{ borderTop: "1px solid var(--cds-border-subtle)", paddingTop: 8 }}>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block", marginBottom: 4 }}>
                    Activity Timeline
                  </Text>
                  {shareEngagements.slice(0, 4).map((evt) => (
                    <div key={evt.id} style={{ fontSize: 11, color: "var(--cds-text-secondary)", padding: "2px 0" }}>
                      <Tag style={{ fontSize: 10 }}>{evt.type.replace(/_/g, " ")}</Tag>
                      {evt.device && <span>{evt.device}</span>}
                      {evt.location && <span> · {evt.location}</span>}
                      <span style={{ float: "right" }}>{new Date(evt.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  ))}
                  {shareEngagements.length > 4 && (
                    <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      +{shareEngagements.length - 4} more events
                    </Text>
                  )}
                </div>
              )}

              <div style={{ marginTop: 8, fontSize: 11, color: "var(--cds-text-secondary)" }}>
                Shared {new Date(share.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </div>
            </Card>
          );
        })
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="You haven't shared any content yet"
        />
      )}

      {myShares.length > 0 && (
        <div style={{ padding: "8px 0", fontSize: 12, color: "var(--cds-text-secondary)", borderTop: "1px solid var(--cds-border-subtle)" }}>
          {myShares.length} total shares · {myShares.filter((s) => s.totalViews > 0).length} opened · {myShares.filter((s) => s.downloaded).length} downloaded
        </div>
      )}
    </Drawer>
  );
}

// ─── Preview Modal (F6: Download wired) ───

function PreviewModal({
  item,
  open,
  onClose,
}: {
  item: Content | null;
  open: boolean;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);

  if (!item) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const url = await api.getDownloadUrl(item.fileUrl);
      const a = document.createElement("a");
      a.href = url;
      a.download = item.name;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      message.success("Download started");
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Download failed";
      message.error(errMsg);
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      title={item.name}
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>Cancel</Button>,
        <Button
          key="download"
          icon={downloading ? <LoadingOutlined /> : <DownloadOutlined />}
          onClick={handleDownload}
          loading={downloading}
        >
          Download
        </Button>,
        <Button key="share" type="primary" icon={<SendOutlined />} onClick={() => {
          message.success("Share link copied");
          onClose();
        }}>
          Share
        </Button>,
      ]}
      width={640}
    >
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        {item.thumbnailUrl ? (
          <img
            src={item.thumbnailUrl}
            alt={item.name}
            style={{ maxWidth: "100%", maxHeight: 300 }}
          />
        ) : (
          <div
            style={{
              height: 200,
              background: "var(--cds-layer-01)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Tag
              style={{
                color: "#fff",
                backgroundColor: formatBadgeColor(item.format),
                border: "none",
                fontSize: 24,
                padding: "8px 20px",
              }}
            >
              {item.format}
            </Tag>
          </div>
        )}
      </div>
      <Paragraph>{item.description}</Paragraph>
      <Space wrap>
        <Tag>{item.contentType.replace(/_/g, " ")}</Tag>
        <Tag>{formatFileSize(item.fileSize)}</Tag>
        {item.tiers.map((t) => (
          <Tag key={t} color={tierColor(t)}>{t.replace("TIER_", "Tier ")}</Tag>
        ))}
        {item.personas.map((p) => (
          <Tag key={p}>{p.replace(/_/g, " ")}</Tag>
        ))}
      </Space>
      {item.tags && item.tags.length > 0 && (
        <div style={{ marginTop: 12 }}>
          {item.tags.map((tag) => (
            <Tag key={tag.id} color="blue">{tag.key}: {tag.value}</Tag>
          ))}
        </div>
      )}
    </Modal>
  );
}

// ─── Content Actions (F1: Share wired) ───

function ContentActions({
  item,
  deal,
  onPreview,
  onShareCreated,
}: {
  item: Content;
  deal: Deal;
  onPreview: () => void;
  onShareCreated?: () => void;
}) {
  const { currentUser } = useAuthUser();
  const [sharing, setSharing] = useState(false);
  const isApproved = deal.approvalStatus === "APPROVED";

  const handleShare = async (channel: "EMAIL" | "WHATSAPP" | "COPY_LINK") => {
    if (!isApproved) {
      message.warning("Cannot share content for deals pending approval");
      return;
    }
    setSharing(true);
    try {
      const shareEvent = await api.createShareEvent({
        contentId: item.id,
        dealId: deal.id,
        repId: currentUser.id,
        channel,
        recipientName: deal.client,
      });

      if (channel === "COPY_LINK") {
        await navigator.clipboard.writeText(shareEvent.trackedUrl);
        message.success("Tracked link copied to clipboard");
      } else if (channel === "EMAIL") {
        window.open(`mailto:?subject=${encodeURIComponent(item.name)}&body=${encodeURIComponent(`Check out this: ${shareEvent.trackedUrl}`)}`);
        message.success("Email draft opened with tracked link");
      } else if (channel === "WHATSAPP") {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${item.name}: ${shareEvent.trackedUrl}`)}`);
        message.success("WhatsApp opened with tracked link");
      }
      onShareCreated?.();
    } catch (err) {
      message.error("Failed to create share link");
      console.error(err);
    } finally {
      setSharing(false);
    }
  };

  return (
    <Space size={12}>
      <Tooltip title="Preview">
        <Button type="text" size="small" icon={<EyeOutlined />} onClick={onPreview} aria-label="Preview content" style={{ color: "var(--cds-icon-secondary)" }} />
      </Tooltip>
      <Tooltip title={!isApproved ? "Deal must be approved first" : "Share via Email"}>
        <Popconfirm title="Share via Email?" description={`Send "${item.name}" to ${deal.client}?`} onConfirm={() => handleShare("EMAIL")} okText="Send" icon={<ExclamationCircleOutlined style={{ color: "var(--cds-blue-60)" }} />} disabled={!isApproved || sharing}>
          <Button type="text" size="small" icon={<MailOutlined />} aria-label="Share via email" style={{ color: isApproved ? "var(--cds-icon-secondary)" : "var(--cds-gray-40)" }} disabled={!isApproved || sharing} loading={sharing} />
        </Popconfirm>
      </Tooltip>
      <Tooltip title={!isApproved ? "Deal must be approved first" : "Share via WhatsApp"}>
        <Popconfirm title="Share via WhatsApp?" description={`Send "${item.name}" to ${deal.client}?`} onConfirm={() => handleShare("WHATSAPP")} okText="Send" icon={<ExclamationCircleOutlined style={{ color: "var(--cds-blue-60)" }} />} disabled={!isApproved || sharing}>
          <Button type="text" size="small" icon={<WhatsAppOutlined />} aria-label="Share via WhatsApp" style={{ color: isApproved ? "var(--cds-icon-secondary)" : "var(--cds-gray-40)" }} disabled={!isApproved || sharing} />
        </Popconfirm>
      </Tooltip>
      <Tooltip title={!isApproved ? "Deal must be approved first" : "Copy shareable link"}>
        <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => handleShare("COPY_LINK")} aria-label="Copy shareable link" style={{ color: isApproved ? "var(--cds-icon-secondary)" : "var(--cds-gray-40)" }} disabled={!isApproved || sharing} />
      </Tooltip>
    </Space>
  );
}

// ─── Request Helpers ───

const { TextArea } = Input;

const statusIcon: Record<RequestStatus, React.ReactNode> = {
  SUBMITTED: <SendOutlined />,
  ACKNOWLEDGED: <CheckCircleOutlined />,
  IN_PROGRESS: <SyncOutlined spin />,
  REVIEW: <ClockCircleOutlined />,
  DELIVERED: <CheckCircleOutlined style={{ color: "var(--cds-support-success)" }} />,
  CLOSED: <CheckCircleOutlined />,
};

const statusLabel: Record<RequestStatus, string> = {
  SUBMITTED: "New",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
};

function formatRelativeDate(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatMsgTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
  const time = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 0) return time;
  if (diffDays === 1) return `Yesterday ${time}`;
  return `${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} ${time}`;
}

// ─── New Request Form (deal-scoped) ───

function NewRequestForm({ deal, onClose, onRequestCreated }: { deal: Deal; onClose: () => void; onRequestCreated?: () => void }) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const contentTypes: ContentType[] = [
    "CASE_STUDY", "BROCHURE", "PROPOSAL_TEMPLATE", "PRESENTATION",
    "VIDEO", "WHITEPAPER", "DATASHEET", "TESTIMONIAL", "PRICING", "DEMO", "OTHER",
  ];
  const personas: StakeholderPersona[] = [
    "C_LEVEL", "VP_DIRECTOR", "PROJECT_MANAGER", "SITE_ENGINEER", "PROCUREMENT", "IT_ADMIN",
  ];

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await api.createContentRequest({
        dealId: deal.id,
        requesterId: currentUser.id,
        contentType: values.contentType,
        description: values.description,
        targetPersona: values.targetPersona,
        deadline: values.deadline.toISOString(),
      });
      message.success(`Request created for "${deal.name}"`);
      form.resetFields();
      onRequestCreated?.();
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) return;
      message.error("Failed to create request");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Deal context banner */}
      <div
        style={{
          padding: "10px 12px",
          background: "var(--cds-layer-01)",
          borderLeft: "3px solid var(--cds-blue-60)",
          marginBottom: 16,
        }}
      >
        <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500 }}>
          Requesting for
        </Text>
        <div style={{ fontWeight: 600, fontSize: 13 }}>{deal.name}</div>
        <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>
          {deal.client} · {tierLabel(deal.tier)} · {stageLabel(deal.stage)}
        </Text>
      </div>

      <Form form={form} layout="vertical" requiredMark="optional" size="middle">
        <Form.Item
          name="contentType"
          label="Content Type"
          rules={[{ required: true, message: "Select content type" }]}
        >
          <Select placeholder="What type of content do you need?">
            {contentTypes.map((t) => (
              <Select.Option key={t} value={t}>{t.replace(/_/g, " ")}</Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="targetPersona" label="Target Persona">
              <Select placeholder="Who is this for?" allowClear>
                {personas.map((p) => (
                  <Select.Option key={p} value={p}>{p.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="deadline"
              label="Deadline"
              rules={[{ required: true, message: "Set a deadline" }]}
            >
              <DatePicker style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="description"
          label="Description"
          rules={[{ required: true, message: "Describe what you need" }]}
        >
          <TextArea
            rows={3}
            placeholder="What content do you need? How will it be used? Any specific requirements..."
            maxLength={1000}
            showCount
          />
        </Form.Item>

        <Form.Item name="notes" label="Additional Notes">
          <TextArea
            rows={2}
            placeholder="Reference links, competitor examples, or context for marketing..."
            maxLength={500}
          />
        </Form.Item>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" icon={<SendOutlined />} onClick={handleSubmit} loading={submitting}>
            Submit Request
          </Button>
        </div>
      </Form>
    </div>
  );
}

// ─── Request Chat View (F4: Send Message wired) ───

function RequestChat({
  request,
  onBack,
}: {
  request: ContentRequest;
  onBack: () => void;
}) {
  const { currentUser } = useAuthUser();
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<RequestMessage[]>(request.messages || []);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Fetch messages from Supabase on mount
  useEffect(() => {
    api.fetchMessages(request.id).then((msgs) => {
      setMessages(msgs);
    }).catch(console.error);
  }, [request.id]);

  const isOverdue =
    new Date(request.deadline) < new Date() &&
    request.status !== "DELIVERED" &&
    request.status !== "CLOSED";

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async () => {
    if (!msgText.trim() || sending) return;
    const text = msgText;
    setMsgText(""); // optimistic clear

    setSending(true);
    try {
      const newMsg = await api.sendMessage({
        requestId: request.id,
        authorId: currentUser.id,
        body: text,
      });
      setMessages((prev) => [...prev, newMsg]);
    } catch (err) {
      // Restore text on failure
      setMsgText(text);
      message.error("Failed to send message");
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Header */}
      <div style={{ flexShrink: 0, borderBottom: "1px solid var(--cds-border-subtle)" }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={onBack}
          style={{ color: "var(--cds-link-primary)", padding: "4px 0", marginBottom: 4 }}
        >
          Back to requests
        </Button>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Text strong style={{ fontSize: 14 }}>
                {request.contentType.replace(/_/g, " ")}
              </Text>
              <Tag color={requestStatusColor(request.status)} style={{ fontSize: 11 }}>
                {statusIcon[request.status]} {statusLabel[request.status]}
              </Tag>
              {isOverdue && <Tag color="error" style={{ fontSize: 10 }}>OVERDUE</Tag>}
            </div>
          </div>
        </div>

        {/* Meta row */}
        <div style={{ display: "flex", gap: 20, paddingBottom: 12, flexWrap: "wrap" }}>
          <MetaPill label="Assignee" value={request.assignee?.name || "Unassigned"} avatar={request.assignee?.name} muted={!request.assignee} />
          <MetaPill label="Persona" value={request.targetPersona?.replace(/_/g, " ") || "—"} icon={<UserOutlined />} />
          <MetaPill
            label="Deadline"
            value={new Date(request.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            icon={<CalendarOutlined />}
            danger={isOverdue}
          />
        </div>
      </div>

      {/* Description */}
      <div style={{ padding: "10px 0", borderBottom: "1px solid var(--cds-border-subtle)", flexShrink: 0 }}>
        <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500 }}>
          Description
        </Text>
        <Paragraph style={{ margin: "4px 0 0", fontSize: 13 }}>
          {request.description}
        </Paragraph>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
        {/* Creation event */}
        <div style={{ textAlign: "center", margin: "8px 0 16px" }}>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", background: "var(--cds-layer-01)", padding: "2px 10px" }}>
            Request created · {formatRelativeDate(request.createdAt)}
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
                    <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)" }}>{formatMsgTime(msg.createdAt)}</Text>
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
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No messages yet" />
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div style={{ flexShrink: 0, borderTop: "1px solid var(--cds-border-subtle)", paddingTop: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <TextArea
            placeholder="Type a message..."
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
    </div>
  );
}

// ─── Meta Pill ───

function MetaPill({
  label, value, avatar, icon, danger, muted,
}: {
  label: string; value: string; avatar?: string; icon?: React.ReactNode; danger?: boolean; muted?: boolean;
}) {
  return (
    <div>
      <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500, display: "block" }}>
        {label}
      </Text>
      <Space size={4}>
        {avatar && (
          <Avatar size={14} style={{ backgroundColor: muted ? "var(--cds-gray-40)" : "var(--cds-blue-60)", fontSize: 7 }}>
            {getInitials(avatar)}
          </Avatar>
        )}
        {icon && <span style={{ fontSize: 11, color: danger ? "var(--cds-support-error)" : "var(--cds-text-secondary)" }}>{icon}</span>}
        <Text style={{ fontSize: 12, fontWeight: 500, color: danger ? "var(--cds-support-error)" : muted ? "var(--cds-text-secondary)" : "var(--cds-text-primary)" }}>
          {value}
        </Text>
      </Space>
    </div>
  );
}

// ─── Deal Requests Drawer ───

type RequestTab = "all" | "pending" | "delivered";

const requestTabDefs: { key: RequestTab; label: string; filter: (r: ContentRequest) => boolean }[] = [
  { key: "all", label: "All", filter: () => true },
  { key: "pending", label: "Pending", filter: (r) => !["DELIVERED", "CLOSED"].includes(r.status) },
  { key: "delivered", label: "Delivered", filter: (r) => ["DELIVERED", "CLOSED"].includes(r.status) },
];

function RequestListCard({
  req,
  onClick,
}: {
  req: ContentRequest;
  onClick: () => void;
}) {
  const isOverdue =
    new Date(req.deadline) < new Date() &&
    req.status !== "DELIVERED" &&
    req.status !== "CLOSED";

  return (
    <div
      onClick={onClick}
      style={{
        padding: "12px",
        cursor: "pointer",
        borderBottom: "1px solid var(--cds-border-subtle)",
        transition: "background 0.15s",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = "var(--cds-background-hover)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <Tag color={requestStatusColor(req.status)} style={{ fontSize: 11 }}>
          {statusIcon[req.status]} {statusLabel[req.status]}
        </Tag>
        <Space size={4}>
          {isOverdue && <Tag color="error" style={{ fontSize: 10 }}>OVERDUE</Tag>}
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
            {formatRelativeDate(req.createdAt)}
          </Text>
        </Space>
      </div>

      <Text strong style={{ fontSize: 13, display: "block", marginBottom: 2 }}>
        {req.contentType.replace(/_/g, " ")}
      </Text>

      <Paragraph ellipsis={{ rows: 1 }} style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: "0 0 6px" }}>
        {req.description}
      </Paragraph>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Space size={4}>
          <Avatar size={16} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 8 }}>
            {getInitials(req.requester?.name || "")}
          </Avatar>
          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>{req.requester?.name}</Text>
        </Space>
        <Space size={8}>
          {req.messages && req.messages.length > 0 && (
            <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
              <MessageOutlined /> {req.messages.length}
            </Text>
          )}
          <Text style={{ fontSize: 11, color: isOverdue ? "var(--cds-support-error)" : "var(--cds-text-secondary)" }}>
            <CalendarOutlined /> {new Date(req.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </Text>
        </Space>
      </div>
    </div>
  );
}

function DealRequestsDrawer({
  deal,
  open,
  onClose,
  contentRequests,
  onRequestCreated,
}: {
  deal: Deal;
  open: boolean;
  onClose: () => void;
  contentRequests: ContentRequest[];
  onRequestCreated?: () => void;
}) {
  const [view, setView] = useState<"list" | "chat" | "new">("list");
  const [selectedRequest, setSelectedRequest] = useState<ContentRequest | null>(null);
  const [activeTab, setActiveTab] = useState<RequestTab>("all");

  const dealRequests = useMemo(
    () => contentRequests.filter((r) => r.dealId === deal.id),
    [deal.id, contentRequests]
  );

  const filteredRequests = useMemo(
    () => dealRequests.filter(requestTabDefs.find((t) => t.key === activeTab)!.filter),
    [dealRequests, activeTab]
  );

  // Reset view when drawer opens/closes
  useEffect(() => {
    if (open) {
      setView("list");
      setSelectedRequest(null);
      setActiveTab("all");
    }
  }, [open]);

  const handleOpenChat = (req: ContentRequest) => {
    setSelectedRequest(req);
    setView("chat");
  };

  const drawerTitle = view === "list"
    ? `Requests · ${deal.name}`
    : view === "new"
      ? "New Content Request"
      : null;

  const tabItems = requestTabDefs.map((tab) => {
    const count = dealRequests.filter(tab.filter).length;
    return {
      key: tab.key,
      label: (
        <Space size={4}>
          {tab.label}
          <Badge
            count={count}
            showZero
            size="small"
            style={{ backgroundColor: count > 0 ? "var(--cds-blue-60)" : "var(--cds-gray-40)", fontSize: 10 }}
          />
        </Space>
      ),
    };
  });

  return (
    <Drawer
      title={drawerTitle}
      placement="right"
      width={480}
      open={open}
      onClose={onClose}
      styles={{ body: { padding: view === "chat" ? "12px 16px" : 0, display: "flex", flexDirection: "column", height: "100%" } }}
      extra={
        view === "list" ? (
          <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setView("new")}>
            New Request
          </Button>
        ) : undefined
      }
    >
      {view === "list" && (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
          {/* Tabs */}
          <div style={{ padding: "0 16px", borderBottom: "1px solid var(--cds-border-subtle)", flexShrink: 0 }}>
            <Tabs
              activeKey={activeTab}
              onChange={(key) => setActiveTab(key as RequestTab)}
              items={tabItems}
              size="small"
              style={{ marginBottom: 0 }}
            />
          </div>

          {/* Request cards */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {filteredRequests.length > 0 ? (
              filteredRequests.map((req) => (
                <RequestListCard key={req.id} req={req} onClick={() => handleOpenChat(req)} />
              ))
            ) : (
              <div style={{ textAlign: "center", padding: "48px 16px" }}>
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    activeTab === "all"
                      ? "No requests for this deal yet"
                      : `No ${activeTab} requests`
                  }
                >
                  {activeTab === "all" && (
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setView("new")}>
                      Create First Request
                    </Button>
                  )}
                </Empty>
              </div>
            )}
          </div>

          {/* Summary */}
          <div
            style={{
              padding: "8px 16px",
              borderTop: "1px solid var(--cds-border-subtle)",
              background: "var(--cds-layer-01)",
              flexShrink: 0,
              fontSize: 11,
              color: "var(--cds-text-secondary)",
            }}
          >
            {filteredRequests.length} request{filteredRequests.length !== 1 ? "s" : ""}
            {activeTab === "all" && dealRequests.some((r) => !["DELIVERED", "CLOSED"].includes(r.status) && new Date(r.deadline) < new Date()) &&
              ` · ${dealRequests.filter((r) => !["DELIVERED", "CLOSED"].includes(r.status) && new Date(r.deadline) < new Date()).length} overdue`
            }
          </div>
        </div>
      )}

      {view === "chat" && selectedRequest && (
        <RequestChat
          request={selectedRequest}
          onBack={() => { setView("list"); setSelectedRequest(null); }}
        />
      )}

      {view === "new" && (
        <div style={{ padding: 16 }}>
          <NewRequestForm
            deal={deal}
            onClose={() => setView("list")}
            onRequestCreated={onRequestCreated}
          />
        </div>
      )}
    </Drawer>
  );
}

// ─── Approval Status Badge ───

function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  if (status === "APPROVED") return null;
  if (status === "PENDING_APPROVAL") {
    return <Tag color="warning" icon={<ClockCircleOutlined />} style={{ fontSize: 11 }}>Pending Approval</Tag>;
  }
  return <Tag color="error" icon={<CloseOutlined />} style={{ fontSize: 11 }}>Rejected</Tag>;
}

// ─── Deal Drilldown (contextual content search) ───

function DealDrilldown({
  deal,
  onBack,
  allContent,
  shareEvents,
  contentRequests,
  engagementEvents,
  onDealUpdated,
  onDataRefresh,
}: {
  deal: Deal;
  onBack: () => void;
  allContent: Content[];
  shareEvents: ShareEvent[];
  contentRequests: ContentRequest[];
  engagementEvents: EngagementEvent[];
  onDealUpdated: (deal: Deal) => void;
  onDataRefresh: () => void;
}) {
  const { currentUser } = useAuthUser();
  const [previewItem, setPreviewItem] = useState<Content | null>(null);
  const [requestsDrawerOpen, setRequestsDrawerOpen] = useState(false);
  const [editDealOpen, setEditDealOpen] = useState(false);
  const [mySharesOpen, setMySharesOpen] = useState(false);
  const { isFavorite, toggle: toggleFavorite } = useFavorites();
  const canEdit = currentUser.role === "SALES_MANAGER" || currentUser.role === "ADMIN";

  // Escape key: close preview → close drawers/modals → go back
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewItem) { setPreviewItem(null); return; }
        if (editDealOpen) { setEditDealOpen(false); return; }
        if (mySharesOpen) { setMySharesOpen(false); return; }
        if (requestsDrawerOpen) { setRequestsDrawerOpen(false); return; }
        onBack();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [previewItem, requestsDrawerOpen, editDealOpen, mySharesOpen, onBack]);

  const dealRequestCount = contentRequests.filter((r) => r.dealId === deal.id).length;
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);

  // ── Recently Shared: content already sent for THIS deal ──
  const dealShares = useMemo(
    () => shareEvents.filter((s) => s.dealId === deal.id),
    [deal.id, shareEvents]
  );
  const recentlySharedIds = useMemo(
    () => new Set(dealShares.map((s) => s.contentId)),
    [dealShares]
  );
  const recentlyShared = useMemo(
    () => dealShares
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((s) => ({ share: s, content: allContent.find((c) => c.id === s.contentId)! }))
      .filter((r) => r.content),
    [dealShares, allContent]
  );

  // ── Smart Suggestions: content NOT shared, ranked by deal context match ──
  const suggestions = useMemo(() => {
    if (!showSuggestions) return [];
    return allContent
      .filter((item) => !recentlySharedIds.has(item.id))
      .map((item) => {
        const reasons: string[] = [];
        let score = 0;
        if (item.tiers.includes(deal.tier)) { reasons.push("Tier match"); score += 3; }
        if (item.stages.includes(deal.stage)) { reasons.push("Stage match"); score += 3; }
        if (item.tags?.some((t) => t.value.toLowerCase().includes(deal.projectType.toLowerCase().replace(/_/g, " ").split(" ")[0]))) {
          reasons.push("Project fit"); score += 2;
        }
        if (item.name.toLowerCase().includes(deal.client.toLowerCase().split(" ")[0].toLowerCase()) ||
            item.description?.toLowerCase().includes(deal.client.toLowerCase().split(" ")[0].toLowerCase())) {
          reasons.push("Client relevant"); score += 2;
        }
        const daysOld = Math.floor((Date.now() - new Date(item.updatedAt).getTime()) / 86400000);
        if (daysOld < 30) { reasons.push("Recently updated"); score += 1; }
        if (reasons.length === 0) reasons.push("Available");
        return { item, reasons, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [showSuggestions, recentlySharedIds, deal, allContent]);

  const mySharesCount = shareEvents.filter((s) => s.repId === currentUser.id).length;

  const handleSuggestMe = () => {
    setSuggestLoading(true);
    setTimeout(() => {
      setShowSuggestions(true);
      setSuggestLoading(false);
    }, 800);
  };

  return (
    <div>
      {/* Back + Deal Context Header */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={onBack}
            style={{ padding: "4px 0", color: "var(--cds-link-primary)" }}
          >
            Back to Deals
          </Button>
          <Space>
            {canEdit && (
              <Button
                icon={<EditOutlined />}
                onClick={() => setEditDealOpen(true)}
              >
                Edit Deal
              </Button>
            )}
            <Badge count={mySharesCount} size="small" offset={[-4, 0]}>
              <Button
                icon={<HistoryOutlined />}
                onClick={() => setMySharesOpen(true)}
              >
                My Shares
              </Button>
            </Badge>
            <Badge count={dealRequestCount} size="small" offset={[-4, 0]}>
              <Button
                icon={<FormOutlined />}
                onClick={() => setRequestsDrawerOpen(true)}
              >
                My Requests
              </Button>
            </Badge>
          </Space>
        </div>

        <Card
          size="small"
          style={{
            background: deal.approvalStatus !== "APPROVED" ? "var(--cds-layer-01)" : "var(--cds-layer-01)",
            borderLeft: `3px solid ${deal.approvalStatus === "APPROVED" ? "var(--cds-blue-60)" : deal.approvalStatus === "REJECTED" ? "var(--cds-support-error)" : "var(--cds-support-warning)"}`,
            opacity: deal.approvalStatus !== "APPROVED" ? 0.85 : 1,
          }}
        >
          <Row gutter={24} align="middle">
            <Col flex="auto">
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <ThunderboltOutlined style={{ color: "var(--cds-blue-60)" }} />
                <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, fontWeight: 500 }}>
                  Deal Context
                </Text>
                <ApprovalBadge status={deal.approvalStatus} />
              </div>
              <Title level={5} style={{ margin: 0, marginBottom: 4 }}>{deal.name}</Title>
              <Text style={{ color: "var(--cds-text-secondary)" }}>{deal.client}</Text>
            </Col>
            <Col>
              <Space size={24}>
                <div style={{ textAlign: "center" }}>
                  <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", display: "block", textTransform: "uppercase", letterSpacing: 0.32 }}>Tier</Text>
                  <Tag color={tierColor(deal.tier)}>{deal.tier.replace("_", " ")}</Tag>
                </div>
                <div style={{ textAlign: "center" }}>
                  <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", display: "block", textTransform: "uppercase", letterSpacing: 0.32 }}>Stage</Text>
                  <Tag color={stageColor(deal.stage)}>{stageLabel(deal.stage)}</Tag>
                </div>
                <div style={{ textAlign: "center" }}>
                  <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", display: "block", textTransform: "uppercase", letterSpacing: 0.32 }}>Value</Text>
                  <Text strong>{formatINR(deal.value ?? 0)}</Text>
                </div>
                <div style={{ textAlign: "center" }}>
                  <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", display: "block", textTransform: "uppercase", letterSpacing: 0.32 }}>Owner</Text>
                  <Space size={4}>
                    <Avatar size={20} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 10 }}>
                      {deal.owner ? getInitials(deal.owner.name) : "?"}
                    </Avatar>
                    <Text style={{ fontSize: 13 }}>{deal.owner?.name}</Text>
                  </Space>
                </div>
              </Space>
            </Col>
          </Row>
        </Card>

        {/* Pending approval warning */}
        {deal.approvalStatus !== "APPROVED" && (
          <div style={{ padding: "8px 12px", background: "var(--cds-support-warning-subtle, #fff8e1)", borderLeft: "3px solid var(--cds-support-warning)", marginTop: 8, fontSize: 12 }}>
            <WarningOutlined style={{ color: "var(--cds-support-warning)", marginRight: 6 }} />
            This deal is <strong>{deal.approvalStatus === "PENDING_APPROVAL" ? "pending approval" : "rejected"}</strong>. Content sharing is disabled until a manager approves it.
          </div>
        )}
      </div>

      {/* Content Zones + sidebar */}
      <Row gutter={16}>
        <Col span={18}>
          {/* ── Zone 1: Recently Shared ── */}
          {recentlyShared.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <ClockCircleOutlined style={{ color: "var(--cds-blue-60)" }} />
                <Text strong style={{ fontSize: 13 }}>Recently Shared</Text>
                <Tag style={{ fontSize: 11 }}>{recentlyShared.length}</Tag>
              </div>
              {recentlyShared.map(({ share, content: item }) => {
                const status = engagementStatus(share.totalViews, share.avgTimeSpent, share.downloaded);
                return (
                  <Card key={share.id} hoverable size="small" style={{ marginBottom: 8, borderLeft: "3px solid var(--cds-blue-60)" }}>
                    <Row gutter={16} align="top">
                      <Col flex="56px">
                        {item.thumbnailUrl ? (
                          <img src={item.thumbnailUrl} alt="" style={{ width: 56, height: 72, objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: 56, height: 72, background: "var(--cds-layer-01)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Tag style={{ color: "#fff", backgroundColor: formatBadgeColor(item.format), border: "none", fontSize: 11 }}>{item.format}</Tag>
                          </div>
                        )}
                      </Col>
                      <Col flex="auto">
                        <Space size={8} style={{ marginBottom: 2 }}>
                          <Tag style={{ color: "#fff", backgroundColor: formatBadgeColor(item.format), border: "none", fontSize: 10, lineHeight: "16px" }}>{item.format}</Tag>
                          <Text style={{ color: "var(--cds-text-secondary)", fontSize: 12 }}>
                            {item.contentType.replace(/_/g, " ")} · {formatFileSize(item.fileSize)}
                          </Text>
                        </Space>
                        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{item.name}</div>
                        <Space size={8} wrap>
                          <Tag color={status.color} style={{ fontSize: 10 }}>{status.label}</Tag>
                          <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                            Sent to {share.recipientName} via {share.channel} · {new Date(share.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </Text>
                          {share.totalViews > 0 && (
                            <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                              {share.totalViews} views · {share.avgTimeSpent > 0 ? formatDuration(share.avgTimeSpent) : "—"} avg
                            </Text>
                          )}
                        </Space>
                      </Col>
                      <Col flex="160px" style={{ textAlign: "right" }}>
                        <Space size={4}>
                          <Tooltip title={isFavorite(item.id) ? "Remove from saved" : "Save for later"}>
                            <Button type="text" size="small" icon={isFavorite(item.id) ? <StarFilled style={{ color: "#faad14" }} /> : <StarOutlined />} onClick={() => toggleFavorite(item.id)} style={{ color: isFavorite(item.id) ? "#faad14" : "var(--cds-icon-secondary)" }} />
                          </Tooltip>
                          <ContentActions item={item} deal={deal} onPreview={() => setPreviewItem(item)} onShareCreated={onDataRefresh} />
                        </Space>
                      </Col>
                    </Row>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ── Zone 2: AI Suggestions ── */}
          {!showSuggestions ? (
            <div style={{ marginBottom: 20 }}>
              <Card
                style={{
                  background: "linear-gradient(135deg, #EBF8FF 0%, #F0FFF4 100%)",
                  border: "1px dashed var(--cds-blue-60)",
                  textAlign: "center",
                  padding: "8px 0",
                }}
              >
                <BulbOutlined style={{ fontSize: 28, color: "var(--cds-blue-60)", marginBottom: 8 }} />
                <div style={{ marginBottom: 4 }}>
                  <Text strong style={{ fontSize: 14 }}>Need the right content for this deal?</Text>
                </div>
                <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)", display: "block", marginBottom: 12 }}>
                  We'll scan the content library and suggest items matching {deal.client}'s tier, stage, and project type.
                </Text>
                <Button
                  type="primary"
                  icon={<RocketOutlined />}
                  onClick={handleSuggestMe}
                  loading={suggestLoading}
                  size="large"
                >
                  {suggestLoading ? "Scanning library..." : "Suggest Content for Me"}
                </Button>
              </Card>
            </div>
          ) : (
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <Space size={8}>
                  <RocketOutlined style={{ color: "var(--cds-support-success)" }} />
                  <Text strong style={{ fontSize: 13 }}>Suggested for This Deal</Text>
                  <Tag color="green" style={{ fontSize: 11 }}>{suggestions.length} found</Tag>
                </Space>
                <Button type="text" size="small" onClick={() => setShowSuggestions(false)} style={{ color: "var(--cds-text-secondary)", fontSize: 12 }}>
                  Hide suggestions
                </Button>
              </div>
              {suggestions.length > 0 ? (
                suggestions.map(({ item, reasons, score }) => (
                  <Card
                    key={item.id}
                    hoverable
                    size="small"
                    style={{
                      marginBottom: 8,
                      borderLeft: `3px solid ${score >= 5 ? "var(--cds-support-success)" : score >= 3 ? "var(--cds-support-warning)" : "var(--cds-gray-40)"}`,
                    }}
                  >
                    <Row gutter={16} align="top">
                      <Col flex="56px">
                        {item.thumbnailUrl ? (
                          <img src={item.thumbnailUrl} alt="" style={{ width: 56, height: 72, objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: 56, height: 72, background: "var(--cds-layer-01)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Tag style={{ color: "#fff", backgroundColor: formatBadgeColor(item.format), border: "none", fontSize: 11 }}>{item.format}</Tag>
                          </div>
                        )}
                      </Col>
                      <Col flex="auto">
                        <Space size={8} style={{ marginBottom: 2 }}>
                          <Tag style={{ color: "#fff", backgroundColor: formatBadgeColor(item.format), border: "none", fontSize: 10, lineHeight: "16px" }}>{item.format}</Tag>
                          <Text style={{ color: "var(--cds-text-secondary)", fontSize: 12 }}>
                            {item.contentType.replace(/_/g, " ")} · {formatFileSize(item.fileSize)}
                          </Text>
                        </Space>
                        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{item.name}</div>
                        <Paragraph type="secondary" ellipsis={{ rows: 1 }} style={{ fontSize: 12, margin: 0, marginBottom: 4 }}>
                          {item.description}
                        </Paragraph>
                        <Space size={4} wrap>
                          {reasons.map((r) => (
                            <Tag key={r} color={r === "Tier match" || r === "Stage match" ? "blue" : r === "Client relevant" ? "purple" : r === "Project fit" ? "cyan" : r === "Recently updated" ? "green" : "default"} style={{ fontSize: 10 }}>
                              {r}
                            </Tag>
                          ))}
                          {item.tiers.map((t) => (
                            <Tag key={t} color={tierColor(t)} style={{ fontSize: 10 }}>{t.replace("TIER_", "T")}</Tag>
                          ))}
                        </Space>
                      </Col>
                      <Col flex="160px" style={{ textAlign: "right" }}>
                        <Space size={4}>
                          <Tooltip title={isFavorite(item.id) ? "Remove from saved" : "Save for later"}>
                            <Button type="text" size="small" icon={isFavorite(item.id) ? <StarFilled style={{ color: "#faad14" }} /> : <StarOutlined />} onClick={() => toggleFavorite(item.id)} style={{ color: isFavorite(item.id) ? "#faad14" : "var(--cds-icon-secondary)" }} />
                          </Tooltip>
                          <ContentActions item={item} deal={deal} onPreview={() => setPreviewItem(item)} onShareCreated={onDataRefresh} />
                        </Space>
                      </Col>
                    </Row>
                  </Card>
                ))
              ) : (
                <Card>
                  <Empty description="All content has already been shared for this deal" image={Empty.PRESENTED_IMAGE_SIMPLE}>
                    <Button type="primary" icon={<FormOutlined />} onClick={() => setRequestsDrawerOpen(true)}>
                      Request New Content
                    </Button>
                  </Empty>
                </Card>
              )}
            </div>
          )}

        </Col>

        {/* Sidebar */}
        <Col span={6}>
          <Card
            size="small"
            title="Deal Summary"
            style={{ background: "var(--cds-layer-01)", marginBottom: 12 }}
          >
            <Space direction="vertical" style={{ width: "100%" }} size="small">
              <div>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32 }}>Project Type</Text>
                <div style={{ fontWeight: 600 }}>{deal.projectType.replace(/_/g, " ")}</div>
              </div>
              <div>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32 }}>Content Shared</Text>
                <div>{recentlyShared.length} items</div>
              </div>
              <Divider style={{ margin: "8px 0" }} />
              <div>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                  <ClockCircleOutlined /> Last updated
                </Text>
                <div style={{ fontSize: 12 }}>{new Date(deal.updatedAt).toLocaleDateString()}</div>
              </div>
            </Space>
          </Card>

          {/* Suggestion context card */}
          {showSuggestions && (
            <Card
              size="small"
              title={<Space size={4}><BulbOutlined style={{ color: "var(--cds-support-warning)" }} /><span>Match Criteria</span></Space>}
              style={{ background: "var(--cds-layer-01)", marginBottom: 12 }}
            >
              <Space direction="vertical" style={{ width: "100%" }} size={4}>
                <div>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32 }}>Tier</Text>
                  <div><Tag color={tierColor(deal.tier)} style={{ fontSize: 11 }}>{deal.tier.replace("_", " ")}</Tag></div>
                </div>
                <div>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32 }}>Stage</Text>
                  <div><Tag color={stageColor(deal.stage)} style={{ fontSize: 11 }}>{stageLabel(deal.stage)}</Tag></div>
                </div>
                <div>
                  <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32 }}>Client</Text>
                  <div style={{ fontSize: 12, fontWeight: 500 }}>{deal.client}</div>
                </div>
                <Divider style={{ margin: "6px 0" }} />
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>
                  Showing content not yet shared, ranked by context match.
                </Text>
              </Space>
            </Card>
          )}
        </Col>
      </Row>

      <PreviewModal
        item={previewItem}
        open={!!previewItem}
        onClose={() => setPreviewItem(null)}
      />

      <DealRequestsDrawer
        deal={deal}
        open={requestsDrawerOpen}
        onClose={() => setRequestsDrawerOpen(false)}
        contentRequests={contentRequests}
        onRequestCreated={onDataRefresh}
      />

      <EditDealModal
        deal={deal}
        open={editDealOpen}
        onClose={() => setEditDealOpen(false)}
        onDealUpdated={(updated) => {
          onDealUpdated(updated);
          setEditDealOpen(false);
        }}
      />

      <MySharesDrawer
        open={mySharesOpen}
        onClose={() => setMySharesOpen(false)}
        shareEvents={shareEvents}
        engagementEvents={engagementEvents}
      />
    </div>
  );
}

// ─── Deals Table (Master View) ───

export default function DealsPage() {
  const { currentUser } = useAuthUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<DealStage | null>(null);
  const [tierFilter, setTierFilter] = useState<ClientTier | null>(null);
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [reassignDeal, setReassignDeal] = useState<Deal | null>(null);

  // ── Async state from Supabase ──
  const [deals, setDeals] = useState<Deal[]>([]);
  const [allContent, setAllContent] = useState<Content[]>([]);
  const [shareEvents, setShareEvents] = useState<ShareEvent[]>([]);
  const [contentRequests, setContentRequests] = useState<ContentRequest[]>([]);
  const [engagementEvents, setEngagementEvents] = useState<EngagementEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [d, c, s, r, e] = await Promise.all([
        api.fetchDeals(currentUser.id, currentUser.role),
        api.fetchContent(),
        api.fetchShareEvents(),
        api.fetchContentRequests(),
        api.fetchEngagementEvents(),
      ]);
      setDeals(d);
      setAllContent(c);
      setShareEvents(s);
      setContentRequests(r);
      setEngagementEvents(e);
    } catch (err) {
      console.error("Failed to load deals data:", err);
      message.error("Failed to load data from server");
    } finally {
      setLoading(false);
    }
  }, [currentUser.id, currentUser.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // SALES_EXEC sees only own deals; SALES_MANAGER / ADMIN see all
  const visibleDeals = useMemo(() => {
    // Role filtering is done server-side in api.fetchDeals
    return deals;
  }, [deals]);

  const dealId = searchParams.get("deal");
  const selectedDeal = dealId ? visibleDeals.find((d) => d.id === dealId) ?? null : null;

  const selectDeal = useCallback((deal: Deal) => {
    setSearchParams({ deal: deal.id });
  }, [setSearchParams]);

  const clearDeal = useCallback(() => {
    setSearchParams({});
  }, [setSearchParams]);

  const filtered = useMemo(() => {
    return visibleDeals.filter((d) => {
      if (search) {
        const q = search.toLowerCase();
        if (!d.name.toLowerCase().includes(q) && !d.client.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (stageFilter && d.stage !== stageFilter) return false;
      if (tierFilter && d.tier !== tierFilter) return false;
      return true;
    });
  }, [visibleDeals, search, stageFilter, tierFilter]);

  const handleDealCreated = (deal: Deal) => {
    setDeals((prev) => [deal, ...prev]);
  };

  const handleDealUpdated = (updated: Deal) => {
    setDeals((prev) => prev.map((d) => d.id === updated.id ? updated : d));
  };

  // Approval handlers (for managers/admins)
  const handleApprove = async (dealId: string) => {
    try {
      const updated = await api.approveDeal(dealId, currentUser.id);
      handleDealUpdated(updated);
      message.success("Deal approved");
    } catch (err) {
      message.error("Failed to approve deal");
      console.error(err);
    }
  };

  const handleReject = async (dealId: string) => {
    try {
      const updated = await api.rejectDeal(dealId, currentUser.id);
      handleDealUpdated(updated);
      message.warning("Deal rejected");
    } catch (err) {
      message.error("Failed to reject deal");
      console.error(err);
    }
  };

  // ── Loading state ──
  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: "var(--cds-text-secondary)" }}>Loading deals...</div>
      </div>
    );
  }

  // ── Drilldown mode ──
  if (selectedDeal) {
    return (
      <DealDrilldown
        deal={selectedDeal}
        onBack={clearDeal}
        allContent={allContent}
        shareEvents={shareEvents}
        contentRequests={contentRequests}
        engagementEvents={engagementEvents}
        onDealUpdated={handleDealUpdated}
        onDataRefresh={loadData}
      />
    );
  }

  const canApprove = currentUser.role === "SALES_MANAGER" || currentUser.role === "ADMIN";

  // ── Master table ──
  const columns: ColumnsType<Deal> = [
    {
      title: "Deal",
      dataIndex: "name",
      key: "name",
      render: (name: string, record) => (
        <div style={{ opacity: record.approvalStatus !== "APPROVED" ? 0.6 : 1 }}>
          <div style={{ fontWeight: 600, color: "var(--cds-link-primary)", cursor: "pointer" }}>{name}</div>
          <div style={{ color: "var(--cds-text-secondary)", fontSize: 12 }}>{record.client}</div>
        </div>
      ),
    },
    {
      title: "Status",
      key: "approval",
      width: 160,
      render: (_, record) => <ApprovalBadge status={record.approvalStatus} />,
    },
    {
      title: "Tier",
      dataIndex: "tier",
      key: "tier",
      render: (tier) => <Tag color={tierColor(tier)}>{tierLabel(tier)}</Tag>,
    },
    {
      title: "Stage",
      dataIndex: "stage",
      key: "stage",
      render: (stage) => <Tag color={stageColor(stage)}>{stageLabel(stage)}</Tag>,
    },
    {
      title: "Value",
      dataIndex: "value",
      key: "value",
      render: (v) => (v ? <Text strong>{formatINR(v)}</Text> : "—"),
      sorter: (a, b) => (a.value || 0) - (b.value || 0),
    },
    {
      title: "Owner",
      dataIndex: "owner",
      key: "owner",
      render: (owner) =>
        owner ? (
          <Space>
            <Avatar size="small" style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
              {getInitials(owner.name)}
            </Avatar>
            {owner.name}
          </Space>
        ) : (
          "—"
        ),
    },
    {
      title: (
        <Tooltip title="Number of content items shared with this deal's contacts">
          <Space size={4}>Shares <InfoCircleOutlined style={{ fontSize: 12 }} /></Space>
        </Tooltip>
      ),
      key: "shares",
      render: (_, record) => {
        const count = shareEvents.filter((s) => s.dealId === record.id).length;
        return count > 0 ? <Tag color="blue">{count} shared</Tag> : <Tag>None</Tag>;
      },
    },
    ...(canApprove ? [{
      title: "Actions",
      key: "actions",
      width: 160,
      render: (_: unknown, record: Deal) => (
        <Space size={4}>
          {record.approvalStatus === "PENDING_APPROVAL" && (
            <>
              <Tooltip title="Approve deal">
                <Button type="text" size="small" icon={<CheckOutlined style={{ color: "var(--cds-support-success)" }} />} onClick={(e) => { e.stopPropagation(); handleApprove(record.id); }} />
              </Tooltip>
              <Tooltip title="Reject deal">
                <Button type="text" size="small" icon={<CloseOutlined style={{ color: "var(--cds-support-error)" }} />} onClick={(e) => { e.stopPropagation(); handleReject(record.id); }} />
              </Tooltip>
            </>
          )}
          <Tooltip title="Reassign to another rep">
            <Button type="text" size="small" icon={<SwapOutlined style={{ color: "var(--cds-blue-60)" }} />} onClick={(e) => { e.stopPropagation(); setReassignDeal(record); }} />
          </Tooltip>
        </Space>
      ),
    }] : []),
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <FundOutlined />
          <Title level={4} style={{ margin: 0 }}>Deals</Title>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setNewDealOpen(true)}>New Deal</Button>
      </div>

      {/* Filters bar */}
      <Card
        size="small"
        style={{
          marginBottom: 16,
          background: "var(--cds-layer-01)",
        }}
      >
        <Space wrap>
          <Input
            placeholder="Search deals..."
            prefix={<SearchOutlined />}
            style={{ width: 280 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
          />
          <Select
            placeholder="Stage"
            allowClear
            style={{ width: 160 }}
            value={stageFilter}
            onChange={(v) => setStageFilter(v ?? null)}
          >
            {(["PROSPECTING", "QUALIFICATION", "DISCOVERY", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as DealStage[]).map(
              (s) => (
                <Select.Option key={s} value={s}>
                  {stageLabel(s)}
                </Select.Option>
              )
            )}
          </Select>
          <Select
            placeholder="Tier"
            allowClear
            style={{ width: 150 }}
            value={tierFilter}
            onChange={(v) => setTierFilter(v ?? null)}
          >
            <Select.Option value="TIER_1">Tier 1 · Enterprise</Select.Option>
            <Select.Option value="TIER_2">Tier 2 · Mid-Market</Select.Option>
            <Select.Option value="TIER_3">Tier 3 · SMB</Select.Option>
          </Select>
          {(search || stageFilter || tierFilter) && (
            <Button
              type="text"
              size="small"
              onClick={() => { setSearch(""); setStageFilter(null); setTierFilter(null); }}
              style={{ color: "var(--cds-link-primary)", fontSize: 12 }}
            >
              Clear filters ({[search, stageFilter, tierFilter].filter(Boolean).length})
            </Button>
          )}
        </Space>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} deals` }}
          size="middle"
          locale={{ emptyText: "No deals match your filters" }}
          onRow={(record) => ({
            onClick: () => selectDeal(record),
            style: {
              cursor: "pointer",
              opacity: record.approvalStatus !== "APPROVED" ? 0.7 : 1,
              background: record.approvalStatus === "PENDING_APPROVAL" ? "var(--cds-layer-01)" : undefined,
            },
          })}
        />
        <div style={{ padding: "8px 0", fontSize: 12, color: "var(--cds-text-secondary)" }}>
          {filtered.length} of {visibleDeals.length} deals{currentUser.role === "SALES_EXEC" ? " (my deals)" : ""} · Click a row to view contextual content
        </div>
      </Card>

      <NewDealModal open={newDealOpen} onClose={() => setNewDealOpen(false)} onDealCreated={handleDealCreated} />

      <ReassignDealModal
        deal={reassignDeal}
        open={!!reassignDeal}
        onClose={() => setReassignDeal(null)}
        onDealReassigned={(updated) => {
          handleDealUpdated(updated);
          setReassignDeal(null);
        }}
      />
    </div>
  );
}
