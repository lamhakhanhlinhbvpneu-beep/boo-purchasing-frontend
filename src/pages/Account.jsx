import { Card, Col, Row, Form, Input, Alert, List, Avatar, Typography } from "antd";
import { CheckCircleFilled } from "@ant-design/icons";
import { useAuth } from "../auth";
import { ROLES } from "../data/constants";
import { PageHead } from "../components/ui";

// MH-26 · Thông tin tài khoản – chỉ xem; tài khoản do lõi ERP quản lý (NFR-SEC-02).
const PERMS = {
  [ROLES.BPYC]: ["Lập, sửa, gửi PR của bộ phận mình", "Tra cứu và theo dõi PR của bộ phận mình"],
  [ROLES.MUA]: ["Tra cứu PR của tất cả bộ phận, tổng hợp nhu cầu", "Quản lý NCC, RFQ, báo giá và lựa chọn NCC", "Lập, trình, điều chỉnh, hủy đề xuất mua hàng", "Tạo, sửa, phát hành và theo dõi PO", "Xem báo cáo và thống kê"],
  [ROLES.QL]: ["Phê duyệt / không phê duyệt đề xuất mua hàng (trừ đề xuất do mình lập)", "Xem báo cáo và thống kê"],
  [ROLES.KHO]: ["Xem PO cần nhận", "Ghi nhận nhận hàng và kiểm tra hàng", "Theo dõi đổi trả / bổ sung hàng"],
};

export default function Account() {
  const { user } = useAuth();
  return (
    <div className="page-stack">
      <PageHead title="Thông tin tài khoản" crumbs={["Thông tin tài khoản"]} />
      <Row gutter={16}>
        <Col span={14}>
          <Card title="Thông tin cá nhân">
            <div style={{ display: "flex", gap: 24 }}>
              <Avatar size={72} style={{ background: "#CAE8DD", color: "#141414", fontSize: 28, flex: "none" }}>{user.fullName.split(" ").slice(-1)[0][0]}</Avatar>
              <Form layout="vertical" style={{ flex: 1 }}>
                <Row gutter={16}>
                  <Col span={12}><Form.Item label="Họ tên"><Input value={user.fullName} disabled /></Form.Item></Col>
                  <Col span={12}><Form.Item label="Tên đăng nhập"><Input value={user.username} disabled /></Form.Item></Col>
                  <Col span={12}><Form.Item label="Email"><Input value={user.email} disabled /></Form.Item></Col>
                  <Col span={12}><Form.Item label="Bộ phận"><Input value={user.department} disabled /></Form.Item></Col>
                  <Col span={12}><Form.Item label="Vai trò" style={{ marginBottom: 0 }}><Input value={user.role} disabled /></Form.Item></Col>
                </Row>
              </Form>
            </div>
            <Alert style={{ marginTop: 20 }} type="info" showIcon
              message="Thông tin tài khoản được quản lý tập trung trên hệ thống ERP của công ty. Nếu cần thay đổi thông tin hoặc mật khẩu, vui lòng liên hệ quản trị hệ thống." />
          </Card>
        </Col>
        <Col span={10}>
          <Card title={`Quyền của vai trò ${user.role}`}>
            <List dataSource={PERMS[user.role]} split={false}
              renderItem={(p) => <List.Item style={{ padding: "6px 0" }}><CheckCircleFilled style={{ color: "#52C41A", marginRight: 10 }} />{p}</List.Item>} />
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>Các chức năng ngoài danh sách trên sẽ không hiển thị với tài khoản của bạn.</Typography.Text>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
