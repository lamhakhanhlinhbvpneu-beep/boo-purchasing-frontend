import { useState } from "react";
import { Layout, Menu, Breadcrumb, Dropdown, Avatar, Space, Tag } from "antd";
import {
  HomeOutlined, FileTextOutlined, MergeCellsOutlined, ShopOutlined, SendOutlined, DollarOutlined,
  AuditOutlined, ShoppingCartOutlined, InboxOutlined, SwapOutlined, BarChartOutlined,
  UserOutlined, LogoutOutlined, DownOutlined,
} from "@ant-design/icons";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { ROLES } from "../data/constants";
import { CrumbCtx } from "./ui";
import { COLORS } from "../theme";

const { Sider, Header, Content } = Layout;

const I = (key, label, icon) => ({ key, label: <Link to={key}>{label}</Link>, icon });
const G = (label, children) => ({ type: "group", label, children });

// Menu theo vai trò – khớp ma trận phân quyền (NFR-SEC-02, NFR-SEC-03).
export const MENUS = {
  [ROLES.BPYC]: [I("/", "Trang chủ", <HomeOutlined />), G("NHU CẦU", [I("/pr", "Yêu cầu mua hàng (PR)", <FileTextOutlined />)])],
  [ROLES.MUA]: [
    I("/", "Trang chủ", <HomeOutlined />),
    G("NHU CẦU", [I("/pr", "Yêu cầu mua hàng (PR)", <FileTextOutlined />), I("/consolidate", "Tổng hợp nhu cầu", <MergeCellsOutlined />)]),
    G("NCC VÀ BÁO GIÁ", [I("/suppliers", "Nhà cung cấp", <ShopOutlined />), I("/rfq", "Yêu cầu báo giá (RFQ)", <SendOutlined />), I("/quotes", "Báo giá", <DollarOutlined />)]),
    G("ĐỀ XUẤT", [I("/proposals", "Đề xuất mua hàng", <AuditOutlined />)]),
    G("ĐƠN MUA HÀNG", [I("/po", "Đơn mua hàng (PO)", <ShoppingCartOutlined />)]),
    G("BÁO CÁO", [I("/reports", "Báo cáo và thống kê", <BarChartOutlined />)]),
  ],
  [ROLES.QL]: [
    I("/", "Trang chủ", <HomeOutlined />),
    G("ĐỀ XUẤT", [I("/proposals", "Đề xuất mua hàng", <AuditOutlined />)]),
    G("BÁO CÁO", [I("/reports", "Báo cáo và thống kê", <BarChartOutlined />)]),
  ],
  [ROLES.KHO]: [
    I("/", "Trang chủ", <HomeOutlined />),
    G("ĐƠN MUA HÀNG", [I("/po", "PO cần nhận", <ShoppingCartOutlined />)]),
    G("NHẬN HÀNG", [I("/gr", "Phiếu nhận hàng", <InboxOutlined />), I("/returns", "Đổi trả / bổ sung", <SwapOutlined />)]),
  ],
};

function selectedKey(path) {
  const roots = ["/pr", "/consolidate", "/suppliers", "/rfq", "/quotes", "/proposals", "/po", "/gr", "/returns", "/reports"];
  return roots.find((r) => path === r || path.startsWith(r + "/")) || (path === "/" ? "/" : "");
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [crumbs, setCrumbs] = useState([]);
  const loc = useLocation();
  const nav = useNavigate();
  const initials = user.fullName.split(" ").slice(-1)[0][0];

  const userMenu = {
    items: [
      { key: "account", icon: <UserOutlined />, label: "Thông tin tài khoản" },
      { type: "divider" },
      { key: "logout", icon: <LogoutOutlined />, label: "Đăng xuất", danger: true },
    ],
    onClick: ({ key }) => {
      if (key === "account") nav("/account");
      else { logout(); nav("/login"); }
    },
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider width={232} style={{ position: "sticky", top: 0, height: "100vh", overflow: "auto" }}>
        <Link to="/" className="sider-brand"><img src="/boo-logo-white.png" alt="BOO" /><span className="module">Mua hàng</span></Link>
        <Menu theme="dark" mode="inline" selectedKeys={[selectedKey(loc.pathname)]} items={MENUS[user.role]} />
      </Sider>
      <Layout>
        <Header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #f0f0f0" }}>
          <Breadcrumb items={[{ title: <Link to="/">Trang chủ</Link> }, ...crumbs.map((c) => ({ title: c.to ? <Link to={c.to}>{c.t}</Link> : c.t ?? c }))]} />
          <Dropdown menu={userMenu} trigger={["click"]}>
            <Space style={{ cursor: "pointer" }}>
              <Avatar size={30} style={{ background: COLORS.mint, color: "#141414", fontWeight: 500 }}>{initials}</Avatar>
              <span style={{ fontWeight: 500 }}>{user.fullName}</span>
              <Tag style={{ marginInlineEnd: 0 }}>{user.role}</Tag>
              <DownOutlined style={{ fontSize: 11, color: "rgba(0,0,0,.45)" }} />
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ padding: 24 }}>
          <CrumbCtx.Provider value={setCrumbs}>
            <Outlet />
          </CrumbCtx.Provider>
        </Content>
      </Layout>
    </Layout>
  );
}
