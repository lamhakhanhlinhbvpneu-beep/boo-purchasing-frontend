import { useMemo, useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, App, Alert, Checkbox, Typography, Tag, Radio } from "antd";
import { PlusOutlined, SearchOutlined, SendOutlined, SaveOutlined, PrinterOutlined, BarChartOutlined, CloseCircleOutlined, WarningFilled } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { RFQS, QUOTES, PRS, item, itemLabel, supplier, rfq as getRFQ, ITEMS } from "../data/mock";
import { PageHead, StatusTag, Info, fmt, dash } from "../components/ui";
import { supplierOptions } from "./Supplier";

const D = "DD/MM/YYYY";
const byItem = (lines) => {
  const m = {};
  lines.forEach((l) => { m[l.item] = m[l.item] || { item: l.item, qty: 0, needed: l.needed }; m[l.item].qty += l.qty; });
  return Object.values(m);
};

/* MH-08 · Danh sách RFQ (UC-06) */
export function RFQList() {
  const nav = useNavigate();
  const [f, setF] = useState({});
  const [form] = Form.useForm();
  const data = RFQS.filter((r) => (!f.code || r.code.includes(f.code.toUpperCase())) && (!f.status || r.status === f.status) && (!f.sup || r.suppliers.includes(f.sup)));
  return (
    <div className="page-stack">
      <PageHead title="Yêu cầu báo giá (RFQ)" crumbs={["NCC và báo giá", "Yêu cầu báo giá"]}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/rfq/new")}>Lập RFQ</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF}>
          <Row gutter={16} align="bottom">
            <Col span={5}><Form.Item label="Mã RFQ" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={["Nháp", "Đã gửi", "Đã hủy"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={5}><Form.Item label="Hạn phản hồi" name="deadline"><DatePicker.RangePicker format={D} placeholder={["Từ ngày", "Đến ngày"]} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={() => { form.resetFields(); setF({}); }}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} RFQ` }}
          columns={[
            { title: "Mã RFQ", dataIndex: "code", render: (v, r) => <Link to={r.status === "Nháp" ? `/rfq/${v}/edit` : `/rfq/${v}`}>{v}</Link> },
            { title: "Ngày lập", dataIndex: "createdAt" },
            { title: "Hạn phản hồi", dataIndex: "deadline" },
            { title: "PR nguồn", dataIndex: "sourcePRs", className: "wrap", render: (a) => a.join(", ") },
            { title: "Số dòng", align: "right", render: (_, r) => byItem(r.lines).length },
            { title: "NCC nhận", align: "right", render: (_, r) => r.suppliers.length },
            { title: "Báo giá đã nhận", align: "right", render: (_, r) => r.status === "Nháp" ? "—" : `${QUOTES.filter((q) => q.rfq === r.code).length} / ${r.suppliers.length}` },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, r) => r.status === "Nháp" ? <Link to={`/rfq/${r.code}/edit`}>Sửa</Link>
              : <Space split="·"><Link to={`/rfq/${r.code}`}>Xem</Link>{r.status === "Đã gửi" && <Link to={`/rfq/${r.code}/compare`}>So sánh</Link>}</Space> },
          ]} />
      </Card>
    </div>
  );
}

/* MH-09 · Lập / sửa RFQ (UC-06) */
export function RFQForm() {
  const { code } = useParams();
  const { message } = App.useApp();
  const nav = useNavigate();
  const [form] = Form.useForm();
  const existing = code ? getRFQ(code) : null;
  const pool = [
    ...RFQS[2].lines.map((l, i) => ({ key: `a${i}`, ...l })),
    { key: "b0", pr: "PR-2026-0101", item: "VAI-007", qty: 600, needed: "28/11/2026" },
  ];
  const [sel, setSel] = useState(existing ? ["b0"] : ["a0", "a1", "a2"]);
  const save = async (send) => {
    try {
      await form.validateFields(send ? undefined : ["deadline"]);
      if (send && !sel.length) { message.error("Chọn ít nhất một dòng hàng"); return; }
      message.success(send ? "Đã gửi yêu cầu báo giá cho các nhà cung cấp" : "Đã lưu nháp");
      nav("/rfq");
    } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); }
  };
  return (
    <div className="page-stack">
      <PageHead title={existing ? `Chỉnh sửa ${existing.code}` : "Lập yêu cầu báo giá"} status="Nháp" crumbs={[{ t: "Yêu cầu báo giá", to: "/rfq" }, existing ? existing.code : "Lập RFQ"]} />
      <Form form={form} layout="vertical" requiredMark
        initialValues={{ deadline: dayjs().add(6, "day"), note: existing?.note ?? "Giao hàng tại kho Tân Bình", suppliers: existing?.suppliers ?? ["NCC-0001", "NCC-0002", "NCC-0004"] }}>
        <div className="page-stack">
          <Card title="Thông tin chung">
            <Row gutter={16}>
              <Col span={5}><Form.Item label="Mã RFQ"><Input disabled value={existing?.code ?? "RFQ-2026-0043 (tự động)"} /></Form.Item></Col>
              <Col span={5}><Form.Item label="Ngày lập"><Input disabled value={existing?.createdAt ?? dayjs().format(D)} /></Form.Item></Col>
              <Col span={5}><Form.Item label="Hạn trả lời báo giá" name="deadline" rules={[{ required: true, message: "Chọn hạn trả lời báo giá" },
                { validator: (_, v) => (!v || v.isAfter(dayjs(), "day") ? Promise.resolve() : Promise.reject(new Error("Hạn trả lời phải sau ngày hôm nay"))) }]}>
                <DatePicker format={D} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={9}><Form.Item label="Ghi chú" name="note"><Input /></Form.Item></Col>
            </Row>
          </Card>
          <Card title={<><span style={{ color: "#ff4d4f" }}>* </span>Mặt hàng cần báo giá</>} styles={{ body: { paddingTop: 0 } }}>
            <Table size="middle" pagination={false} dataSource={pool} rowKey="key" rowSelection={{ selectedRowKeys: sel, onChange: setSel }}
              columns={[
                { title: "PR nguồn", dataIndex: "pr" },
                { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
                { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
                { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt },
                { title: "Ngày cần hàng", dataIndex: "needed" },
              ]} />
            <Typography.Text className="hint" style={{ display: "block", marginTop: 12 }}>Các dòng cùng mặt hàng sẽ được cộng gộp số lượng khi gửi nhà cung cấp.</Typography.Text>
          </Card>
          <Card title="Nhà cung cấp nhận RFQ">
            <Form.Item label="Nhà cung cấp" name="suppliers" rules={[{ required: true, message: "Chọn ít nhất một nhà cung cấp" }]}
              extra="Danh sách chỉ gồm nhà cung cấp đang hợp tác." style={{ marginBottom: 0 }}>
              <Select mode="multiple" options={supplierOptions(true)} placeholder="Chọn NCC đang hoạt động" />
            </Form.Item>
          </Card>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button icon={<SaveOutlined />} onClick={() => save(false)}>Lưu nháp</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={() => save(true)}>Lưu và gửi RFQ</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-10 · Chi tiết RFQ (UC-06, UC-07) */
export function RFQDetail() {
  const { code } = useParams();
  const nav = useNavigate();
  const { modal, message } = App.useApp();
  const r = getRFQ(code) || RFQS[2];
  const quotes = QUOTES.filter((q) => q.rfq === r.code);
  const cancel = () => modal.confirm({ title: `Hủy ${r.code}?`, content: "Sau khi hủy, yêu cầu báo giá này sẽ không nhận thêm báo giá. Các mặt hàng trong đó có thể đưa vào yêu cầu báo giá khác.",
    okText: "Hủy RFQ", okButtonProps: { danger: true }, cancelText: "Quay lại", onOk: () => message.success("Đã hủy RFQ") });
  return (
    <div className="page-stack">
      <PageHead title={r.code} status={r.status} crumbs={[{ t: "Yêu cầu báo giá", to: "/rfq" }, r.code]}
        extra={r.status === "Đã gửi" && <>
          <Button danger icon={<CloseCircleOutlined />} onClick={cancel}>Hủy RFQ</Button>
          <Button icon={<PrinterOutlined />} onClick={() => nav(`/rfq/${r.code}/print`)}>Xem / In RFQ</Button>
          <Button type="primary" icon={<BarChartOutlined />} onClick={() => nav(`/rfq/${r.code}/compare`)}>So sánh báo giá</Button>
        </>} />
      <Card title="Thông tin chung">
        <Info column={5} items={[["Ngày lập", r.createdAt], ["Hạn trả lời", r.deadline], ["Người lập", r.creator], ["PR nguồn", r.sourcePRs.join(", ")], ["Ghi chú", dash(r.note)]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="item" dataSource={byItem(r.lines)}
          columns={[
            { title: "STT", width: 60, render: (_, __, i) => i + 1 },
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
            { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt },
            { title: "Ngày cần hàng", dataIndex: "needed" },
          ]} />
      </Card>
      <Card title="Nhà cung cấp nhận RFQ" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey={(x) => x} dataSource={r.suppliers}
          columns={[
            { title: "Nhà cung cấp", render: (s) => <Link to={`/suppliers/${s}`}>{supplier(s).name}</Link> },
            { title: "Thời điểm gửi", render: () => `${r.createdAt} 16:40` },
            { title: "Báo giá", render: (s) => { const q = quotes.find((x) => x.supplier === s); return q ? <Space><StatusTag s="Đã nhận" />{q.code}</Space> : <StatusTag s="Chưa nhận" />; } },
            { title: "Thao tác", render: (s) => { const q = quotes.find((x) => x.supplier === s);
              return q ? <Link to={`/quotes/new?rfq=${r.code}&supplier=${s}&view=1`}>Xem báo giá</Link> : <Link to={`/quotes/new?rfq=${r.code}&supplier=${s}`}>Nhập báo giá</Link>; } },
          ]} />
      </Card>
    </div>
  );
}

/* MH-11 · Nhập báo giá (UC-07) */
export function QuoteForm() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { message } = App.useApp();
  const r = getRFQ(params.get("rfq")) || RFQS[2];
  const sup = params.get("supplier") || "NCC-0004";
  const q = QUOTES.find((x) => x.rfq === r.code && x.supplier === sup);
  const rows = byItem(r.lines);
  const [form] = Form.useForm();
  const init = { receivedAt: q ? dayjs(q.receivedAt, D) : dayjs().add(2, "day"), supplierRef: q?.supplierRef ?? "", leadDays: q?.leadDays ?? null, payment: q?.payment ?? "",
    prices: Object.fromEntries(rows.map((l) => [l.item, q?.prices[l.item] ?? null])), skip: Object.fromEntries(rows.map((l) => [l.item, q ? !q.prices[l.item] : false])) };
  const vals = Form.useWatch([], form) || init;
  const total = rows.reduce((s, l) => s + (vals.skip?.[l.item] ? 0 : (vals.prices?.[l.item] || 0) * l.qty), 0);
  const save = async () => { try { await form.validateFields(); message.success("Đã lưu báo giá BG-2026-0053"); nav(`/rfq/${r.code}`); } catch { /* lỗi tại trường */ } };

  return (
    <div className="page-stack">
      <PageHead title={`Nhập báo giá – ${supplier(sup).name}`} crumbs={[{ t: r.code, to: `/rfq/${r.code}` }, "Nhập báo giá"]} />
      {q?.selected && <Alert type="info" showIcon message="Báo giá này đã được chọn để mua hàng nên không thể chỉnh sửa." />}
      <Form form={form} layout="vertical" requiredMark initialValues={init} disabled={!!q?.selected}>
        <div className="page-stack">
          <Card title="Thông tin báo giá">
            <Row gutter={16}>
              <Col span={6}><Form.Item label="Mã báo giá"><Input disabled value={q?.code ?? "BG-2026-0053 (tự động)"} /></Form.Item></Col>
              <Col span={6}><Form.Item label="RFQ"><Input disabled value={r.code} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Nhà cung cấp"><Input disabled value={supplier(sup).name} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày nhận" name="receivedAt" rules={[{ required: true, message: "Chọn ngày nhận báo giá" }]}><DatePicker format={D} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Số báo giá của NCC" name="supplierRef"><Input /></Form.Item></Col>
              <Col span={6}><Form.Item label="Thời gian giao (ngày)" name="leadDays"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={12}><Form.Item label="Điều kiện thanh toán" name="payment"><Input /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Đơn giá theo dòng hàng (đồng)" styles={{ body: { paddingTop: 0 } }}>
            <Table size="middle" pagination={false} rowKey="item" dataSource={rows}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={4}>Tổng giá trị báo giá</Table.Summary.Cell>
                  <Table.Summary.Cell index={4} align="right">{fmt(total)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={5} />
                </Table.Summary.Row>)}
              columns={[
                { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
                { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
                { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt },
                { title: <><span style={{ color: "#ff4d4f" }}>* </span>Đơn giá</>, width: 200, render: (_, l) => (
                  <Form.Item noStyle shouldUpdate>{() => {
                    const skip = form.getFieldValue(["skip", l.item]);
                    return <Form.Item name={["prices", l.item]} style={{ margin: 0 }}
                      rules={skip ? [] : [{ required: true, message: "Nhập đơn giá" }, { type: "number", min: 1, message: "Đơn giá phải lớn hơn 0" }]}>
                      <InputNumber disabled={skip || !!q?.selected} style={{ width: "100%" }} placeholder={skip ? "Không báo giá" : ""}
                        formatter={(v) => (v ? Number(v).toLocaleString("vi-VN") : "")} parser={(v) => v.replace(/\./g, "")} /></Form.Item>;
                  }}</Form.Item>) },
                { title: "Thành tiền", align: "right", render: (_, l) => vals.skip?.[l.item] ? "—" : fmt((vals.prices?.[l.item] || 0) * l.qty) },
                { title: "Không báo giá", align: "center", width: 130, render: (_, l) => <Form.Item name={["skip", l.item]} valuePropName="checked" style={{ margin: 0 }}><Checkbox /></Form.Item> },
              ]} />
          </Card>
          <Typography.Text className="hint">Thành tiền và tổng cộng được tính tự động. Mặt hàng nhà cung cấp không báo giá thì đánh dấu ô "Không báo giá".</Typography.Text>
          <div className="actions-bar">
            <Button disabled={false} onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button type="primary" icon={<SaveOutlined />} onClick={save}>Lưu báo giá</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-12 · Danh sách báo giá (UC-07) */
export function QuoteList() {
  return (
    <div className="page-stack">
      <PageHead title="Báo giá" crumbs={["NCC và báo giá", "Báo giá"]} />
      <Card>
        <Form layout="vertical"><Row gutter={16} align="bottom">
          <Col span={4}><Form.Item label="RFQ"><Select allowClear placeholder="Tất cả" options={RFQS.map((r) => ({ value: r.code, label: r.code }))} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Nhà cung cấp"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
          <Col span={4}><Form.Item label="PR"><Select allowClear placeholder="Tất cả" options={PRS.map((p) => ({ value: p.code, label: p.code }))} /></Form.Item></Col>
          <Col span={4}><Form.Item label="Mặt hàng"><Select allowClear placeholder="Tất cả" options={ITEMS.map((i) => ({ value: i.code, label: itemLabel(i.code) }))} /></Form.Item></Col>
          <Col span={4}><Form.Item label="Ngày nhận"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
          <Col flex="none"><Form.Item><Button type="primary" icon={<SearchOutlined />}>Tìm kiếm</Button></Form.Item></Col>
        </Row></Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={QUOTES} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} báo giá` }}
          columns={[
            { title: "Mã báo giá", dataIndex: "code", render: (v, q) => <Link to={`/quotes/new?rfq=${q.rfq}&supplier=${q.supplier}`}>{v}</Link> },
            { title: "RFQ", dataIndex: "rfq", render: (v) => <Link to={`/rfq/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", render: (s) => supplier(s).name },
            { title: "Ngày nhận", dataIndex: "receivedAt" },
            { title: "Dòng đã báo giá", align: "right", render: (_, q) => `${Object.keys(q.prices).length} / ${byItem(getRFQ(q.rfq).lines).length}` },
            { title: "Tổng giá trị", align: "right", render: (_, q) => fmt(byItem(getRFQ(q.rfq).lines).reduce((s, l) => s + (q.prices[l.item] || 0) * l.qty, 0)) },
            { title: "Thời gian giao", dataIndex: "leadDays", render: (d) => `${d} ngày` },
            { title: "Lựa chọn", dataIndex: "selected", render: (v) => <StatusTag s={v ? "Được chọn" : "Chưa chọn"} /> },
          ]} />
      </Card>
    </div>
  );
}

/* MH-13 · So sánh báo giá và lựa chọn NCC (UC-08, UC-09) */
export function Compare() {
  const { code } = useParams();
  const { message } = App.useApp();
  const nav = useNavigate();
  const r = getRFQ(code) || RFQS[2];
  const rows = byItem(r.lines);
  const quotes = QUOTES.filter((q) => q.rfq === r.code);
  const [shown, setShown] = useState(quotes.map((q) => q.supplier));
  const qs = quotes.filter((q) => shown.includes(q.supplier));
  const best = (it) => { const v = qs.filter((q) => q.prices[it]); return v.length ? v.reduce((a, b) => (a.prices[it] <= b.prices[it] ? a : b)).supplier : null; };
  const [pick, setPick] = useState(Object.fromEntries(rows.map((l) => [l.item, best(l.item)])));
  const chosen = [...new Set(Object.values(pick).filter(Boolean))];
  const [form] = Form.useForm();
  const short = (s) => supplier(s).name.replace(/^(Công ty (TNHH|CP) |Xưởng Phụ liệu )/, "");
  const fullLines = rows.length;

  const data = [
    ...rows.map((l) => ({ key: l.item, kind: "line", ...l })),
    { key: "total", kind: "total" }, { key: "count", kind: "count" }, { key: "terms", kind: "terms" },
  ];
  const cols = [
    { title: "Dòng hàng", width: 260, render: (_, d) => d.kind === "line" ? <>{itemLabel(d.item)}<div className="hint">{fmt(d.qty)} {item(d.item).unit}</div></>
      : <b>{{ total: "Tổng giá trị", count: "Dòng đã báo giá", terms: "Thời gian giao · Thanh toán" }[d.kind]}</b> },
    ...qs.map((q) => ({
      title: short(q.supplier), align: "right", render: (_, d) => {
        if (d.kind === "line") {
          const p = q.prices[d.item];
          if (!p) return <span className="hint">Không báo giá</span>;
          const isBest = best(d.item) === q.supplier;
          return <span style={{ fontWeight: isBest ? 600 : 400, color: isBest ? "#389E0D" : undefined }}>{fmt(p)}<div className="hint">{fmt(p * d.qty)}</div></span>;
        }
        if (d.kind === "total") {
          const n = Object.keys(q.prices).length;
          return <b>{fmt(rows.reduce((s, l) => s + (q.prices[l.item] || 0) * l.qty, 0))}{n < fullLines && <WarningFilled style={{ color: "#FAAD14", marginLeft: 6 }} />}</b>;
        }
        if (d.kind === "count") return `${Object.keys(q.prices).length} / ${fullLines}`;
        return `${q.leadDays} ngày · ${q.payment.replace("Chuyển khoản", "CK")}`;
      },
    })),
    { title: "NCC được chọn", width: 230, render: (_, d) => d.kind === "line"
      ? <Select style={{ width: "100%" }} value={pick[d.item]} onChange={(v) => setPick({ ...pick, [d.item]: v })} allowClear placeholder="Chưa chọn"
          options={qs.filter((q) => q.prices[d.item]).map((q) => ({ value: q.supplier, label: short(q.supplier) }))} /> : null },
  ];

  const confirm = async () => {
    try { await form.validateFields(); message.success(`Đã ghi nhận lựa chọn ${chosen.length} NCC cho ${Object.values(pick).filter(Boolean).length} dòng hàng`); nav("/proposals/new"); }
    catch { message.error("Vui lòng nhập lý do chọn cho từng nhà cung cấp"); }
  };

  return (
    <div className="page-stack">
      <PageHead title={`So sánh báo giá – ${r.code}`} crumbs={[{ t: r.code, to: `/rfq/${r.code}` }, "So sánh báo giá"]}
        extra={<Button type="primary" onClick={confirm}>Xác nhận lựa chọn</Button>} />
      <Card size="small">
        <Space><span>Hiển thị NCC:</span>
          <Checkbox.Group value={shown} onChange={setShown} options={quotes.map((q) => ({ value: q.supplier, label: short(q.supplier) }))} /></Space>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table size="middle" pagination={false} dataSource={data} columns={cols}
          rowClassName={(d) => (d.kind !== "line" ? "ant-table-summary" : "")} />
      </Card>
      <Alert type="warning" showIcon message={<>Giá thấp nhất của mỗi mặt hàng được tô xanh. <b>An Phát</b> chưa báo giá đủ các mặt hàng nên tổng giá trị chỉ tính phần đã báo.</>} />
      <Card title="Lý do lựa chọn (bắt buộc cho từng NCC được chọn)">
        <Form form={form} layout="vertical" requiredMark initialValues={{ "NCC-0001": "Giá thấp nhất cả hai dòng, đối tác ổn định" }}>
          {chosen.map((s) => (
            <Form.Item key={s} name={s} label={`Lý do chọn ${supplier(s).name}`} rules={[{ required: true, message: "Nhập lý do lựa chọn" }]}>
              <Input.TextArea autoSize={{ minRows: 2 }} />
            </Form.Item>
          ))}
        </Form>
        <Typography.Text className="hint">Bạn có thể chọn nhà cung cấp cho một phần mặt hàng; mặt hàng đã nằm trong đề xuất khác sẽ không chọn lại được.</Typography.Text>
      </Card>
    </div>
  );
}
