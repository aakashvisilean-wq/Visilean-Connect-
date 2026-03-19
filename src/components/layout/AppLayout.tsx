import { useState, useEffect, useRef, useMemo } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Layout, Menu, Avatar, Badge, Dropdown, Typography, Space, Button, Popover, List, Empty, Input, message,
} from "antd";
import {
  FolderOutlined, FundOutlined,
  TeamOutlined, BarChartOutlined, BellOutlined, UserOutlined,
  LogoutOutlined, SettingOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import { useAuthUser } from "../../lib/auth-context";
import { fetchNotifications } from "../../lib/api";
import { getInitials } from "../../lib/helpers";
import { VisiLeanMark, VisiLeanLogo } from "../VisiLeanLogo";
import type { MenuProps } from "antd";
import type { UserRole, Notification } from "../../types";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

// Role-based navigation configuration
const roleNavItems: Record<UserRole, { key: string; icon: React.ReactNode; label: string }[]> = {
  SALES_EXEC: [
    { key: "/deals", icon: <FundOutlined />, label: "Deals" },
    { key: "/content", icon: <FolderOutlined />, label: "Content Library" },
    { key: "/team", icon: <TeamOutlined />, label: "My Performance" },
    { key: "/analytics", icon: <BarChartOutlined />, label: "Analytics" },
    { key: "/settings", icon: <SettingOutlined />, label: "Settings" },
  ],
  SALES_MANAGER: [
    { key: "/deals", icon: <FundOutlined />, label: "Deals" },
    { key: "/content", icon: <FolderOutlined />, label: "Content Library" },
    { key: "/team", icon: <TeamOutlined />, label: "Team" },
    { key: "/analytics", icon: <BarChartOutlined />, label: "Analytics" },
    { key: "/settings", icon: <SettingOutlined />, label: "Settings" },
  ],
  MARKETING_LEAD: [
    { key: "/requests", icon: <InboxOutlined />, label: "Requests" },
    { key: "/content", icon: <FolderOutlined />, label: "Content Library" },
    { key: "/team", icon: <TeamOutlined />, label: "Content Performance" },
    { key: "/analytics", icon: <BarChartOutlined />, label: "Analytics" },
    { key: "/settings", icon: <SettingOutlined />, label: "Settings" },
  ],
  ADMIN: [
    { key: "/deals", icon: <FundOutlined />, label: "Deals" },
    { key: "/content", icon: <FolderOutlined />, label: "Content Library" },
    { key: "/team", icon: <TeamOutlined />, label: "Team" },
    { key: "/analytics", icon: <BarChartOutlined />, label: "Analytics" },
    { key: "/settings", icon: <SettingOutlined />, label: "Settings" },
  ],
};

const pageTitles: Record<string, string> = {
  "/deals": "Deals",
  "/content": "Content Library",
  "/requests": "Content Requests",
  "/team": "Team",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [userNotifications, setUserNotifications] = useState<Notification[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuthUser();

  const navItems = useMemo(() => roleNavItems[currentUser.role] || roleNavItems.SALES_EXEC, [currentUser.role]);

  // Fetch notifications from Supabase
  useEffect(() => {
    fetchNotifications(currentUser.id)
      .then(setUserNotifications)
      .catch((err) => {
        console.error("Failed to fetch notifications:", err);
      });
  }, [currentUser.id]);

  // Keyboard shortcuts: Ctrl+K focuses search, Escape closes popover
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") {
        setNotifOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const unreadCount = userNotifications.filter((n) => !n.read).length;

  const selectedKey =
    navItems.find((item) => location.pathname.startsWith(item.key))?.key ||
    navItems[0]?.key || "/deals";

  const currentPageTitle = pageTitles[selectedKey] || "VisiLean Connect";

  const handleGlobalSearch = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) {
      navigate(`/content?q=${encodeURIComponent(trimmed)}`);
      setGlobalSearch("");
    } else {
      message.info("Type a keyword to search content");
    }
  };

  const handleUserMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "logout") {
      logout();
      navigate("/login");
    } else if (key === "settings") {
      navigate("/settings");
    }
  };

  const userMenuItems: MenuProps["items"] = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: `${currentUser.name} (${currentUser.role.replace(/_/g, " ")})`,
      disabled: true,
    },
    { type: "divider" },
    { key: "settings", icon: <SettingOutlined />, label: "Settings" },
    { key: "logout", icon: <LogoutOutlined />, label: "Sign Out", danger: true },
  ];

  const notificationContent = (
    <div style={{ width: 340 }}>
      {userNotifications.length > 0 ? (
        <List
          size="small"
          dataSource={userNotifications.slice(0, 6)}
          renderItem={(item) => (
            <List.Item
              style={{
                cursor: item.link ? "pointer" : "default",
                background: item.read ? "transparent" : "var(--cds-blue-10)",
                padding: "12px 16px",
                borderBottom: "1px solid var(--cds-border-subtle)",
                margin: 0,
              }}
              onClick={() => {
                if (item.link) {
                  navigate(item.link);
                  setNotifOpen(false);
                }
              }}
            >
              <List.Item.Meta
                title={
                  <Text style={{ fontSize: 13, fontWeight: item.read ? 400 : 600 }}>
                    {item.title}
                  </Text>
                }
                description={
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {item.body.length > 80 ? `${item.body.slice(0, 80)}...` : item.body}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No notifications" />
      )}
    </div>
  );

  return (
    <Layout style={{ minHeight: "100vh" }}>
      {/* Side Navigation */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        theme="light"
        width={256}
        collapsedWidth={48}
        style={{
          background: "#ffffff",
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 102,
          borderRight: "1px solid var(--cds-border-subtle)",
          overflow: "hidden",
        }}
      >
        {/* Logo area */}
        <div
          style={{
            height: 48,
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            padding: collapsed ? 0 : "0 16px",
            borderBottom: "1px solid var(--cds-border-subtle)",
            flexShrink: 0,
            cursor: "pointer",
          }}
          onClick={() => navigate(navItems[0]?.key || "/deals")}
        >
          {collapsed ? (
            <VisiLeanMark size={32} />
          ) : (
            <VisiLeanLogo height={30} />
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={navItems}
          onClick={({ key }) => navigate(key)}
          style={{
            background: "transparent",
            borderRight: 0,
            paddingTop: 8,
            fontSize: 14,
          }}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 48 : 256, transition: "margin-left 0.15s" }}>
        {/* Header */}
        <Header
          style={{
            background: "#1A202C",
            padding: "0 20px",
            height: 48,
            lineHeight: "48px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 101,
            boxShadow: "0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)",
          }}
        >
          <Space size="middle" align="center">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ color: "#fff" }}
            />
            <Text style={{ color: "var(--cds-gray-40)", fontSize: 14 }}>
              {currentPageTitle}
            </Text>
          </Space>

          <Space size={8} align="center">
            <Input.Search
              ref={searchRef as React.Ref<any>}
              placeholder="Search content... (Ctrl+K)"
              allowClear
              style={{ width: 280 }}
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onSearch={handleGlobalSearch}
              enterButton={false}
            />

            <Popover
              content={notificationContent}
              title={
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
                  <Text strong style={{ fontSize: 14 }}>Notifications</Text>
                  {unreadCount > 0 && <Badge count={unreadCount} size="small" />}
                </div>
              }
              trigger="click"
              open={notifOpen}
              onOpenChange={setNotifOpen}
              placement="bottomRight"
            >
              <Badge count={unreadCount} size="small" offset={[-4, 4]}>
                <Button
                  type="text"
                  icon={<BellOutlined style={{ fontSize: 16, color: "#fff" }} />}
                  style={{ width: 32, height: 32 }}
                />
              </Badge>
            </Popover>
            <Dropdown
              menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
              trigger={["click"]}
            >
              <Avatar
                size={28}
                style={{
                  backgroundColor: "var(--cds-blue-60)",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {getInitials(currentUser.name)}
              </Avatar>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding: "16px 24px", minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
