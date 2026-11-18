import { Card, Col, Row, Statistic, Table, Button } from "antd";
import { ArrowRightOutlined, PlusOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { useApi } from "../api";
import { ROLES } from "../data/constants";
import { PageHead, StatusTag, Loading } from "../components/ui";

// MH-02 · Trang chủ – thẻ việc cần làm và chứng từ gần đây thay đổi theo vai trò.
export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const q = useApi("/dashboard");
  const extra = {
    [ROLES.BPYC]: <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/pr/new")}>Lập PR</Button>,
    [ROLES.MUA]: <><Button onClick={() => nav("/rfq/new")}>Lập RFQ</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/proposals/new")}>Lập đề xuất</Button></>,
    [ROLES.QL]: <Button type="primary" onClick={() => nav("/proposals?status=Chờ phê duyệt")}>Xem đề xuất chờ duyệt</Button>,
    [ROLES.KHO]: <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/po")}>Ghi nhận nhận hàng</Button>,
  }[user.role];

  return (
    <div className="page-stack">
      <PageHead title={`Xin chào, ${user.fullName}`} extra={extra} />
      {!q.data ? <Loading q={q} /> : <>
      <Row gutter={16}>
        {q.data.cards.map(([t, v, to]) => (
          <Col span={6} key={t}>
            <Card hoverable onClick={() => nav(to)}>
              <Statistic title={t} value={v} />
              <Link to={to} style={{ fontSize: 13 }}>Xem danh sách <ArrowRightOutlined /></Link>
            </Card>
          </Col>
        ))}
      </Row>
      <Card title={user.role === ROLES.KHO ? "Việc cần xử lý" : "Chứng từ cập nhật gần đây"}>
        <Table size="middle" pagination={false} rowKey="code" dataSource={q.data.recent} locale={{ emptyText: "Chưa có chứng từ nào" }}
          onRow={(r) => ({ onClick: () => nav(r.to), style: { cursor: "pointer" } })}
          columns={[
            { title: "Mã chứng từ", dataIndex: "code", render: (v, r) => <Link to={r.to}>{v}</Link> },
            { title: "Loại", dataIndex: "type" },
            { title: "Nội dung", dataIndex: "target", className: "wrap" },
            { title: user.role === ROLES.KHO ? "Ngày" : "Cập nhật lúc", dataIndex: "at" },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
          ]} />
      </Card>
      </>}
    </div>
  );
}
