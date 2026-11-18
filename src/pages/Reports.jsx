import { useState } from "react";
import { Card, Form, Select, DatePicker, Button, Table, Row, Col, Tag, Menu, Statistic, Alert, Typography, App } from "antd";
import { BarChartOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { POS, supplier, poTotal } from "../data/mock";
import { PageHead, StatusTag, fmt } from "../components/ui";
import { supplierOptions } from "./Supplier";

const D = "DD/MM/YYYY";
const TYPES = [
  ["pr", "Báo cáo nhu cầu mua hàng", "Sắp có"],
  ["ncc", "Báo cáo NCC và báo giá", "Sắp có"],
  ["po", "Báo cáo đơn mua hàng", ""],
  ["gr", "Báo cáo nhận hàng", "Sắp có"],
  ["sum", "Thống kê tổng hợp mua hàng", ""],
];

// Số liệu mẫu 01/10 – 16/11/2026, khớp ví dụ trong wireframe MH-24.
const ROWS = [
  { sup: "NCC-0001", created: 1, sent: 1, partial: 0, done: 3, cancelled: 0, value: 96900000, pos: ["PO-2026-0024", "PO-2026-0021", "PO-2026-0019", "PO-2026-0017", "PO-2026-0015"] },
  { sup: "NCC-0002", created: 0, sent: 0, partial: 1, done: 4, cancelled: 1, value: 88250000, pos: ["PO-2026-0030", "PO-2026-0025", "PO-2026-0022", "PO-2026-0018", "PO-2026-0014"] },
  { sup: "NCC-0003", created: 1, sent: 1, partial: 0, done: 1, cancelled: 0, value: 14700000, pos: ["PO-2026-0031", "PO-2026-0028", "PO-2026-0016"] },
];

/* MH-24 · Báo cáo và thống kê (UC-25) */
export default function Reports() {
  const { message } = App.useApp();
  const [type, setType] = useState("po");
  const total = ROWS.reduce((s, r) => s + r.value, 0);
  const max = Math.max(...ROWS.map((r) => r.value));
  const sum = (k) => ROWS.reduce((s, r) => s + r[k], 0);
  const level = TYPES.find((t) => t[0] === type)[2];

  return (
    <div className="page-stack">
      <PageHead title="Báo cáo và thống kê" crumbs={["Báo cáo và thống kê"]} />
      <Row gutter={16} align="top">
        <Col flex="330px">
          <Card title="Loại báo cáo" styles={{ body: { padding: 8 } }}>
            <Menu mode="inline" selectedKeys={[type]} onClick={(e) => setType(e.key)} style={{ borderInlineEnd: 0 }}
              items={TYPES.map(([k, n, lv]) => ({ key: k, label: <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{n}</span>{lv && <Tag style={{ marginInlineEnd: 0 }}>{lv}</Tag>}</div> }))} />
          </Card>
        </Col>
        <Col flex="auto">
          <div className="page-stack">
            <Card title={`${TYPES.find((t) => t[0] === type)[1]} – tiêu chí`}>
              <Form layout="vertical" requiredMark initialValues={{ range: [dayjs("01/10/2026", D), dayjs("16/11/2026", D)] }}
                onFinish={({ range }) => (range[1].diff(range[0], "month", true) > 12 ? message.error("Vui lòng chọn khoảng thời gian không quá 12 tháng") : message.success("Đã tạo báo cáo"))}>
                <Row gutter={16} align="bottom">
                  <Col span={9}><Form.Item label="Khoảng thời gian" name="range" rules={[{ required: true, message: "Vui lòng chọn khoảng thời gian" }]}>
                    <DatePicker.RangePicker format={D} style={{ width: "100%" }} placeholder={["Từ ngày", "Đến ngày"]} /></Form.Item></Col>
                  <Col span={6}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
                  <Col span={5}><Form.Item label="Trạng thái PO" name="st"><Select allowClear placeholder="Tất cả" options={["Đã tạo", "Đã gửi NCC", "Nhận một phần", "Hoàn tất", "Đã hủy"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
                  <Col flex="none"><Form.Item><Button type="primary" htmlType="submit" icon={<BarChartOutlined />}>Xem báo cáo</Button></Form.Item></Col>
                </Row>
              </Form>
            </Card>
            {level === "Sắp có" ? (
              <Alert type="info" showIcon message="Báo cáo sắp có" description="Báo cáo này sẽ được bổ sung trong phiên bản tiếp theo." />
            ) : (<>
              <Row gutter={16}>
                <Col span={6}><Card><Statistic title="Tổng số PO" value={sum("created") + sum("sent") + sum("partial") + sum("done") + sum("cancelled")} /></Card></Col>
                <Col span={6}><Card><Statistic title="Hoàn tất" value={sum("done")} valueStyle={{ color: "#389E0D" }} /></Card></Col>
                <Col span={6}><Card><Statistic title="Đang thực hiện" value={sum("created") + sum("sent") + sum("partial")} valueStyle={{ color: "#1677FF" }} /></Card></Col>
                <Col span={6}><Card><Statistic title="Tổng giá trị (đồng)" value={total} formatter={(v) => fmt(v)} /></Card></Col>
              </Row>
              <Card title="Số PO theo nhà cung cấp và trạng thái" styles={{ body: { padding: 0 } }}>
                <Table size="middle" pagination={false} rowKey="sup" dataSource={ROWS}
                  expandable={{ expandedRowRender: (r) => (
                    <div style={{ padding: "4px 0" }}><Typography.Text type="secondary">Các PO trong số liệu này: </Typography.Text>
                      {r.pos.map((c) => (POS.find((p) => p.code === c) ? <Link key={c} to={`/po/${c}`} style={{ marginRight: 12 }}>{c}</Link> : <span key={c} style={{ marginRight: 12 }}>{c}</span>))}</div>) }}
                  summary={() => (<Table.Summary.Row>
                    <Table.Summary.Cell index={0} /><Table.Summary.Cell index={1}>Tổng cộng</Table.Summary.Cell>
                    {["created", "sent", "partial", "done", "cancelled"].map((k, i) => <Table.Summary.Cell key={k} index={i + 2} align="right">{sum(k)}</Table.Summary.Cell>)}
                    <Table.Summary.Cell index={7} align="right">{fmt(total)}</Table.Summary.Cell><Table.Summary.Cell index={8} />
                  </Table.Summary.Row>)}
                  columns={[
                    { title: "Nhà cung cấp", dataIndex: "sup", render: (s) => supplier(s).name },
                    ...[["created", "Đã tạo"], ["sent", "Đã gửi NCC"], ["partial", "Nhận một phần"], ["done", "Hoàn tất"], ["cancelled", "Đã hủy"]]
                      .map(([k, t]) => ({ title: <StatusTag s={t} />, dataIndex: k, align: "right" })),
                    { title: "Tổng giá trị (đồng)", dataIndex: "value", align: "right", render: fmt },
                    { title: "Tỷ trọng", width: 200, render: (_, r) => (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ flex: 1, height: 8, background: "#f0f0f0", borderRadius: 4 }}><div style={{ width: `${(r.value / max) * 100}%`, height: 8, background: "#157552", borderRadius: 4 }} /></div>
                        <span className="num" style={{ width: 44, textAlign: "right" }}>{((r.value / total) * 100).toFixed(1)}%</span>
                      </div>) },
                  ]} />
              </Card>
              <Typography.Text className="hint">Bấm dấu + ở đầu dòng để xem các đơn mua hàng của nhà cung cấp đó.</Typography.Text>
            </>)}
          </div>
        </Col>
      </Row>
    </div>
  );
}
