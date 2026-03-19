import { useState, useEffect } from "react";
import {
  Card, Typography, Descriptions, Tag, Switch, Divider, Avatar, Space,
  Form, Input, Button, message, Table, Modal, Select, Popconfirm, Alert,
} from "antd";
import {
  UserOutlined, MailOutlined, SettingOutlined, BellOutlined,
  LockOutlined, PlusOutlined, DeleteOutlined, KeyOutlined,
  TeamOutlined, SendOutlined,
} from "@ant-design/icons";
import { useAuthUser } from "../../lib/auth-context";
import * as api from "../../lib/api";
import { getInitials } from "../../lib/helpers";
import { sendWelcomeEmail, isEmailConfigured } from "../../lib/email";
import type { User, UserRole } from "../../types";

const { Title, Text } = Typography;

const roleLabel: Record<string, string> = {
  ADMIN: "Administrator",
  SALES_MANAGER: "Sales Manager",
  SALES_EXEC: "Sales Executive",
  MARKETING_LEAD: "Marketing Lead",
};

const roleColor: Record<string, string> = {
  ADMIN: "red",
  SALES_MANAGER: "blue",
  SALES_EXEC: "green",
  MARKETING_LEAD: "purple",
};

// ─────────────────────────────────────────────
// Change Password Section (all roles)
// ─────────────────────────────────────────────

function ChangePasswordCard() {
  const { changePassword } = useAuthUser();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: { currentPassword: string; newPassword: string }) => {
    setLoading(true);
    try {
      const success = await changePassword(values.currentPassword, values.newPassword);
      if (success) {
        message.success("Password changed successfully");
        form.resetFields();
      } else {
        message.error("Current password is incorrect");
      }
    } catch {
      message.error("Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      title={<Space><LockOutlined /> Change Password</Space>}
      style={{ marginBottom: 16 }}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ maxWidth: 400 }}
      >
        <Form.Item
          name="currentPassword"
          label="Current Password"
          rules={[{ required: true, message: "Please enter your current password" }]}
        >
          <Input.Password placeholder="Enter current password" />
        </Form.Item>

        <Form.Item
          name="newPassword"
          label="New Password"
          rules={[
            { required: true, message: "Please enter a new password" },
            { min: 6, message: "Password must be at least 6 characters" },
          ]}
        >
          <Input.Password placeholder="Enter new password" />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label="Confirm New Password"
          dependencies={["newPassword"]}
          rules={[
            { required: true, message: "Please confirm your new password" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue("newPassword") === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error("Passwords do not match"));
              },
            }),
          ]}
        >
          <Input.Password placeholder="Confirm new password" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0 }}>
          <Button type="primary" htmlType="submit" loading={loading}>
            Update Password
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}

// ─────────────────────────────────────────────
// Create User Modal (ADMIN only)
// ─────────────────────────────────────────────

