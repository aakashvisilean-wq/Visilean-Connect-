import { useState, useMemo, useEffect } from "react";
import {
  Card, Row, Col, Table, Tag, Typography, Avatar, Space, Badge,
  Button, Tabs, Drawer, message, Spin,
} from "antd";
import {
  InboxOutlined, SendOutlined, ClockCircleOutlined, CheckCircleOutlined,
  SyncOutlined, CalendarOutlined,
} from "@ant-design/icons";
import * as api from "../../lib/api";
import { getInitials, requestStatusColor } from "../../lib/helpers";
import type { ContentRequest, RequestStatus } from "../../types";
import type { ColumnsType } from "antd/es/table";

const { Title, Text, Paragraph } = Typography;

const statusLabel: Record<RequestStatus, string> = {
  SUBMITTED: "New",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
};

const statusIcon: Record<RequestStatus, React.ReactNode> = {
  SUBMITTED: <SendOutlined />,
  ACKNOWLEDGED: <CheckCircleOutlined />,
  IN_PROGRESS: <SyncOutlined spin />,
  REVIEW: <ClockCircleOutlined />,
  DELIVERED: <CheckCircleOutlined style={{ color: "var(--cds-support-success)" }} />,
  CLOSED: <CheckCircleOutlined />,
};

export default function RequestsQueuePage() {
  const [activeTab, setActiveTab] = useState<string>("pending");
  const [selectedRequest, setSelectedRequest] = useState<ContentRequest | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // ── Async state from Supabase ──
  const [allRequests, setAllRequests] = useState<ContentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchContentRequests()
      .then(setAllRequests)
      .catch((err) => {
        console.error("Failed to load requests:", err);
        message.error("Failed to load content requests");
      })
      .finally(() => setLoading(false));
  }, []);

  const pendingRequests = allRequests.filter((r) => !["DELIVERED", "CLOSED"].includes(r.status));
  const deliveredRequests = allRequests.filter((r) => r.status === "DELIVERED" || r.status === "CLOSED");

  const tabItems = [
    { key: "pending", label: <Space size={4}>Pending <Badge count={pendingRequests.length} size="small" style={{ backgroundColor: "var(--cds-support-warning)" }} /></Space> },
    { key: "delivered", label: <Space size={4}>Delivered <Badge count={deliveredRequests.length} size="small" style={{ backgroundColor: "var(--cds-support-success)" }} /></Space> },
    { key: "all", label: <Space size={4}>All <Badge count={allRequests.length} size="small" /></Space> },
  ];

  const displayedRequests = useMemo(() => {
    if (activeTab === "pending") return pendingRequests;
    if (activeTab === "delivered") return deliveredRequests;
    return allRequests;
  }, [activeTab, pendingRequests, deliveredRequests, allRequests]);

  const handleOpenDetail = (req: ContentRequest) => {
    setSelectedRequest(req);
    setDrawerOpen(true);
  };

  const handleStatusChange = (_reqId: string, newStatus: RequestStatus) => {
    message.success(`Request updated to "${statusLabel[newStatus]}"`);
  };

  const columns: ColumnsType<ContentRequest> = [
    {
      title: "Status",
      key: "status",
      width: 130,
      render: (_, record) => (
        <Tag color={requestStatusColor(record.status)} style={{ fontSize: 11 }}>
          {statusIcon[record.status]} {statusLabel[record.status]}
        </Tag>
      ),
      filters: [
        { text: "New", value: "SUBMITTED" },
        { text: "In Progress", value: "IN_PROGRESS" },
        { text: "Review", value: "REVIEW" },
        { text: "Delivered", value: "DELIVERED" },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: "Content Type",
      key: "contentType",
      render: (_, record) => (
        <div>
          <Text strong>{record.contentType.replace(/_/g, " ")}</Text>
          <Paragraph ellipsis={{ rows: 1 }} style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: 0 }}>
            {record.description}
          </Paragraph>
        </div>
      ),
    },
    {
      title: "Requester",
      key: "requester",
      render: (_, record) => (
        <Space size={4}>
          <Avatar size={20} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 9 }}>
            {getInitials(record.requester?.name || "")}
          </Avatar>
          <Text style={{ fontSize: 12 }}>{record.requester?.name}</Text>
        </Space>
      ),
    },
    {
      title: "Deal",
      key: "deal",
      render: (_, record) => (
        <Text style={{ fontSize: 12 }}>{record.deal?.name}</Text>
      ),
    },
    {
      title: "Persona",
      key: "persona",
      render: (_, record) => (
        record.targetPersona
          ? <Tag style={{ fontSize: 10 }}>{record.targetPersona.replace(/_/g, " ")}</Tag>
          : <Text style={{ color: "var(--cds-text-secondary)" }}>—</Text>
      ),
    },
    {
      title: "Deadline",
      key: "deadline",
      render: (_, record) => {
        const isOverdue = new Date(record.deadline) < new Date() && !["DELIVERED", "CLOSED"].includes(record.status);
        return (
          <Text style={{ fontSize: 12, color: isOverdue ? "var(--cds-support-error)" : undefined, fontWeight: isOverdue ? 600 : 400 }}>
            <CalendarOutlined /> {new Date(record.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            {isOverdue && " OVERDUE"}
          </Text>
        );
      },
      sorter: (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
    },
    {
      title: "Messages",
      key: "messages",
      width: 80,
      render: (_, record) => (
        <Badge count={record.messages?.length || 0} showZero size="small" style={{ backgroundColor: (record.messages?.length || 0) > 0 ? "var(--cds-blue-60)" : "var(--cds-gray-40)" }} />
      ),
    },
  ];

  const isOverdue = (req: ContentRequest) =>
    new Date(req.deadline) < new Date() && !["DELIVERED", "CLOSED"].includes(req.status);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: "var(--cds-text-secondary)" }}>Loading requests...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <InboxOutlined />
          <Title level={4} style={{ margin: 0 }}>Content Requests</Title>
        </div>
        <Text style={{ color: "var(--cds-text-secondary)", fontSize: 12 }}>
          Inbound requests from sales team
        </Text>
      </div>

      {/* Summary cards */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small" style={{ borderTop: "3px solid var(--cds-support-warning)" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "var(--cds-support-warning)" }}>{pendingRequests.length}</div>
            <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>Pending</Text>
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ borderTop: "3px solid var(--cds-support-error)" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "var(--cds-support-error)" }}>
              {pendingRequests.filter(isOverdue).length}
            </div>
            <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>Overdue</Text>
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ borderTop: "3px solid var(--cds-blue-60)" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "var(--cds-blue-60)" }}>
              {allRequests.filter((r) => r.status === "IN_PROGRESS").length}
            </div>
            <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>In Progress</Text>
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ borderTop: "3px solid var(--cds-support-success)" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "var(--cds-support-success)" }}>{deliveredRequests.length}</div>
            <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>Delivered</Text>
          </Card>
        </Col>
      </Row>

      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} style={{ marginBottom: 0 }} />
        <Table
          columns={columns}
          dataSource={displayedRequests}
          rowKey="id"
          size="middle"
          pagination={{ pageSize: 10, showSizeChanger: false }}
          onRow={(record) => ({
            onClick: () => handleOpenDetail(record),
            style: { cursor: "pointer" },
          })}
          locale={{ emptyText: activeTab === "pending" ? "No pending requests" : "No requests found" }}
        />
      </Card>

      {/* Request Detail Drawer */}
      <Drawer
        title="Request Details"
        placement="right"
        width={480}
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedRequest(null); }}
      >
        {selectedRequest && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <Text strong style={{ fontSize: 16 }}>{selectedRequest.contentType.replace(/_/g, " ")}</Text>
                <Tag color={requestStatusColor(selectedRequest.status)} style={{ fontSize: 12 }}>
                  {statusIcon[selectedRequest.status]} {statusLabel[selectedRequest.status]}
                </Tag>
              </div>
              {isOverdue(selectedRequest) && (
                <Tag color="error" style={{ marginBottom: 8 }}>OVERDUE</Tag>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Description</Text>
              <Paragraph style={{ margin: "4px 0 0" }}>{selectedRequest.description}</Paragraph>
            </div>

            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Requester</Text>
                <Space size={4}>
                  <Avatar size={18} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 8 }}>
                    {getInitials(selectedRequest.requester?.name || "")}
                  </Avatar>
                  <Text>{selectedRequest.requester?.name}</Text>
                </Space>
              </Col>
              <Col span={12}>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Deal</Text>
                <Text>{selectedRequest.deal?.name}</Text>
              </Col>
            </Row>

            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Target Persona</Text>
                <Text>{selectedRequest.targetPersona?.replace(/_/g, " ") || "—"}</Text>
              </Col>
              <Col span={12}>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block" }}>Deadline</Text>
                <Text style={{ color: isOverdue(selectedRequest) ? "var(--cds-support-error)" : undefined }}>
                  {new Date(selectedRequest.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </Text>
              </Col>
            </Row>

            {/* Messages */}
            {selectedRequest.messages && selectedRequest.messages.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 11, color: "var(--cds-text-secondary)", textTransform: "uppercase", letterSpacing: 0.32, display: "block", marginBottom: 8 }}>
                  Conversation ({selectedRequest.messages.length})
                </Text>
                {selectedRequest.messages.map((msg) => (
                  <div key={msg.id} style={{ padding: "8px 12px", marginBottom: 8, background: "var(--cds-layer-01)", borderLeft: "2px solid var(--cds-blue-60)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <Text strong style={{ fontSize: 11 }}>{msg.author?.name}</Text>
                      <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)" }}>
                        {new Date(msg.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </Text>
                    </div>
                    <Text style={{ fontSize: 13 }}>{msg.body}</Text>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons for marketing */}
            {!["DELIVERED", "CLOSED"].includes(selectedRequest.status) && (
              <Space style={{ marginTop: 8 }}>
                {selectedRequest.status === "SUBMITTED" && (
                  <Button type="primary" onClick={() => handleStatusChange(selectedRequest.id, "IN_PROGRESS")}>
                    Start Working
                  </Button>
                )}
                {selectedRequest.status === "IN_PROGRESS" && (
                  <Button type="primary" onClick={() => handleStatusChange(selectedRequest.id, "DELIVERED")}>
                    Mark as Delivered
                  </Button>
                )}
                {selectedRequest.status === "REVIEW" && (
                  <Button type="primary" onClick={() => handleStatusChange(selectedRequest.id, "DELIVERED")}>
                    Deliver
                  </Button>
                )}
              </Space>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
