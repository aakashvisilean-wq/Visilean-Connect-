import { useState, useEffect } from "react";
import {
  Card, Row, Col, Tag, Typography, Input, Select, Button, Space, Tree,
  Badge, Tooltip, Segmented, Table, Avatar, Empty, message, Modal, Form,
  Upload, Spin, Drawer, Timeline, Divider,
} from "antd";
import {
  SearchOutlined, PlusOutlined, AppstoreOutlined, UnorderedListOutlined,
  FolderOutlined, FileOutlined, MailOutlined,
  CopyOutlined, DatabaseOutlined, InboxOutlined,
  EditOutlined, HistoryOutlined, UploadOutlined,
} from "@ant-design/icons";
import { useSearchParams } from "react-router-dom";
import { useAuthUser } from "../../lib/auth-context";
import * as api from "../../lib/api";
import {
  formatFileSize, formatBadgeColor, tierLabel, tierColor, getInitials,
} from "../../lib/helpers";
import type {
  Content, Folder, ShareEvent, ContentType, ContentFormat,
  ClientTier, StakeholderPersona, DealStage, ContentVersion,
} from "../../types";
import type { ColumnsType } from "antd/es/table";
import type { DataNode } from "antd/es/tree";
import type { UploadFile } from "antd/es/upload";

const { Title, Text, Paragraph } = Typography;
const { Dragger } = Upload;

function buildTreeData(folderList: Folder[]): DataNode[] {
  return folderList.map((f) => ({
    key: f.id,
    title: f.name,
    icon: <FolderOutlined />,
    children: f.children ? buildTreeData(f.children) : undefined,
  }));
}

// ─── Upload Content Modal (F5) ───

const FORMAT_MAP: Record<string, ContentFormat> = {
  pdf: "PDF",
  ppt: "PPT",
  pptx: "PPTX",
  doc: "DOC",
  docx: "DOCX",
  mp4: "MP4",
  mov: "MOV",
  png: "PNG",
  jpg: "PNG",
  jpeg: "PNG",
  svg: "SVG",
  zip: "ZIP",
};