function CreateUserModal({
  open,
  onClose,
  onCreated,
  allUsers,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (user: User) => void;
  allUsers: User[];
}) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>("SALES_EXEC");

  const managers = allUsers.filter(
    (u) => u.role === "SALES_MANAGER" || u.role === "ADMIN"
  );

  const handleSubmit = async (values: {
    name: string;
    email: string;
    role: UserRole;
    password: string;
    managerId?: string;
  }) => {
    setLoading(true);
    try {
      const user = await api.createUser(
        {
          name: values.name,
          email: values.email,
          role: values.role,
          password: values.password,
          managerId: values.managerId,
        },
        currentUser.role
      );

      // Automatically send welcome email with credentials
      const roleName = roleLabel[values.role] || values.role;
      const emailSent = await sendWelcomeEmail(
        values.email, values.name, values.password, roleName
      );

      if (emailSent) {
        message.success(
          `User "${user.name}" created and welcome email sent to ${user.email}`
        );
      } else {
        message.success(`User "${user.name}" created (${user.email})`);
        if (!isEmailConfigured) {
          message.warning(
            "Email service not configured. Please share credentials manually.",
            5
          );
        }
      }

      onCreated(user);
      form.resetFields();
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={<Space><PlusOutlined /> Create New User</Space>}
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ role: "SALES_EXEC" }}
      >
        <Form.Item
          name="name"
          label="Full Name"
          rules={[{ required: true, message: "Please enter the user's name" }]}
        >
          <Input prefix={<UserOutlined />} placeholder="e.g. Amit Verma" />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, message: "Please enter an email" },
            { type: "email", message: "Please enter a valid email" },
          ]}
        >
          <Input prefix={<MailOutlined />} placeholder="e.g. amit@visilean.com" />
        </Form.Item>

        <Form.Item
          name="role"
          label="Role"
          rules={[{ required: true }]}
        >
          <Select onChange={(val) => setSelectedRole(val)}>
            <Select.Option value="SALES_EXEC">Sales Executive</Select.Option>
            <Select.Option value="SALES_MANAGER">Sales Manager</Select.Option>
            <Select.Option value="MARKETING_LEAD">Marketing Lead</Select.Option>
            <Select.Option value="ADMIN">Administrator</Select.Option>
          </Select>
        </Form.Item>

        {selectedRole === "SALES_EXEC" && (
          <Form.Item
            name="managerId"
            label="Reports To (Manager)"
          >
            <Select allowClear placeholder="Select a manager">
              {managers.map((m) => (
                <Select.Option key={m.id} value={m.id}>
                  {m.name} — {roleLabel[m.role]}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        )}

        <Form.Item
          name="password"
          label="Initial Password"
          rules={[
            { required: true, message: "Please set an initial password" },
            { min: 6, message: "Password must be at least 6 characters" },
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Min 6 characters" />
        </Form.Item>

        <Alert
          type="info"
          showIcon
          icon={<SendOutlined />}
          message="A welcome email with login credentials will be sent automatically to the user."
          style={{ marginBottom: 16 }}
        />

        <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
          <Space>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SendOutlined />}>
              Create & Send Email
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Reset Password Modal (ADMIN only)
// ─────────────────────────────────────────────

function ResetPasswordModal({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: User | null;
}) {
  const { currentUser } = useAuthUser();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: { newPassword: string }) => {
    if (!user) return;
    setLoading(true);
    try {
      await api.resetUserPassword(user.id, values.newPassword, currentUser.role);
      message.success(`Password reset for ${user.name}`);
      form.resetFields();
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={<Space><KeyOutlined /> Reset Password — {user?.name}</Space>}
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          name="newPassword"
          label="New Password"
          rules={[
            { required: true, message: "Please enter a new password" },
            { min: 6, message: "Password must be at least 6 characters" },
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Min 6 characters" />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label="Confirm New Password"
          dependencies={["newPassword"]}
          rules={[
            { required: true, message: "Please confirm the password" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue("newPassword") === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error("Passwords do not match"));
              },
            }),
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Confirm password" />
        </Form.Item>

        <Alert
          type="warning"
          showIcon
          message={`Share the new password with ${user?.name}. They can change it from Settings.`}
          style={{ marginBottom: 16 }}
        />

        <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
          <Space>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={loading}>
              Reset Password
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// User Management Card (ADMIN only)
// ─────────────────────────────────────────────

function UserManagementCard() {
  const { currentUser } = useAuthUser();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [resetUser, setResetUser] = useState<User | null>(null);

  useEffect(() => {
    api.fetchUsers()
      .then(setAllUsers)
      .catch(() => message.error("Failed to load users"))
      .finally(() => setUsersLoading(false));
  }, []);

  const handleDelete = async (userId: string) => {
    try {
      await api.deleteUser(userId, currentUser.role);
      setAllUsers((prev) => prev.filter((u) => u.id !== userId));
      message.success("User deleted");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name: string) => (
        <Space>
          <Avatar size={28} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 11 }}>
            {getInitials(name)}
          </Avatar>
          <Text strong>{name}</Text>
        </Space>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: string) => (
        <Tag color={roleColor[role]}>{roleLabel[role] || role}</Tag>
      ),
    },
    {
      title: "Manager",
      dataIndex: "managerId",
      key: "managerId",
      render: (managerId: string | undefined) => {
        if (!managerId) return <Text type="secondary">—</Text>;
        const mgr = allUsers.find((u) => u.id === managerId);
        return mgr ? mgr.name : managerId;
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 180,
      render: (_: unknown, record: User) => (
        <Space size={4}>
          <Button
            size="small"
            icon={<KeyOutlined />}
            onClick={() => setResetUser(record)}
          >
            Reset Password
          </Button>
          {record.id !== currentUser.id && (
            <Popconfirm
              title={`Delete ${record.name}?`}
              description="This action cannot be undone."
              onConfirm={() => handleDelete(record.id)}
              okText="Delete"
              okButtonProps={{ danger: true }}
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <Card
        title={<Space><TeamOutlined /> User Management</Space>}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            Create User
          </Button>
        }
        style={{ marginBottom: 16 }}
      >
        <Table
          dataSource={allUsers}
          columns={columns}
          rowKey="id"
          loading={usersLoading}
          pagination={false}
          size="small"
        />
      </Card>

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(user) => setAllUsers((prev) => [...prev, user])}
        allUsers={allUsers}
      />

      <ResetPasswordModal
        open={!!resetUser}
        onClose={() => setResetUser(null)}
        user={resetUser}
      />
    </>
  );
}

// ─────────────────────────────────────────────
// Main Settings Page
// ─────────────────────────────────────────────

export default function SettingsPage() {
  const { currentUser } = useAuthUser();
  const isAdmin = currentUser.role === "ADMIN";

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
        <SettingOutlined />
        <Title level={4} style={{ margin: 0 }}>Settings</Title>
      </div>

      {/* Profile */}
      <Card title="Profile" style={{ marginBottom: 16 }}>
        <Space size={16} align="start">
          <Avatar size={64} style={{ backgroundColor: "var(--cds-blue-60)", fontSize: 24 }}>
            {getInitials(currentUser.name)}
          </Avatar>
          <Descriptions column={1} size="small">
            <Descriptions.Item label={<Space><UserOutlined /> Name</Space>}>
              <Text strong>{currentUser.name}</Text>
            </Descriptions.Item>
            <Descriptions.Item label={<Space><MailOutlined /> Email</Space>}>
              {currentUser.email}
            </Descriptions.Item>
            <Descriptions.Item label="Role">
              <Tag color={roleColor[currentUser.role]}>
                {roleLabel[currentUser.role] ?? currentUser.role}
              </Tag>
            </Descriptions.Item>
            {currentUser.managerId && (
              <Descriptions.Item label="Reports to">
                {currentUser.managerId}
              </Descriptions.Item>
            )}
          </Descriptions>
        </Space>
      </Card>

      {/* Change Password — available to all roles */}
      <ChangePasswordCard />

      {/* User Management — ADMIN only */}
      {isAdmin && <UserManagementCard />}

      {/* Notifications */}
      <Card title={<Space><BellOutlined /> Notification Preferences</Space>} style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
          <div>
            <Text strong>Email notifications</Text>
            <div><Text type="secondary" style={{ fontSize: 12 }}>Receive email alerts for content engagement</Text></div>
          </div>
          <Switch defaultChecked />
        </div>
        <Divider style={{ margin: "8px 0" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
          <div>
            <Text strong>Share opened alerts</Text>
            <div><Text type="secondary" style={{ fontSize: 12 }}>Get notified when a prospect opens shared content</Text></div>
          </div>
          <Switch defaultChecked />
        </div>
        <Divider style={{ margin: "8px 0" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
          <div>
            <Text strong>Request updates</Text>
            <div><Text type="secondary" style={{ fontSize: 12 }}>Notify when content requests change status</Text></div>
          </div>
          <Switch defaultChecked />
        </div>
        <Divider style={{ margin: "8px 0" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
          <div>
            <Text strong>Weekly digest</Text>
            <div><Text type="secondary" style={{ fontSize: 12 }}>Summary of team performance and content engagement</Text></div>
          </div>
          <Switch />
        </div>
      </Card>

      {/* App Info */}
      <Card title="About" size="small">
        <Descriptions column={1} size="small">
          <Descriptions.Item label="App">VisiLean Connect</Descriptions.Item>
          <Descriptions.Item label="Version">0.1.0</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}
