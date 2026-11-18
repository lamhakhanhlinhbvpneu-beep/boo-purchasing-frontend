import { useState } from "react";
import { Card, Form, Input, Button, Alert, Typography } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../auth";

// MH-01 · Đăng nhập (NFR-SEC-01)
export default function Login() {
  const { login, user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();

  const onFinish = async ({ username, password }) => {
    setBusy(true); setError(null);
    try { await login(username, password); nav(loc.state?.from || "/", { replace: true }); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  if (user) return <Navigate to="/" replace />;

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "linear-gradient(160deg,#CAE8DD 0%,#EAF6F1 55%,#F5F5F5 100%)" }}>
      <Card style={{ width: 400, boxShadow: "0 8px 28px rgba(20,20,20,.10)" }} styles={{ body: { padding: 32 } }}>
        <div style={{ textAlign: "center" }}>
          <img src="/boo-logo-black.png" alt="BOO" style={{ height: 40 }} />
          <Typography.Title level={4} style={{ margin: "16px 0 2px" }}>Hệ thống ERP · Module Mua hàng</Typography.Title>
          <Typography.Text type="secondary">Đăng nhập để tiếp tục</Typography.Text>
        </div>
        <Form form={form} layout="vertical" requiredMark onFinish={onFinish} style={{ marginTop: 24 }}>
          <Form.Item label="Tên đăng nhập" name="username" rules={[{ required: true, message: "Nhập tên đăng nhập" }]}>
            <Input prefix={<UserOutlined />} placeholder="Mã nhân sự, vd: annv" size="large" />
          </Form.Item>
          <Form.Item label="Mật khẩu" name="password" rules={[{ required: true, message: "Nhập mật khẩu" }]}>
            <Input.Password prefix={<LockOutlined />} size="large" />
          </Form.Item>
          {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
          <Button type="primary" htmlType="submit" block size="large" loading={busy}>Đăng nhập</Button>
        </Form>
        <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16, marginBottom: 0 }}>
          Để bảo mật, hệ thống tự đăng xuất sau 30 phút không thao tác.
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
