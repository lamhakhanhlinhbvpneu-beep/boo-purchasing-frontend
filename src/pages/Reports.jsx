import { useEffect, useState } from "react";
import { Card, Form, Select, DatePicker, Button, Table, Row, Col, Tag, Menu, Statistic, Alert, Typography, App, Space } from "antd";
import { BarChartOutlined, FileExcelOutlined } from "@ant-design/icons";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { api } from "../api";
import { useAuth } from "../auth";
import { ROLES } from "../data/constants";
import { supplier, supplierOptions } from "../data/lookups";
import { PageHead, StatusTag, fmt, searchable, rangeParam } from "../components/ui";
import { exportPOReport, exportSummary } from "../data/exportExcel";

const D = "DD/MM/YYYY";
const TYPES = [
  ["pr", "Báo cáo nhu cầu mua hàng", "Sắp có"],
  ["ncc", "Báo cáo NCC và báo giá", "Sắp có"],
  ["po", "Báo cáo đơn mua hàng", ""],
  ["gr", "Báo cáo nhận hàng", "Sắp có"],
  ["sum", "Thống kê tổng hợp mua hàng", ""],
];

/* MH-24 · Báo cáo và thống kê (UC-25) */
export default function Reports() {
  const { message } = App.useApp();
  const { user } = useAuth();
  const canOpen = user.role === ROLES.MUA;
  // Có thể mở sẵn một báo cáo và khoảng thời gian qua địa chỉ trang (vd. từ thẻ ở Trang chủ)
  const [params] = useSearchParams();
  const [type, setType] = useState(TYPES.some((t) => t[0] === params.get("type")) ? params.get("type") : "po");
  const [ROWS, setRows] = useState([]);
  const [SUM, setSum] = useState(null);
  const [loading, setLoading] = useState(false);
  const [crit, setCrit] = useState(null); // tiêu chí của lần xem gần nhất, dùng khi xuất Excel
  const [exporting, setExporting] = useState(false);
  const [form] = Form.useForm();
  const run = async ({ range, sup, st }, t = type) => {
    if (range[1].diff(range[0], "month", true) > 12) { message.error("Vui lòng chọn khoảng thời gian không quá 12 tháng"); return; }
    setLoading(true);
    try {
      const base = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
      if (t === "sum") setSum(await api("GET", `/reports/summary?${new URLSearchParams(base)}`));
      else if (t === "po") setRows(await api("GET", `/reports/po?${new URLSearchParams({ ...base, ...(sup ? { supplier: sup } : {}), ...(st ? { status: st } : {}) })}`));
      setCrit({ type: t, range, sup: t === "sum" ? undefined : sup, st: t === "sum" ? undefined : st });
    } catch (e) { message.error(e.message); } finally { setLoading(false); }
  };
  const initRange = rangeParam(params.get("range")) || [dayjs().subtract(2, "month").startOf("month"), dayjs()];
  useEffect(() => { run({ range: initRange }); }, []); // eslint-disable-line
  const pick = (k) => { setType(k); const v = form.getFieldsValue(); if (v.range) run(v, k); };
  const total = ROWS.reduce((s, r) => s + r.value, 0);
  const max = Math.max(1, ...ROWS.map((r) => r.value));
  const sum = (k) => ROWS.reduce((s, r) => s + r[k], 0);
  const level = TYPES.find((t) => t[0] === type)[2];
  // Xuất đúng số liệu đang hiển thị (theo tiêu chí của lần bấm "Xem báo cáo" gần nhất)
  const canExport = !loading && crit?.type === type && (type === "sum" ? !!SUM : type === "po" && ROWS.length > 0);
  const doExport = async () => {
    setExporting(true);
    try {
      if (type === "sum") await exportSummary(SUM, crit, user); else await exportPOReport(ROWS, crit, user);
      message.success("Đã xuất file Excel");
    } catch (e) { message.error("Không xuất được file Excel, vui lòng thử lại"); } finally { setExporting(false); }
  };

  return (
    <div className="page-stack">
      <PageHead title="Báo cáo và thống kê" crumbs={["Báo cáo và thống kê"]} />
      <Row gutter={16} align="top">
        <Col flex="330px">
          <Card title="Loại báo cáo" styles={{ body: { padding: 8 } }}>
            <Menu mode="inline" selectedKeys={[type]} onClick={(e) => pick(e.key)} style={{ borderInlineEnd: 0 }}
              items={TYPES.map(([k, n, lv]) => ({ key: k, label: <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{n}</span>{lv && <Tag style={{ marginInlineEnd: 0 }}>{lv}</Tag>}</div> }))} />
          </Card>
        </Col>
        <Col flex="auto">
          <div className="page-stack">
            <Card title={`${TYPES.find((t) => t[0] === type)[1]} – tiêu chí`}>
              <Form form={form} layout="vertical" requiredMark initialValues={{ range: initRange }} onFinish={(v) => run(v)}>
                <Row gutter={16} align="bottom">
                  <Col span={9}><Form.Item label="Khoảng thời gian" name="range" rules={[{ required: true, message: "Vui lòng chọn khoảng thời gian" }]}>
                    <DatePicker.RangePicker format={D} style={{ width: "100%" }} placeholder={["Từ ngày", "Đến ngày"]} /></Form.Item></Col>
                  {type !== "sum" && <><Col span={6}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} {...searchable} /></Form.Item></Col>
                  <Col span={5}><Form.Item label="Trạng thái PO" name="st"><Select allowClear placeholder="Tất cả" options={["Đã tạo", "Đã gửi NCC", "Nhận một phần", "Hoàn tất", "Đã hủy"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col></>}
                  <Col flex="none"><Form.Item><Space>
                    <Button type="primary" htmlType="submit" loading={loading} icon={<BarChartOutlined />}>Xem báo cáo</Button>
                    {level !== "Sắp có" && <Button icon={<FileExcelOutlined />} onClick={doExport} loading={exporting} disabled={!canExport}>Xuất Excel</Button>}
                  </Space></Form.Item></Col>
                </Row>
              </Form>
            </Card>
            {level === "Sắp có" ? (
              <Alert type="info" showIcon message="Báo cáo sắp có" description="Báo cáo này sẽ được bổ sung trong phiên bản tiếp theo." />
            ) : type === "sum" ? <Summary data={SUM} loading={loading} /> : (<>
              <Row gutter={16}>
                <Col span={6}><Card><Statistic title="Tổng số PO" value={sum("created") + sum("sent") + sum("partial") + sum("done") + sum("cancelled")} /></Card></Col>
                <Col span={6}><Card><Statistic title="Hoàn tất" value={sum("done")} valueStyle={{ color: "#389E0D" }} /></Card></Col>
                <Col span={6}><Card><Statistic title="Đang thực hiện" value={sum("created") + sum("sent") + sum("partial")} valueStyle={{ color: "#1677FF" }} /></Card></Col>
                <Col span={6}><Card><Statistic title="Tổng giá trị (đồng)" value={total} formatter={(v) => fmt(v)} /></Card></Col>
              </Row>
              <Card title="Số PO theo nhà cung cấp và trạng thái" styles={{ body: { padding: 0 } }}>
                <Table size="middle" pagination={false} rowKey="sup" dataSource={ROWS} loading={loading} locale={{ emptyText: "Không có đơn mua hàng trong khoảng thời gian này" }}
                  expandable={{ expandedRowRender: (r) => (
                    <div style={{ padding: "4px 0" }}><Typography.Text type="secondary">Các PO trong số liệu này: </Typography.Text>
                      {r.pos.map((c) => (canOpen ? <Link key={c} to={`/po/${c}`} style={{ marginRight: 12 }}>{c}</Link> : <span key={c} style={{ marginRight: 12 }}>{c}</span>))}</div>) }}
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
                        <span className="num" style={{ width: 44, textAlign: "right" }}>{((r.value / total) * 100).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</span>
                      </div>) },
                  ]} />
              </Card>
              <Typography.Text className="hint">Bấm dấu + ở đầu dòng để xem các đơn mua hàng của nhà cung cấp đó. Tổng giá trị không tính đơn đã hủy.</Typography.Text>
            </>)}
          </div>
        </Col>
      </Row>
    </div>
  );
}

