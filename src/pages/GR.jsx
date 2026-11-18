import { useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, App, Alert, Typography, Descriptions } from "antd";
import { SearchOutlined, SaveOutlined, CheckOutlined, PlusOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { GRS, POS, WAREHOUSES, item, itemLabel, supplier, po as getPO, gr as getGR } from "../data/mock";
import { PageHead, StatusTag, Info, fmt, dash } from "../components/ui";
import { supplierOptions } from "./Supplier";

const D = "DD/MM/YYYY";
const pending = (poCode, it, except) => GRS.filter((g) => g.po === poCode && g.status === "Chờ kiểm tra" && g.code !== except)
  .reduce((s, g) => s + g.lines.filter((l) => l.item === it).reduce((a, l) => a + l.delivered, 0), 0);

/* MH-20 · Danh sách phiếu nhận hàng (UC-21, UC-22) */
export function GRList() {
  const nav = useNavigate();
  const [form] = Form.useForm();
  const [f, setF] = useState({});
  const data = GRS.filter((g) => (!f.code || g.code.includes(f.code.toUpperCase())) && (!f.po || g.po.includes(f.po.toUpperCase())) && (!f.status || g.status === f.status));
  return (
    <div className="page-stack">
      <PageHead title="Phiếu nhận hàng (GR)" crumbs={["Nhận hàng", "Phiếu nhận hàng"]}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/po")}>Ghi nhận nhận hàng</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã GR" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={4}><Form.Item label="Mã PO" name="po"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={["Chờ kiểm tra", "Đã kiểm tra"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Ngày nhận" name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={() => { form.resetFields(); setF({}); }}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} phiếu` }}
          columns={[
            { title: "Mã GR", dataIndex: "code", render: (v, g) => <Link to={g.status === "Chờ kiểm tra" ? `/gr/${v}/inspect` : `/gr/${v}`}>{v}</Link> },
            { title: "Mã PO", dataIndex: "po", render: (v) => <Link to={`/po/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", render: (_, g) => supplier(getPO(g.po).supplier).name },
            { title: "Ngày nhận", dataIndex: "receivedAt" }, { title: "Kho nhận", dataIndex: "warehouse" },
            { title: "Số phiếu giao", dataIndex: "deliveryRef" },
            { title: "Số dòng", align: "right", render: (_, g) => g.lines.length },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, g) => g.status === "Chờ kiểm tra"
              ? <Space split="·"><Link to={`/gr/new?po=${g.po}&edit=${g.code}`}>Sửa</Link><Link to={`/gr/${g.code}/inspect`}>Kiểm tra</Link></Space> : <Link to={`/gr/${g.code}`}>Xem</Link> },
          ]} />
      </Card>
      <Typography.Text className="hint">Phiếu đã kiểm tra thì không chỉnh sửa được. Để ghi nhận hàng mới về, chọn đơn mua hàng trong mục PO cần nhận.</Typography.Text>
    </div>
  );
}

/* MH-21 · Ghi nhận nhận hàng theo PO (UC-21) */
export function GRForm() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { message } = App.useApp();
  const p = getPO(params.get("po")) || POS[1];
  const [form] = Form.useForm();
  const rows = p.lines.map((l) => { const wait = pending(p.code, l.item); return { ...l, wait, left: l.qty - l.received - wait }; });
  const save = async (inspect) => {
    try {
      await form.validateFields();
      message.success("Đã lưu phiếu nhận hàng, chờ kiểm tra");
      nav(inspect ? "/gr/GR-2026-0019/inspect" : "/gr");
    } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); }
  };
  return (
    <div className="page-stack">
      <PageHead title={`Ghi nhận nhận hàng – ${p.code}`} status={p.status} crumbs={[{ t: "PO cần nhận", to: "/po" }, { t: p.code, to: `/po/${p.code}` }, "Ghi nhận nhận hàng"]} />
      <Form form={form} layout="vertical" requiredMark
        initialValues={{ receivedAt: dayjs(), deliveryRef: "PGH-MV-0918", warehouse: p.location, qty: Object.fromEntries(rows.map((r) => [r.item, Math.min(100, r.left)])) }}>
        <div className="page-stack">
          <Card title="Thông tin phiếu nhận hàng">
            <Row gutter={16}>
              <Col span={6}><Form.Item label="Mã GR"><Input disabled value="GR-2026-0020 (tự động)" /></Form.Item></Col>
              <Col span={6}><Form.Item label="Nhà cung cấp"><Input disabled value={supplier(p.supplier).name} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày nhận" name="receivedAt" rules={[{ required: true, message: "Chọn ngày nhận" },
                { validator: (_, v) => (!v || !v.isAfter(dayjs(), "day") ? Promise.resolve() : Promise.reject(new Error("Ngày nhận không được sau ngày hôm nay"))) }]}>
                <DatePicker format={D} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Số phiếu giao hàng của NCC" name="deliveryRef"><Input /></Form.Item></Col>
              <Col span={6}><Form.Item label="Kho tiếp nhận" name="warehouse" rules={[{ required: true, message: "Chọn kho tiếp nhận" }]} style={{ marginBottom: 0 }}>
                <Select options={WAREHOUSES.map((w) => ({ value: w, label: w }))} /></Form.Item></Col>
              <Col span={18}><Form.Item label="Ghi chú" name="note" style={{ marginBottom: 0 }}><Input /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Số lượng giao lần này" styles={{ body: { paddingTop: 0 } }}>
            <Table size="middle" pagination={false} rowKey="item" dataSource={rows}
              columns={[
                { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "ĐVT", dataIndex: "item", render: (c) => item(c).unit },
                { title: "Đặt", dataIndex: "qty", align: "right", render: fmt }, { title: "Đã nhận (đạt)", dataIndex: "received", align: "right", render: fmt },
                { title: "Đang chờ kiểm tra", dataIndex: "wait", align: "right", render: fmt }, { title: "Còn lại", dataIndex: "left", align: "right", render: (v) => <b>{fmt(v)}</b> },
                { title: <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng giao lần này</>, width: 200, render: (_, r) => (
                  <Form.Item name={["qty", r.item]} style={{ margin: 0 }} rules={[{ required: true, message: "Nhập số lượng (0 nếu không giao)" },
                    { type: "number", min: 0, max: r.left, message: `Vượt quá số còn phải nhận (tối đa ${fmt(r.left)})` }]}>
                    <InputNumber style={{ width: "100%" }} /></Form.Item>) },
              ]} />
          </Card>
          <Typography.Text className="hint">"Còn lại" là số lượng nhà cung cấp còn phải giao. Mặt hàng không giao lần này thì nhập 0.</Typography.Text>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button icon={<SaveOutlined />} onClick={() => save(false)}>Lưu</Button>
            <Button type="primary" icon={<CheckOutlined />} onClick={() => save(true)}>Lưu và kiểm tra ngay</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-22 · Kiểm tra hàng nhận (UC-22, UC-23); chế độ xem khi phiếu Đã kiểm tra */
export function GRInspect({ readOnly }) {
  const { code } = useParams();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const g = getGR(code) || GRS[0];
  const p = getPO(g.po);
  const view = readOnly || g.status === "Đã kiểm tra";
  const [form] = Form.useForm();
  const init = Object.fromEntries(g.lines.map((l) => [l.item, { passed: l.passed ?? (l.item === "CHI-003" && g.code === "GR-2026-0019" ? 55 : l.delivered), reason: l.reason || (g.code === "GR-2026-0019" ? "Sai màu so với mẫu duyệt" : "") }]));
  const vals = Form.useWatch([], form) || init;
  const sumPassed = g.lines.reduce((s, l) => s + (vals[l.item]?.passed ?? 0), 0);
  const sumFailed = g.lines.reduce((s, l) => s + l.delivered - (vals[l.item]?.passed ?? 0), 0);
  const line0 = p.lines[0];
  const after = line0.received + sumPassed;
  const confirm = async () => {
    try {
      await form.validateFields();
      modal.confirm({ title: "Xác nhận kết quả kiểm tra?", content: "Sau khi xác nhận, kết quả kiểm tra sẽ không chỉnh sửa được nữa.",
        okText: "Xác nhận", cancelText: "Quay lại", onOk: () => { message.success("Đã lưu kết quả kiểm tra"); nav("/gr"); } });
    } catch { message.error("Vui lòng nhập nguyên nhân cho hàng không đạt"); }
  };
  return (
    <div className="page-stack">
      <PageHead title={view ? g.code : `Kiểm tra hàng – ${g.code}`} status={g.status}
        crumbs={[{ t: "Phiếu nhận hàng", to: "/gr" }, g.code, ...(view ? [] : ["Kiểm tra"])]} />
      <Card title="Đối chiếu với PO">
        <Info column={6} items={[["PO", <Link to={`/po/${p.code}`}>{p.code}</Link>], ["Nhà cung cấp", supplier(p.supplier).name], ["Ngày nhận", g.receivedAt], ["Kho nhận", g.warehouse], ["Số phiếu giao", g.deliveryRef], ["Người nhận", "Lê Thị H"]]} />
      </Card>
      <Form form={form} layout="vertical" initialValues={init} disabled={view}>
        <Card title="Kết quả kiểm tra" styles={{ body: { paddingTop: 0 } }}>
          <Table size="middle" pagination={false} rowKey="item" dataSource={g.lines}
            columns={[
              { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "ĐVT", dataIndex: "item", render: (c) => item(c).unit },
              { title: "Đặt", dataIndex: "ordered", align: "right", render: fmt }, { title: "Đã nhận trước", dataIndex: "receivedBefore", align: "right", render: fmt },
              { title: "Giao lần này", dataIndex: "delivered", align: "right", render: fmt },
              { title: view ? "Số lượng đạt" : <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng đạt</>, width: 140, render: (_, l) => (
                <Form.Item name={[l.item, "passed"]} style={{ margin: 0 }} rules={[{ required: true, message: "Nhập số lượng đạt" }, { type: "number", min: 0, max: l.delivered, message: `Nhập từ 0 đến ${fmt(l.delivered)}` }]}>
                  <InputNumber style={{ width: "100%" }} /></Form.Item>) },
              { title: "Không đạt", align: "right", render: (_, l) => { const f = l.delivered - (vals[l.item]?.passed ?? 0); return <span style={{ color: f > 0 ? "#cf1322" : undefined, fontWeight: f > 0 ? 500 : 400 }}>{fmt(f)}</span>; } },
              { title: view ? "Nguyên nhân không đạt" : <><span style={{ color: "#ff4d4f" }}>* </span>Nguyên nhân không đạt</>, width: 300, render: (_, l) => (
                <Form.Item noStyle shouldUpdate>{() => {
                  const failed = l.delivered - (form.getFieldValue([l.item, "passed"]) ?? 0);
                  return <Form.Item name={[l.item, "reason"]} style={{ margin: 0 }} rules={failed > 0 ? [{ required: true, message: "Vui lòng nhập nguyên nhân" }] : []}>
                    <Input disabled={view || failed <= 0} placeholder={failed > 0 ? "Nhập nguyên nhân" : "—"} /></Form.Item>; }}</Form.Item>) },
            ]} />
        </Card>
      </Form>
      {!view && <Alert type="info" showIcon message="Sau khi xác nhận"
        description={<>Số hàng đạt của đơn {p.code} sẽ là <b>{fmt(after)} / {fmt(line0.qty)} {item(line0.item).unit.toLowerCase()}</b>{after >= line0.qty ? ", đơn hàng đã nhận đủ." : ", nhà cung cấp còn phải giao tiếp phần còn lại."}{sumFailed > 0 && <> {fmt(sumFailed)} {item(line0.item).unit.toLowerCase()} không đạt sẽ được lưu lại để theo dõi đổi trả.</>}</>} />}
      {!view && <Typography.Text className="hint">Số lượng không đạt được tính tự động từ số lượng giao và số lượng đạt.</Typography.Text>}
      {!view && <div className="actions-bar"><Button onClick={() => nav(-1)}>Hủy bỏ</Button><Button type="primary" icon={<CheckOutlined />} onClick={confirm}>Xác nhận kết quả kiểm tra</Button></div>}
    </div>
  );
}

/* MH-23 · Theo dõi đổi trả / bổ sung (UC-24*, mức Could – chỉ thiết kế) */
export function Returns() {
  const rows = [
    { at: "18/11/2026", gr: "GR-2026-0019", po: "PO-2026-0030", sup: "NCC-0002", item: "CHI-003", failed: 5, reason: "Sai màu so với mẫu", left: 5 },
    { at: "09/11/2026", gr: "GR-2026-0016", po: "PO-2026-0025", sup: "NCC-0002", item: "VAI-007", failed: 20, reason: "Lỗi dệt", left: 0 },
  ];
  return (
    <div className="page-stack">
      <PageHead title="Theo dõi đổi trả / bổ sung hàng" crumbs={["Nhận hàng", "Đổi trả – bổ sung"]} />
      <Alert type="warning" showIcon message="Chức năng đang được hoàn thiện, số liệu dưới đây chỉ mang tính minh họa." />
      <Card>
        <Form layout="vertical"><Row gutter={16} align="bottom">
          <Col span={4}><Form.Item label="Mã PO"><Input allowClear /></Form.Item></Col>
          <Col span={5}><Form.Item label="Nhà cung cấp"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Mặt hàng"><Select allowClear placeholder="Tất cả" /></Form.Item></Col>
          <Col span={5}><Form.Item label="Ngày ghi nhận"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
          <Col flex="none"><Form.Item><Button type="primary" icon={<SearchOutlined />}>Tìm kiếm</Button></Form.Item></Col>
        </Row></Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="gr" dataSource={rows} pagination={false}
          columns={[
            { title: "Ngày ghi nhận", dataIndex: "at" }, { title: "GR", dataIndex: "gr" }, { title: "PO", dataIndex: "po" },
            { title: "Nhà cung cấp", dataIndex: "sup", className: "wrap", render: (s) => supplier(s).name }, { title: "Mặt hàng", dataIndex: "item", className: "wrap", render: itemLabel },
            { title: "Số lượng không đạt", dataIndex: "failed", align: "right", render: fmt }, { title: "Nguyên nhân", dataIndex: "reason", className: "wrap" },
            { title: "Còn phải giao bù", dataIndex: "left", align: "right", render: (v) => v ? <b style={{ color: "#d46b08" }}>{fmt(v)}</b> : <span className="hint">0 (đã giao bù)</span> },
          ]} />
      </Card>
    </div>
  );
}