function UploadContentModal({
  open,
  onClose,
  onUploaded,
  folders,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: (content: Content) => void;
  folders: Folder[];
}) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);

  const contentTypes: ContentType[] = [
    "CASE_STUDY", "BROCHURE", "PROPOSAL_TEMPLATE", "PRESENTATION",
    "VIDEO", "WHITEPAPER", "DATASHEET", "TESTIMONIAL", "PRICING", "DEMO", "OTHER",
  ];
  const tiers: ClientTier[] = ["TIER_1", "TIER_2", "TIER_3"];
  const personas: StakeholderPersona[] = [
    "C_LEVEL", "VP_DIRECTOR", "PROJECT_MANAGER", "SITE_ENGINEER", "PROCUREMENT", "IT_ADMIN",
  ];
  const stages: DealStage[] = [
    "PROSPECTING", "QUALIFICATION", "DISCOVERY", "PROPOSAL", "NEGOTIATION",
  ];

  // Flatten folders for select
  const flatFolders: { id: string; name: string }[] = [];
  const flatten = (list: Folder[], prefix = "") => {
    for (const f of list) {
      flatFolders.push({ id: f.id, name: prefix + f.name });
      if (f.children) flatten(f.children, prefix + f.name + " / ");
    }
  };
  flatten(folders);

  const handleUpload = async () => {
    try {
      const values = await form.validateFields();
      if (fileList.length === 0) {
        message.warning("Please select a file to upload");
        return;
      }
      const file = fileList[0].originFileObj as File;
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const format = FORMAT_MAP[ext] || "PDF";

      setUploading(true);
      const newContent = await api.uploadContent(file, {
        name: values.name,
        contentType: values.contentType,
        format,
        description: values.description,
        tiers: values.tiers || [],
        personas: values.personas || [],
        stages: values.stages || [],
        folderId: values.folderId,
        uploaderId: currentUser.id,
      });
      message.success(`"${values.name}" uploaded successfully`);
      onUploaded(newContent);
      form.resetFields();
      setFileList([]);
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) return;
      message.error("Upload failed. Please try again.");
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      title="Upload Content"
      open={open}
      onCancel={() => { form.resetFields(); setFileList([]); onClose(); }}
      onOk={handleUpload}
      okText="Upload"
      confirmLoading={uploading}
      width={560}
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 16 }}>
        <Form.Item label="File" required>
          <Dragger
            fileList={fileList}
            onChange={({ fileList: fl }) => {
              setFileList(fl.slice(-1)); // single file only
              if (fl.length > 0 && fl[0].originFileObj) {
                const name = fl[0].originFileObj.name.replace(/\.[^.]+$/, "").replace(/[_-]/g, " ");
                form.setFieldValue("name", name);
              }
            }}
            beforeUpload={() => false} // prevent auto upload
            maxCount={1}
            accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.mov,.png,.jpg,.jpeg,.svg,.zip"
          >
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p className="ant-upload-text">Click or drag file to upload</p>
            <p className="ant-upload-hint">PDF, PPT, DOC, MP4, PNG, JPG, SVG, ZIP — max 50MB</p>
          </Dragger>
        </Form.Item>

        <Form.Item
          name="name"
          label="Content Name"
          rules={[{ required: true, message: "Enter a name" }]}
        >
          <Input placeholder="e.g. L&T Case Study - Lean Planning ROI" />
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item
              name="contentType"
              label="Content Type"
              rules={[{ required: true, message: "Select type" }]}
            >
              <Select placeholder="Type">
                {contentTypes.map((t) => (
                  <Select.Option key={t} value={t}>{t.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="folderId" label="Folder">
              <Select placeholder="Select folder" allowClear>
                {flatFolders.map((f) => (
                  <Select.Option key={f.id} value={f.id}>{f.name}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={2} placeholder="Brief description of this content..." maxLength={500} />
        </Form.Item>

        <Row gutter={12}>
          <Col span={8}>
            <Form.Item name="tiers" label="Target Tiers">
              <Select mode="multiple" placeholder="Tiers" allowClear>
                {tiers.map((t) => (
                  <Select.Option key={t} value={t}>{tierLabel(t)}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="personas" label="Target Personas">
              <Select mode="multiple" placeholder="Personas" allowClear>
                {personas.map((p) => (
                  <Select.Option key={p} value={p}>{p.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="stages" label="Deal Stages">
              <Select mode="multiple" placeholder="Stages" allowClear>
                {stages.map((s) => (
                  <Select.Option key={s} value={s}>{s.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}

// ─── Edit Content Modal (F7: Content Tagging / Edit) ───

function EditContentModal({
  open,
  onClose,
  content,
  onUpdated,
  folders,
}: {
  open: boolean;
  onClose: () => void;
  content: Content | null;
  onUpdated: (updated: Content) => void;
  folders: Folder[];
}) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const contentTypes: ContentType[] = [
    "CASE_STUDY", "BROCHURE", "PROPOSAL_TEMPLATE", "PRESENTATION",
    "VIDEO", "WHITEPAPER", "DATASHEET", "TESTIMONIAL", "PRICING", "DEMO", "OTHER",
  ];
  const tiers: ClientTier[] = ["TIER_1", "TIER_2", "TIER_3"];
  const personas: StakeholderPersona[] = [
    "C_LEVEL", "VP_DIRECTOR", "PROJECT_MANAGER", "SITE_ENGINEER", "PROCUREMENT", "IT_ADMIN",
  ];
  const stages: DealStage[] = [
    "PROSPECTING", "QUALIFICATION", "DISCOVERY", "PROPOSAL", "NEGOTIATION",
  ];

  const flatFolders: { id: string; name: string }[] = [];
  const flatten = (list: Folder[], prefix = "") => {
    for (const f of list) {
      flatFolders.push({ id: f.id, name: prefix + f.name });
      if (f.children) flatten(f.children, prefix + f.name + " / ");
    }
  };
  flatten(folders);

  // Populate form when content changes
  useEffect(() => {
    if (content && open) {
      form.setFieldsValue({
        name: content.name,
        contentType: content.contentType,
        description: content.description || "",
        tiers: content.tiers,
        personas: content.personas,
        stages: content.stages,
        folderId: content.folderId,
      });
    }
  }, [content, open, form]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (!content) return;
      setSaving(true);
      const updated = await api.updateContent(content.id, {
        name: values.name,
        contentType: values.contentType,
        description: values.description,
        tiers: values.tiers || [],
        personas: values.personas || [],
        stages: values.stages || [],
        folderId: values.folderId || null,
      });
      message.success(`"${values.name}" updated`);
      onUpdated(updated);
      onClose();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "errorFields" in err) return;
      message.error("Failed to update content");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Edit Content"
      open={open}
      onCancel={onClose}
      onOk={handleSave}
      okText="Save Changes"
      confirmLoading={saving}
      width={560}
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 16 }}>
        <Form.Item
          name="name"
          label="Content Name"
          rules={[{ required: true, message: "Enter a name" }]}
        >
          <Input placeholder="e.g. L&T Case Study - Lean Planning ROI" />
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item
              name="contentType"
              label="Content Type"
              rules={[{ required: true, message: "Select type" }]}
            >
              <Select placeholder="Type">
                {contentTypes.map((t) => (
                  <Select.Option key={t} value={t}>{t.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="folderId" label="Folder">
              <Select placeholder="Select folder" allowClear>
                {flatFolders.map((f) => (
                  <Select.Option key={f.id} value={f.id}>{f.name}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={2} placeholder="Brief description of this content..." maxLength={500} />
        </Form.Item>

        <Divider style={{ margin: "12px 0" }} />
        <Text strong style={{ fontSize: 13, marginBottom: 8, display: "block" }}>Smart Tagging</Text>

        <Row gutter={12}>
          <Col span={8}>
            <Form.Item name="tiers" label="Target Tiers">
              <Select mode="multiple" placeholder="Tiers" allowClear>
                {tiers.map((t) => (
                  <Select.Option key={t} value={t}>{tierLabel(t)}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="personas" label="Target Personas">
              <Select mode="multiple" placeholder="Personas" allowClear>
                {personas.map((p) => (
                  <Select.Option key={p} value={p}>{p.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="stages" label="Deal Stages">
              <Select mode="multiple" placeholder="Stages" allowClear>
                {stages.map((s) => (
                  <Select.Option key={s} value={s}>{s.replace(/_/g, " ")}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}

// ─── Version History Drawer (F6: Content Versioning) ───

function VersionHistoryDrawer({
  open,
  onClose,
  content,
  onVersionCreated,
}: {
  open: boolean;
  onClose: () => void;
  content: Content | null;
  onVersionCreated: () => void;
}) {
  const { currentUser } = useAuthUser();
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (content && open) {
      setLoading(true);
      api.fetchContentVersions(content.id)
        .then(setVersions)
        .catch(console.error)
        .finally(() => setLoading(false));
      setFileList([]);
      setNotes("");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content?.id, open]);

  const handleUploadVersion = async () => {
    if (!content || fileList.length === 0) {
      message.warning("Please select a file");
      return;
    }
    const file = fileList[0].originFileObj as File;
    setUploading(true);
    try {
      const newVersion = await api.createContentVersion({
        contentId: content.id,
        file,
        notes: notes || undefined,
        uploaderId: currentUser.id,
      });
      setVersions((prev) => [newVersion, ...prev]);
      setFileList([]);
      setNotes("");
      onVersionCreated();
      message.success(`Version ${newVersion.version} uploaded`);
    } catch {
      message.error("Failed to upload new version");
    } finally {
      setUploading(false);
    }
  };

  if (!content) return null;

  return (
    <Drawer
      title={
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Version History</div>
          <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>{content.name}</Text>
        </div>
      }
      placement="right"
      width={440}
      open={open}
      onClose={onClose}
    >
      {/* Upload New Version */}
      <Card
        size="small"
        title={
          <Space size={4}>
            <UploadOutlined />
            <span>Upload New Version</span>
          </Space>
        }
        style={{ marginBottom: 16, borderColor: "var(--cds-blue-60)" }}
      >
        <Dragger
          fileList={fileList}
          onChange={({ fileList: fl }) => setFileList(fl.slice(-1))}
          beforeUpload={() => false}
          maxCount={1}
          accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.mov,.png,.jpg,.jpeg,.svg,.zip"
          style={{ marginBottom: 8 }}
        >
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p className="ant-upload-text" style={{ fontSize: 12 }}>Drop file or click to upload</p>
        </Dragger>
        <Input.TextArea
          placeholder="Version notes (optional) — e.g. Updated pricing table, added new slides..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          maxLength={200}
          style={{ marginBottom: 8 }}
        />
        <Button
          type="primary"
          icon={<UploadOutlined />}
          onClick={handleUploadVersion}
          loading={uploading}
          disabled={fileList.length === 0}
          block
        >
          Upload Version {versions.length > 0 ? versions[0].version + 1 : 2}
        </Button>
      </Card>

      {/* Version Timeline */}
      <div style={{ marginBottom: 8 }}>
        <Text strong style={{ fontSize: 13 }}>History</Text>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 24 }}><Spin /></div>
      ) : (
        <>
          {/* Current version (original) */}
          <Timeline
            items={[
              // Newer versions first
              ...versions.map((v) => ({
                color: "blue" as const,
                children: (
                  <div key={v.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Tag color="blue" style={{ fontSize: 11 }}>v{v.version}</Tag>
                      <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)" }}>
                        {new Date(v.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </Text>
                    </div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      <Text style={{ fontSize: 12 }}>{formatFileSize(v.fileSize)}</Text>
                    </div>
                    {v.notes && (
                      <Paragraph style={{ fontSize: 12, margin: "4px 0 0", color: "var(--cds-text-secondary)", fontStyle: "italic" }}>
                        "{v.notes}"
                      </Paragraph>
                    )}
                  </div>
                ),
              })),
              // Original version
              {
                color: "gray" as const,
                children: (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Tag style={{ fontSize: 11 }}>v1 · Original</Tag>
                      <Text style={{ fontSize: 10, color: "var(--cds-text-secondary)" }}>
                        {new Date(content.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </Text>
                    </div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      <Text style={{ fontSize: 12 }}>
                        {formatFileSize(content.fileSize)} · Uploaded by {content.uploader?.name || "Unknown"}
                      </Text>
                    </div>
                  </div>
                ),
              },
            ]}
          />

          {versions.length === 0 && (
            <div style={{ textAlign: "center", padding: "8px 0" }}>
              <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>
                No versions yet — this is the original upload
              </Text>
            </div>
          )}
        </>
      )}
    </Drawer>
  );
}

// ─── Content Card ───

function ContentCard({
  item,
  shareCount,
  onEdit,
  onVersions,
}: {
  item: Content;
  shareCount: number;
  onEdit: () => void;
  onVersions: () => void;
}) {
  return (
    <Card
      hoverable
      cover={
        item.thumbnailUrl ? (
          <img
            src={item.thumbnailUrl}
            alt={item.name}
            style={{ height: 160, objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              height: 160,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--cds-layer-01)",
            }}
          >
            <FileOutlined style={{ fontSize: 48, color: "var(--cds-gray-50)" }} />
          </div>
        )
      }
      actions={[
        <Tooltip title="Edit" key="edit"><EditOutlined onClick={(e) => { e.stopPropagation(); onEdit(); }} /></Tooltip>,
        <Tooltip title="Version History" key="versions"><HistoryOutlined onClick={(e) => { e.stopPropagation(); onVersions(); }} /></Tooltip>,
        <Tooltip title="Share via Email" key="email"><MailOutlined onClick={() => message.info("Open a deal to share content with tracked links")} /></Tooltip>,
        <Tooltip title="Copy shareable link" key="copy"><CopyOutlined onClick={() => message.info("Open a deal to share content with tracked links")} /></Tooltip>,
      ]}
    >
      <div style={{ minHeight: 100 }}>
        <Space style={{ marginBottom: 8 }}>
          <Tag
            style={{
              color: "#fff",
              backgroundColor: formatBadgeColor(item.format),
              border: "none",
            }}
          >
            {item.format}
          </Tag>
          {item.tiers.map((t) => (
            <Tag key={t} color={tierColor(t)} style={{ fontSize: 10 }}>
              {t.replace("TIER_", "T")}
            </Tag>
          ))}
        </Space>

        <Title level={5} style={{ margin: 0, fontSize: 14, lineHeight: "1.4" }}>
          {item.name}
        </Title>

        <Paragraph
          ellipsis={{ rows: 2 }}
          style={{ fontSize: 12, marginTop: 4, marginBottom: 8, color: "var(--cds-text-secondary)" }}
        >
          {item.description}
        </Paragraph>

        <Space size="small" style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>
          <span>{formatFileSize(item.fileSize)}</span>
          <span>·</span>
          <span>{shareCount} shares</span>
          {item.uploader && (
            <>
              <span>·</span>
              <Avatar size={16} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 10 }}>
                {getInitials(item.uploader.name)}
              </Avatar>
            </>
          )}
        </Space>
      </div>
    </Card>
  );
}

// ─── Content Library Page ───

export default function ContentLibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [contentTypeFilter, setContentTypeFilter] = useState<string | null>(null);
  const [formatFilter, setFormatFilter] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editContent, setEditContent] = useState<Content | null>(null);
  const [versionContent, setVersionContent] = useState<Content | null>(null);

  // ── Async state from Supabase ──
  const [contentList, setContentList] = useState<Content[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [shareEvents, setShareEvents] = useState<ShareEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.fetchContent(),
      api.fetchFolders(),
      api.fetchShareEvents(),
    ]).then(([c, f, s]) => {
      setContentList(c);
      setFolders(f);
      setShareEvents(s);
    }).catch((err) => {
      console.error("Failed to load content library:", err);
      message.error("Failed to load content library");
    }).finally(() => setLoading(false));
  }, []);

  // Hydrate search from URL query param (from global search)
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) {
      setSearch(q);
      setSearchParams({}, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = contentList.filter((c) => {
    if (selectedFolder && c.folderId !== selectedFolder) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (contentTypeFilter && c.contentType !== contentTypeFilter) return false;
    if (formatFilter && c.format !== formatFilter) return false;
    return true;
  });

  const getShareCount = (contentId: string) => shareEvents.filter((s) => s.contentId === contentId).length;

  const listColumns: ColumnsType<Content> = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name, record) => (
        <Space>
          <Tag
            style={{
              color: "#fff",
              backgroundColor: formatBadgeColor(record.format),
              border: "none",
              minWidth: 40,
              textAlign: "center",
            }}
          >
            {record.format}
          </Tag>
          <div>
            <div style={{ fontWeight: 600 }}>{name}</div>
            <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>
              {record.contentType.replace(/_/g, " ")}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Tiers",
      key: "tiers",
      render: (_, record) =>
        record.tiers.map((t) => (
          <Tag key={t} color={tierColor(t)} style={{ fontSize: 10 }}>
            {tierLabel(t)}
          </Tag>
        )),
    },
    {
      title: "Size",
      dataIndex: "fileSize",
      key: "size",
      render: formatFileSize,
      sorter: (a, b) => a.fileSize - b.fileSize,
    },
    {
      title: "Uploaded",
      dataIndex: "createdAt",
      key: "date",
      render: (d) => new Date(d).toLocaleDateString(),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: "Shares",
      key: "shares",
      render: (_, record) => {
        const count = getShareCount(record.id);
        return <Badge count={count} showZero color={count > 0 ? "blue" : "default"} />;
      },
    },
    {
      title: "",
      key: "actions",
      width: 100,
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="Edit">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={(e) => { e.stopPropagation(); setEditContent(record); }} />
          </Tooltip>
          <Tooltip title="Versions">
            <Button type="text" size="small" icon={<HistoryOutlined />} onClick={(e) => { e.stopPropagation(); setVersionContent(record); }} />
          </Tooltip>
        </Space>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0" }}>
        <Spin size="large" />
        <div style={{ marginTop: 16, color: "var(--cds-text-secondary)" }}>Loading content library...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <DatabaseOutlined />
          <Title level={4} style={{ margin: 0 }}>Content Library</Title>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setUploadOpen(true)}>Upload Content</Button>
      </div>

      <Row gutter={16}>
        {/* Folder tree sidebar */}
        <Col span={5}>
          <Card
            size="small"
            title="Folders"
            style={{
              height: "calc(100vh - 180px)",
              background: "var(--cds-layer-01)",
            }}
          >
            <div
              style={{
                padding: "6px 8px",
                cursor: "pointer",
                marginBottom: 8,
                background: !selectedFolder ? "var(--cds-blue-10)" : "transparent",
                borderLeft: !selectedFolder ? "3px solid var(--cds-blue-60)" : "3px solid transparent",
              }}
              onClick={() => setSelectedFolder(null)}
            >
              <Text strong={!selectedFolder}>All Files ({contentList.length})</Text>
            </div>
            <Tree
              showIcon
              treeData={buildTreeData(folders)}
              onSelect={(keys) =>
                setSelectedFolder(keys.length ? (keys[0] as string) : null)
              }
            />
          </Card>
        </Col>

        {/* Content area */}
        <Col span={19}>
          <Card
            size="small"
            style={{
              marginBottom: 16,
              background: "var(--cds-layer-01)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Space>
                <Input
                  placeholder="Search content..."
                  prefix={<SearchOutlined />}
                  style={{ width: 280 }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  allowClear
                />
                <Select
                  placeholder="Content type"
                  allowClear
                  style={{ width: 160 }}
                  value={contentTypeFilter}
                  onChange={(v) => setContentTypeFilter(v ?? null)}
                >
                  {["CASE_STUDY", "PRESENTATION", "VIDEO", "PRICING", "BROCHURE"].map((t) => (
                    <Select.Option key={t} value={t}>
                      {t.replace(/_/g, " ")}
                    </Select.Option>
                  ))}
                </Select>
                <Select
                  placeholder="Format"
                  allowClear
                  style={{ width: 120 }}
                  value={formatFilter}
                  onChange={(v) => setFormatFilter(v ?? null)}
                >
                  {["PDF", "PPTX", "MP4", "DOC"].map((f) => (
                    <Select.Option key={f} value={f}>{f}</Select.Option>
                  ))}
                </Select>
                {(search || contentTypeFilter || formatFilter || selectedFolder) && (
                  <Button
                    type="text"
                    size="small"
                    onClick={() => { setSearch(""); setContentTypeFilter(null); setFormatFilter(null); setSelectedFolder(null); }}
                    style={{ color: "var(--cds-blue-60)", fontSize: 12 }}
                  >
                    Clear all ({[search, contentTypeFilter, formatFilter, selectedFolder].filter(Boolean).length})
                  </Button>
                )}
              </Space>
              <Space>
                <Text style={{ fontSize: 12, color: "var(--cds-text-secondary)" }}>
                  {filtered.length} items
                </Text>
                <Segmented
                  options={[
                    { value: "grid", icon: <AppstoreOutlined /> },
                    { value: "list", icon: <UnorderedListOutlined /> },
                  ]}
                  value={viewMode}
                  onChange={(v) => setViewMode(v as "grid" | "list")}
                />
              </Space>
            </div>
          </Card>

          {viewMode === "grid" ? (
            <Row gutter={[16, 16]}>
              {filtered.map((item) => (
                <Col key={item.id} xs={24} sm={12} md={8} lg={6}>
                  <ContentCard
                    item={item}
                    shareCount={getShareCount(item.id)}
                    onEdit={() => setEditContent(item)}
                    onVersions={() => setVersionContent(item)}
                  />
                </Col>
              ))}
              {filtered.length === 0 && (
                <Col span={24}>
                  <Card>
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description="No content found. Try adjusting your filters."
                    />
                  </Card>
                </Col>
              )}
            </Row>
          ) : (
            <Card>
              <Table
                columns={listColumns}
                dataSource={filtered}
                rowKey="id"
                pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total, range) => `${range[0]}–${range[1]} of ${total}` }}
                size="middle"
              />
            </Card>
          )}
        </Col>
      </Row>

      <UploadContentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={(newContent) => setContentList((prev) => [newContent, ...prev])}
        folders={folders}
      />

      <EditContentModal
        open={!!editContent}
        onClose={() => setEditContent(null)}
        content={editContent}
        onUpdated={(updated) => {
          setContentList((prev) =>
            prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
          );
        }}
        folders={folders}
      />

      <VersionHistoryDrawer
        open={!!versionContent}
        onClose={() => setVersionContent(null)}
        content={versionContent}
        onVersionCreated={() => {
          // Refresh content list to get updated file info
          api.fetchContent().then(setContentList).catch(console.error);
        }}
      />
    </div>
  );
}