/* Thống kê tổng hợp mua hàng: chỉ số hiệu quả, hoạt động theo tháng, cơ cấu theo nhóm hàng */
const pct = (v) => (v == null ? "–" : `${v.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`);
function Summary({ data, loading }) {
  if (!data) return <Card loading={loading} />;
  const k = data.kpi;
  const M = data.months;
  const tot = (f) => M.reduce((s, r) => s + r[f], 0);
  const gTotal = data.groups.reduce((s, g) => s + g.value, 0);
  const gMax = Math.max(1, ...data.groups.map((g) => g.value));
  const KPI = [
    ["Giá trị PO đã phát hành (đồng)", fmt(k.poValue), `${k.poSent} PO gửi nhà cung cấp`],
    ["Thời gian xử lý trung bình", k.leadDays == null ? "–" : `${k.leadDays.toLocaleString("vi-VN")} ngày`, `Từ khi gửi PR đến khi gửi PO · ${k.leadCount} PR`],
    ["Tỷ lệ giao đúng hạn", pct(k.onTimeRate), `Lần giao đầu đúng hạn · ${k.doneCount} PO`],
    ["Tỷ lệ hàng đạt khi kiểm tra", pct(k.acceptRate), "Tính trên số lượng đã giao"],
    ["Tỷ lệ đề xuất bị trả lại", pct(k.returnRate), "Trên số lượt trình duyệt"],
  ];
  return (<>
    <Row gutter={[16, 16]}>
      {KPI.map(([t, v, n]) => (<Col key={t} flex="1 1 0"><Card loading={loading}><Statistic title={t} value={v} /><Typography.Text type="secondary" style={{ fontSize: 12 }}>{n}</Typography.Text></Card></Col>))}
    </Row>
    <Card title="Hoạt động mua hàng theo tháng" styles={{ body: { padding: 0 } }}>
      <Table size="middle" pagination={false} rowKey="month" dataSource={M} loading={loading}
        summary={() => (<Table.Summary.Row>
          <Table.Summary.Cell index={0}><b>Tổng cộng</b></Table.Summary.Cell>
          {["prSent", "rfqSent", "quotes", "submitted", "approved", "returned", "poSent"].map((f, i) => <Table.Summary.Cell key={f} index={i + 1} align="right"><b>{fmt(tot(f))}</b></Table.Summary.Cell>)}
          <Table.Summary.Cell index={8} align="right"><b>{fmt(tot("poValue"))}</b></Table.Summary.Cell>
          <Table.Summary.Cell index={9} align="right"><b>{fmt(tot("grs"))}</b></Table.Summary.Cell>
          <Table.Summary.Cell index={10} align="right"><b>{pct(k.acceptRate)}</b></Table.Summary.Cell>
        </Table.Summary.Row>)}
        columns={[
          { title: "Tháng", dataIndex: "month" },
          { title: "PR đã gửi", dataIndex: "prSent", align: "right" },
          { title: "RFQ đã gửi", dataIndex: "rfqSent", align: "right" },
          { title: "Báo giá nhận", dataIndex: "quotes", align: "right" },
          { title: "Lượt trình đề xuất", dataIndex: "submitted", align: "right" },
          { title: "Được duyệt", dataIndex: "approved", align: "right" },
          { title: "Bị trả lại", dataIndex: "returned", align: "right" },
          { title: "PO đã gửi NCC", dataIndex: "poSent", align: "right" },
          { title: "Giá trị PO (đồng)", dataIndex: "poValue", align: "right", render: fmt },
          { title: "Lượt nhận hàng", dataIndex: "grs", align: "right" },
          { title: "Tỷ lệ hàng đạt", dataIndex: "acceptRate", align: "right", render: pct },
        ]} />
    </Card>
    <Card title="Cơ cấu giá trị mua theo nhóm hàng" styles={{ body: { padding: 0 } }}>
      <Table size="middle" pagination={false} rowKey="group" dataSource={data.groups} loading={loading} locale={{ emptyText: "Không có đơn mua hàng trong khoảng thời gian này" }}
        columns={[
          { title: "Nhóm hàng", dataIndex: "group" },
          { title: "Số dòng PO", dataIndex: "lines", align: "right" },
          { title: "Giá trị (đồng)", dataIndex: "value", align: "right", render: fmt },
          { title: "Tỷ trọng", width: 260, render: (_, r) => (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, height: 8, background: "#f0f0f0", borderRadius: 4 }}><div style={{ width: `${(r.value / gMax) * 100}%`, height: 8, background: "#157552", borderRadius: 4 }} /></div>
              <span className="num" style={{ width: 44, textAlign: "right" }}>{((r.value / gTotal) * 100).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</span>
            </div>) },
        ]} />
    </Card>
    <Typography.Text className="hint">Số liệu PO và nhóm hàng tính theo ngày gửi PO cho nhà cung cấp, không gồm PO đã hủy. Thời gian xử lý tính từ lúc bộ phận gửi PR đến lúc PO đầu tiên phục vụ PR đó được gửi nhà cung cấp.</Typography.Text>
  </>);
}
