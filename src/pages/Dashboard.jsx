import { Card, Col, Row, Statistic, Table, Button } from "antd";
import { ArrowRightOutlined, PlusOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { ROLES, RECENT, PRS, PROPOSALS, POS, GRS, proposalTotal, supplier } from "../data/mock";
import { PageHead, StatusTag, fmt } from "../components/ui";

// MH-02 · Trang chủ – thẻ việc cần làm thay đổi theo vai trò.
const CARDS = {
  [ROLES.BPYC]: [["PR nháp", 1, "/pr"], ["PR đã gửi", 1, "/pr"], ["PR đang xử lý mua hàng", 0, "/pr"], ["PR đã hoàn tất", 1, "/pr"]],
  [ROLES.MUA]: [["PR chờ tổng hợp", 3, "/consolidate"], ["RFQ chờ báo giá", 2, "/rfq"], ["Đề xuất cần điều chỉnh", 1, "/proposals"], ["PO chờ phát hành", 1, "/po"]],
  [ROLES.QL]: [["Đề xuất chờ phê duyệt", 1, "/proposals"], ["Đã duyệt trong tháng", 6, "/proposals"], ["Không phê duyệt trong tháng", 1, "/proposals"], ["Giá trị PO tháng 11 (triệu đồng)", "199,9", "/reports"]],
  [ROLES.KHO]: [["PO cần nhận", 2, "/po"], ["Phiếu chờ kiểm tra", 1, "/gr"], ["Phiếu đã kiểm tra tháng 11", 2, "/gr"], ["Dòng hàng còn phải giao bù", 1, "/returns"]],
};

function recentFor(role) {
  if (role === ROLES.BPYC)
    return PRS.filter((p) => p.department === "Thiết kế").map((p) => ({ code: p.code, type: "PR", target: p.reason, at: p.createdAt, status: p.status, to: `/pr/${p.code}` }));
  if (role === ROLES.QL)
    return PROPOSALS.filter((p) => p.status !== "Nháp").slice(0, 4).map((p) => ({ code: p.code, type: "Đề xuất", target: `${supplier(p.supplier).name} · ${fmt(proposalTotal(p))} đ`, at: p.createdAt, status: p.status, to: `/proposals/${p.code}` }));
  if (role === ROLES.KHO)
    return [
      ...GRS.map((g) => ({ code: g.code, type: "Phiếu nhận hàng", target: g.po, at: g.receivedAt, status: g.status, to: g.status === "Chờ kiểm tra" ? `/gr/${g.code}/inspect` : `/gr/${g.code}` })),
      ...POS.filter((p) => ["Đã gửi NCC", "Nhận một phần"].includes(p.status)).map((p) => ({ code: p.code, type: "PO", target: supplier(p.supplier).name, at: p.expectedDate, status: p.status, to: `/po/${p.code}` })),
    ];
  return RECENT;
}

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const extra = {
    [ROLES.BPYC]: <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/pr/new")}>Lập PR</Button>,
    [ROLES.MUA]: <><Button onClick={() => nav("/rfq/new")}>Lập RFQ</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/proposals/new")}>Lập đề xuất</Button></>,
    [ROLES.QL]: <Button type="primary" onClick={() => nav("/proposals?status=Chờ phê duyệt")}>Xem đề xuất chờ duyệt</Button>,
    [ROLES.KHO]: <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/po")}>Ghi nhận nhận hàng</Button>,
  }[user.role];

  return (
    <div className="page-stack">
      <PageHead title={`Xin chào, ${user.fullName}`} extra={extra} />
      <Row gutter={16}>
        {CARDS[user.role].map(([t, v, to]) => (
          <Col span={6} key={t}>
            <Card hoverable onClick={() => nav(to)}>
              <Statistic title={t} value={v} />
              <Link to={to} style={{ fontSize: 13 }}>Xem danh sách <ArrowRightOutlined /></Link>
            </Card>
          </Col>
        ))}
      </Row>
      <Card title={user.role === ROLES.KHO ? "Việc cần xử lý" : "Chứng từ cập nhật gần đây"}>
        <Table size="middle" pagination={false} rowKey="code" dataSource={recentFor(user.role)}
          onRow={(r) => ({ onClick: () => nav(r.to), style: { cursor: "pointer" } })}
          columns={[
            { title: "Mã chứng từ", dataIndex: "code", render: (v, r) => <Link to={r.to}>{v}</Link> },
            { title: "Loại", dataIndex: "type" },
            { title: "Nội dung", dataIndex: "target", className: "wrap" },
            { title: "Cập nhật lúc", dataIndex: "at" },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
          ]} />
      </Card>
    </div>
  );
}
