import { useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, App, Alert, Checkbox, Typography, Tag, Tooltip } from "antd";
import { PlusOutlined, SearchOutlined, SendOutlined, SaveOutlined, PrinterOutlined, BarChartOutlined, CloseCircleOutlined, WarningFilled, LockOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { api, useApi, isoDate } from "../api";
import { item, itemLabel, itemOptions, supplier, supplierOptions } from "../data/lookups";
import { PageHead, StatusTag, Info, Loading, CancelDialog, fmt, dash, searchable, useListFilters } from "../components/ui";

const D = "DD/MM/YYYY";
const inRange = (s, r) => !r || (s && dayjs(s, D) >= r[0].startOf("day") && dayjs(s, D) <= r[1].endOf("day"));
const short = (s) => supplier(s).name.replace(/^(Công ty (TNHH|CP) |Xưởng Phụ liệu )/, "");

/* MH-08 · Danh sách RFQ (UC-06) */
export function RFQList() {
  const nav = useNavigate();
  const q = useApi("/rfqs");
  const { form, f, setF, init, reset } = useListFilters((p) => ({ status: p.get("status"), waiting: p.get("waiting") === "1" || undefined, overdue: p.get("overdue") === "1" || undefined }));
  // "Đang chờ báo giá": đã gửi, còn hạn phản hồi và còn NCC chưa gửi báo giá (khớp thẻ ở Trang chủ)
  const waiting = (r) => r.status === "Đã gửi" && dayjs(r.deadline, D) >= dayjs().startOf("day") && r.quoteCount < r.suppliers.length;
  const overdue = (r) => r.status === "Đã gửi" && !!r.deadline && dayjs(r.deadline, D) < dayjs().startOf("day");
  const data = (q.data || []).filter((r) => (!f.code || r.code.includes(f.code.trim().toUpperCase())) && (!f.status || r.status === f.status)
    && (!f.sup || r.suppliers.includes(f.sup)) && inRange(r.deadline, f.deadline) && (!f.waiting || waiting(r)) && (!f.overdue || overdue(r)));
  return (
    <div className="page-stack">
      <PageHead title="Yêu cầu báo giá (RFQ)" crumbs={["NCC và báo giá", "Yêu cầu báo giá"]}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/rfq/new")}>Lập RFQ</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã RFQ" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={["Nháp", "Đã gửi", "Đã hủy"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={5}><Form.Item label="Hạn phản hồi" name="deadline"><DatePicker.RangePicker format={D} placeholder={["Từ ngày", "Đến ngày"]} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} {...searchable} /></Form.Item></Col>
            <Col flex="none"><Form.Item name="waiting" valuePropName="checked"><Checkbox>Chỉ RFQ đang chờ báo giá</Checkbox></Form.Item></Col>
            <Col flex="none"><Form.Item name="overdue" valuePropName="checked"><Checkbox>Chỉ RFQ quá hạn</Checkbox></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} loading={q.loading} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} RFQ` }}
          columns={[
            { title: "Mã RFQ", dataIndex: "code", render: (v, r) => <Link to={r.status === "Nháp" ? `/rfq/${v}/edit` : `/rfq/${v}`}>{v}</Link> },
            { title: "Ngày lập", dataIndex: "createdAt" },
            { title: "Hạn phản hồi", dataIndex: "deadline", render: dash },
            { title: "PR nguồn", dataIndex: "sourcePRs", className: "wrap", render: (a) => a.join(", ") },
            { title: "Số mặt hàng", align: "right", render: (_, r) => new Set(r.lines.map((l) => l.item)).size },
            { title: "NCC nhận", align: "right", render: (_, r) => r.suppliers.length },
            { title: "Báo giá đã nhận", align: "right", render: (_, r) => (r.status === "Nháp" ? "—" : `${r.quoteCount} / ${r.suppliers.length}`) },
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
  const ex = useApi(code ? `/rfqs/${code}` : null);
  const pool = useApi(code ? `/rfqs/pool?rfq=${code}` : "/rfqs/pool");
  if ((code && !ex.data) || !pool.data) return <Loading q={code && !ex.data ? ex : pool} />;
  return <RFQFormInner existing={ex.data} pool={pool.data} />;
}

function RFQFormInner({ existing, pool }) {
  const { message } = App.useApp();
  const nav = useNavigate();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const rows = existing ? [...existing.lines.map((l) => ({ id: l.prLineId, pr: l.pr, item: l.item, qty: l.qty, needed: l.needed })), ...pool] : pool;
  const [sel, setSel] = useState(existing ? existing.lines.map((l) => l.prLineId) : pool.map((l) => l.id));

  const save = async (send) => {
    try { await form.validateFields(send ? undefined : []); } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); return; }
    if (send && !sel.length) { message.error("Vui lòng chọn ít nhất một mặt hàng cần báo giá"); return; }
    const v = form.getFieldsValue();
    const body = { send, deadline: isoDate(v.deadline), note: v.note, suppliers: v.suppliers || [], lineIds: sel };
    setBusy(true);
    try {
      const r = existing ? await api("PUT", `/rfqs/${existing.code}`, body) : await api("POST", "/rfqs", body);
      message.success(send ? "Đã gửi yêu cầu báo giá cho các nhà cung cấp" : `Đã lưu nháp ${r.code}`);
      nav(send ? `/rfq/${r.code}` : "/rfq");
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="page-stack">
      <PageHead title={existing ? `Chỉnh sửa ${existing.code}` : "Lập yêu cầu báo giá"} status="Nháp" crumbs={[{ t: "Yêu cầu báo giá", to: "/rfq" }, existing ? existing.code : "Lập RFQ"]} />
      <Form form={form} layout="vertical" requiredMark
        initialValues={{ deadline: existing?.deadline ? dayjs(existing.deadline, D) : dayjs().add(5, "day"), note: existing?.note ?? "", suppliers: existing?.suppliers ?? [] }}>
        <div className="page-stack">
          <Card title="Thông tin chung">
            <Row gutter={16}>
              <Col span={5}><Form.Item label="Mã RFQ"><Input disabled value={existing?.code ?? "Tự động tạo khi lưu"} /></Form.Item></Col>
              <Col span={5}><Form.Item label="Ngày lập"><Input disabled value={existing?.createdAt ?? dayjs().format(D)} /></Form.Item></Col>
              <Col span={5}><Form.Item label="Hạn trả lời báo giá" name="deadline" rules={[{ required: true, message: "Chọn hạn trả lời báo giá" },
                { validator: (_, v) => (!v || v.isAfter(dayjs(), "day") ? Promise.resolve() : Promise.reject(new Error("Hạn trả lời phải sau ngày hôm nay"))) }]}>
                <DatePicker format={D} style={{ width: "100%" }} disabledDate={(d) => d && !d.isAfter(dayjs(), "day")} /></Form.Item></Col>
              <Col span={9}><Form.Item label="Ghi chú" name="note"><Input placeholder="Ví dụ: giao hàng tại Kho tổng Hà Nội" /></Form.Item></Col>
            </Row>
          </Card>
          <Card title={<><span style={{ color: "#ff4d4f" }}>* </span>Mặt hàng cần báo giá</>} styles={{ body: { paddingTop: 0 } }}>
            <Table size="middle" pagination={false} dataSource={rows} rowKey="id" rowSelection={{ selectedRowKeys: sel, onChange: setSel }}
              locale={{ emptyText: "Chưa có mặt hàng nào chờ báo giá. Hãy tổng hợp PR trước." }}
              columns={[
                { title: "PR nguồn", dataIndex: "pr" },
                { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
                { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
                { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt },
                { title: "Ngày cần hàng", dataIndex: "needed", render: dash },
              ]} />
            <Typography.Text className="hint" style={{ display: "block", marginTop: 12 }}>Các dòng cùng mặt hàng sẽ được cộng gộp số lượng khi gửi nhà cung cấp.</Typography.Text>
          </Card>
          <Card title="Nhà cung cấp nhận RFQ">
            <Form.Item label="Nhà cung cấp" name="suppliers" rules={[{ required: true, message: "Chọn ít nhất một nhà cung cấp" }]}
              extra="Danh sách chỉ gồm nhà cung cấp đang hợp tác." style={{ marginBottom: 0 }}>
              <Select mode="multiple" options={supplierOptions(true)} placeholder="Chọn nhà cung cấp" {...searchable} />
            </Form.Item>
          </Card>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button icon={<SaveOutlined />} loading={busy} onClick={() => save(false)}>Lưu nháp</Button>
            <Button type="primary" icon={<SendOutlined />} loading={busy} onClick={() => save(true)}>Lưu và gửi RFQ</Button>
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
  const { message } = App.useApp();
  const q = useApi(`/rfqs/${code}`);
  const [cancelOpen, setCancelOpen] = useState(false);
  if (!q.data) return <Loading q={q} />;
  const r = q.data;
  const doCancel = async (reason) => {
    try { await api("POST", `/rfqs/${r.code}/cancel`, { reason }); setCancelOpen(false); message.success("Đã hủy yêu cầu báo giá"); q.reload(); } catch (e) { message.error(e.message); }
  };
  const sent = r.status === "Đã gửi";
  return (
    <div className="page-stack">
      <PageHead title={r.code} status={r.status} crumbs={[{ t: "Yêu cầu báo giá", to: "/rfq" }, r.code]}
        extra={<>
          {(sent || r.status === "Nháp") && (r.quoteCount > 0
            ? <Tooltip title="Yêu cầu báo giá đã có báo giá được ghi nhận nên không hủy được"><Button danger disabled icon={<CloseCircleOutlined />}>Hủy RFQ</Button></Tooltip>
            : <Button danger icon={<CloseCircleOutlined />} onClick={() => setCancelOpen(true)}>Hủy RFQ</Button>)}
          {r.status !== "Đã hủy" && <Button icon={<PrinterOutlined />} onClick={() => nav(`/rfq/${r.code}/print`)}>Xem / In RFQ</Button>}
          {r.status === "Nháp" && <Button type="primary" onClick={() => nav(`/rfq/${r.code}/edit`)}>Chỉnh sửa</Button>}
          {sent && <Button type="primary" icon={<BarChartOutlined />} onClick={() => nav(`/rfq/${r.code}/compare`)}>So sánh báo giá</Button>}
        </>} />
      <Card title="Thông tin chung">
        <Info column={5} items={[["Ngày lập", r.createdAt], ["Hạn trả lời", dash(r.deadline)], ["Người lập", r.creator], ["PR nguồn", r.sourcePRs.join(", ")], ["Ghi chú", dash(r.note)]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="item" dataSource={r.items}
          columns={[
            { title: "STT", width: 60, render: (_, __, i) => i + 1 },
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
            { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt },
            { title: "Ngày cần hàng", dataIndex: "needed", render: dash },
          ]} />
      </Card>
      <Card title="Nhà cung cấp nhận RFQ" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="code" dataSource={r.supplierInfo}
          columns={[
            { title: "Nhà cung cấp", dataIndex: "code", render: (s) => <Link to={`/suppliers/${s}`}>{supplier(s).name}</Link> },
            { title: "Ngày gửi", dataIndex: "sentAt", render: dash },
            { title: "Báo giá", dataIndex: "quote", render: (v) => (v ? <Space><StatusTag s="Đã nhận" />{v}</Space> : <StatusTag s="Chưa nhận" />) },
            { title: "Thao tác", render: (_, s) => (!sent && !s.quote ? "—" : <Link to={`/quotes/new?rfq=${r.code}&supplier=${s.code}`}>{s.quote ? "Xem báo giá" : "Nhập báo giá"}</Link>) },
          ]} />
      </Card>
      <CancelDialog open={cancelOpen} title={`Hủy ${r.code}?`} okText="Hủy RFQ" onClose={() => setCancelOpen(false)} onConfirm={doCancel}
        warning="Yêu cầu báo giá đã hủy sẽ không nhận thêm báo giá." note="Các mặt hàng trong yêu cầu này có thể đưa vào yêu cầu báo giá khác." />
    </div>
  );
}

/* MH-11 · Nhập báo giá (UC-07) */
export function QuoteForm() {
  const [params] = useSearchParams();
  const q = useApi(`/rfqs/${params.get("rfq")}/quotes/${params.get("supplier")}`);
  if (!q.data) return <Loading q={q} />;
  return <QuoteFormInner d={q.data} />;
}

function QuoteFormInner({ d }) {
  const nav = useNavigate();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const q = d.quote;
  const rows = d.rows;
  const locked = !!q?.selected || d.rfqStatus !== "Đã gửi";
  const [form] = Form.useForm();
  const init = { receivedAt: q ? dayjs(q.receivedAt, D) : dayjs(), supplierRef: q?.supplierRef ?? "", leadDays: q?.leadDays ?? null, payment: q?.payment ?? "",
    prices: Object.fromEntries(rows.map((l) => [l.item, q?.prices[l.item] ?? null])), skip: Object.fromEntries(rows.map((l) => [l.item, q ? !!q.skip[l.item] : false])) };
  const vals = Form.useWatch([], form) || init;
  const total = rows.reduce((s, l) => s + (vals.skip?.[l.item] ? 0 : (vals.prices?.[l.item] || 0) * l.qty), 0);
  const save = async () => {
    let v; try { v = await form.validateFields(); } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); return; }
    setBusy(true);
    try {
      const r = await api("POST", `/rfqs/${d.rfq}/quotes/${d.supplier}`, { ...v, receivedAt: isoDate(v.receivedAt) });
      message.success(`Đã lưu báo giá ${r.code}`); nav(`/rfq/${d.rfq}`);
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page-stack">
      <PageHead title={`${q ? "Báo giá" : "Nhập báo giá"} – ${supplier(d.supplier).name}`} crumbs={[{ t: d.rfq, to: `/rfq/${d.rfq}` }, q ? q.code : "Nhập báo giá"]} />
      {q?.selected && <Alert type="info" showIcon message="Báo giá này đã được chọn để mua hàng nên không thể chỉnh sửa." />}
      <Form form={form} layout="vertical" requiredMark initialValues={init} disabled={locked}>
        <div className="page-stack">
          <Card title="Thông tin báo giá">
            <Row gutter={16}>
              <Col span={6}><Form.Item label="Mã báo giá"><Input disabled value={q?.code ?? "Tự động tạo khi lưu"} /></Form.Item></Col>
              <Col span={6}><Form.Item label="RFQ"><Input disabled value={d.rfq} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Nhà cung cấp"><Input disabled value={supplier(d.supplier).name} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày nhận" name="receivedAt" rules={[{ required: true, message: "Chọn ngày nhận báo giá" }]}>
                <DatePicker format={D} style={{ width: "100%" }} disabledDate={(x) => x && x.isAfter(dayjs(), "day")} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Số báo giá của NCC" name="supplierRef"><Input /></Form.Item></Col>
              <Col span={6}><Form.Item label="Thời gian giao (ngày)" name="leadDays"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={12}><Form.Item label="Điều kiện thanh toán" name="payment"><Input placeholder="Ví dụ: Chuyển khoản 30 ngày" /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Đơn giá theo mặt hàng (đồng)" styles={{ body: { paddingTop: 0 } }}>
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
                      <InputNumber disabled={skip || locked} style={{ width: "100%" }} placeholder={skip ? "Không báo giá" : ""}
                        formatter={(v) => (v ? Number(v).toLocaleString("vi-VN") : "")} parser={(v) => v.replace(/\./g, "")} /></Form.Item>;
                  }}</Form.Item>) },
                { title: "Thành tiền", align: "right", render: (_, l) => (vals.skip?.[l.item] ? "—" : fmt((vals.prices?.[l.item] || 0) * l.qty)) },
                { title: "Không báo giá", align: "center", width: 130, render: (_, l) => <Form.Item name={["skip", l.item]} valuePropName="checked" style={{ margin: 0 }}><Checkbox /></Form.Item> },
              ]} />
          </Card>
          <Typography.Text className="hint">Thành tiền và tổng cộng được tính tự động. Mặt hàng nhà cung cấp không báo giá thì đánh dấu ô "Không báo giá".</Typography.Text>
          <div className="actions-bar">
            <Button disabled={false} onClick={() => nav(-1)}>{locked ? "Quay lại" : "Hủy bỏ"}</Button>
            {!locked && <Button type="primary" icon={<SaveOutlined />} loading={busy} onClick={save}>Lưu báo giá</Button>}
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-12 · Danh sách báo giá (UC-07) */
export function QuoteList() {
  const q = useApi("/quotations");
  const { form, f, setF, init, reset } = useListFilters((p) => ({ rfq: p.get("rfq") }));
  const all = q.data || [];
  const data = all.filter((x) => (!f.rfq || x.rfq === f.rfq) && (!f.sup || x.supplier === f.sup) && (!f.pr || x.prs.includes(f.pr))
    && (!f.item || x.items.includes(f.item)) && inRange(x.receivedAt, f.date));
  return (
    <div className="page-stack">
      <PageHead title="Báo giá" crumbs={["NCC và báo giá", "Báo giá"]} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}><Row gutter={16} align="bottom">
          <Col span={4}><Form.Item label="RFQ" name="rfq"><Select allowClear placeholder="Tất cả" options={[...new Set(all.map((x) => x.rfq))].map((c) => ({ value: c, label: c }))} {...searchable} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} {...searchable} /></Form.Item></Col>
          <Col span={4}><Form.Item label="PR" name="pr"><Select allowClear placeholder="Tất cả" options={[...new Set(all.flatMap((x) => x.prs))].sort().map((c) => ({ value: c, label: c }))} {...searchable} /></Form.Item></Col>
          <Col span={4}><Form.Item label="Mặt hàng" name="item"><Select allowClear placeholder="Tất cả" options={itemOptions()} {...searchable} /></Form.Item></Col>
          <Col span={4}><Form.Item label="Ngày nhận" name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
          <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
        </Row></Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} loading={q.loading} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} báo giá` }}
          columns={[
            { title: "Mã báo giá", dataIndex: "code", render: (v, x) => <Link to={`/quotes/new?rfq=${x.rfq}&supplier=${x.supplier}`}>{v}</Link> },
            { title: "RFQ", dataIndex: "rfq", render: (v) => <Link to={`/rfq/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", className: "wrap", render: (s) => supplier(s).name },
            { title: "Ngày nhận", dataIndex: "receivedAt" },
            { title: "Mặt hàng đã báo giá", align: "right", render: (_, x) => `${x.quotedLines} / ${x.totalLines}` },
            { title: "Tổng giá trị", dataIndex: "total", align: "right", render: fmt },
            { title: "Thời gian giao", dataIndex: "leadDays", render: (d) => (d == null ? "—" : `${d} ngày`) },
            { title: "Lựa chọn", dataIndex: "selected", render: (v) => <StatusTag s={v ? "Được chọn" : "Chưa chọn"} /> },
          ]} />
      </Card>
    </div>
  );
}

/* MH-13 · So sánh báo giá và lựa chọn NCC (UC-08, UC-09) */
export function Compare() {
  const { code } = useParams();
  const q = useApi(`/rfqs/${code}/compare`);
  if (!q.data) return <Loading q={q} />;
  return <CompareInner d={q.data} />;
}

function CompareInner({ d }) {
  const { message } = App.useApp();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const rows = d.rows;
  const quotes = d.quotes;
  const [shown, setShown] = useState(quotes.map((x) => x.supplier));
  const qs = quotes.filter((x) => shown.includes(x.supplier));
  const best = (it) => { const v = qs.filter((x) => x.prices[it]); return v.length ? v.reduce((a, b) => (a.prices[it] <= b.prices[it] ? a : b)).supplier : null; };
  const [pick, setPick] = useState(() => Object.fromEntries(rows.map((l) => [l.item, d.picks[l.item] ?? best(l.item)])));
  const chosen = [...new Set(Object.values(pick).filter(Boolean))];
  const [form] = Form.useForm();
  const fullLines = rows.length;
  const quoted = (x) => Object.values(x.prices).filter((p) => p != null).length;
  const partial = quotes.filter((x) => quoted(x) < fullLines);

  const data = [...rows.map((l) => ({ key: l.item, kind: "line", ...l })), { key: "total", kind: "total" }, { key: "count", kind: "count" }, { key: "terms", kind: "terms" }];
  const cols = [
    { title: "Mặt hàng", width: 260, render: (_, r) => (r.kind === "line" ? <>{itemLabel(r.item)}<div className="hint">{fmt(r.qty)} {item(r.item).unit}</div></>
      : <b>{{ total: "Tổng giá trị", count: "Mặt hàng đã báo giá", terms: "Thời gian giao · Thanh toán" }[r.kind]}</b>) },
    ...qs.map((x) => ({
      title: short(x.supplier), align: "right", render: (_, r) => {
        if (r.kind === "line") {
          const p = x.prices[r.item];
          if (!p) return <span className="hint">Không báo giá</span>;
          const isBest = best(r.item) === x.supplier;
          return <span style={{ fontWeight: isBest ? 600 : 400, color: isBest ? "#389E0D" : undefined }}>{fmt(p)}<div className="hint">{fmt(p * r.qty)}</div></span>;
        }
        if (r.kind === "total") return <b>{fmt(rows.reduce((s, l) => s + (x.prices[l.item] || 0) * l.qty, 0))}{quoted(x) < fullLines && <WarningFilled style={{ color: "#FAAD14", marginLeft: 6 }} />}</b>;
        if (r.kind === "count") return `${quoted(x)} / ${fullLines}`;
        return [x.leadDays != null ? `${x.leadDays} ngày` : null, (x.payment || "").replace("Chuyển khoản", "CK")].filter(Boolean).join(" · ") || "—";
      },
    })),
    { title: "NCC được chọn", width: 230, render: (_, r) => (r.kind === "line"
      ? (d.locked[r.item] ? <Space><LockOutlined /><span>{short(pick[r.item])}</span><Tag style={{ marginInlineEnd: 0 }}>Đã lập đề xuất</Tag></Space>
        : <Select style={{ width: "100%" }} value={pick[r.item]} onChange={(v) => setPick({ ...pick, [r.item]: v ?? null })} allowClear placeholder="Chưa chọn"
            options={qs.filter((x) => x.prices[r.item]).map((x) => ({ value: x.supplier, label: short(x.supplier) }))} />) : null) },
  ];

  const confirm = async () => {
    try { await form.validateFields(); } catch { message.error("Vui lòng nhập lý do chọn cho từng nhà cung cấp"); return; }
    setBusy(true);
    try {
      await api("POST", `/rfqs/${d.code}/selection`, { picks: pick, reasons: form.getFieldsValue() });
      message.success(`Đã ghi nhận lựa chọn ${chosen.length} nhà cung cấp`); nav("/proposals/new");
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page-stack">
      <PageHead title={`So sánh báo giá – ${d.code}`} crumbs={[{ t: d.code, to: `/rfq/${d.code}` }, "So sánh báo giá"]}
        extra={quotes.length > 0 && d.status === "Đã gửi" && <Button type="primary" loading={busy} onClick={confirm}>Xác nhận lựa chọn</Button>} />
      {!quotes.length ? <Alert type="info" showIcon message="Chưa có báo giá nào cho yêu cầu này. Hãy nhập báo giá của nhà cung cấp trước khi so sánh." /> : <>
        {quotes.length === 1 && <Alert type="warning" showIcon message="Mới có một báo giá nên chưa đủ cơ sở so sánh."
          description="Bạn vẫn có thể chọn nhà cung cấp này nếu cần mua gấp, hoặc chờ thêm báo giá từ các nhà cung cấp khác." />}
        <Card size="small">
          <Space><span>Hiển thị NCC:</span>
            <Checkbox.Group value={shown} onChange={setShown} options={quotes.map((x) => ({ value: x.supplier, label: short(x.supplier) }))} /></Space>
        </Card>
        <Card styles={{ body: { padding: 0 } }}>
          <Table size="middle" pagination={false} dataSource={data} columns={cols} rowClassName={(r) => (r.kind !== "line" ? "ant-table-summary" : "")} />
        </Card>
        <Alert type="warning" showIcon message={<>Giá thấp nhất của mỗi mặt hàng được tô xanh.{partial.length > 0 && <> <b>{partial.map((x) => short(x.supplier)).join(", ")}</b> chưa báo giá đủ các mặt hàng nên tổng giá trị chỉ tính phần đã báo.</>}</>} />
        <Card title="Lý do lựa chọn (bắt buộc cho từng NCC được chọn)">
          <Form form={form} layout="vertical" requiredMark initialValues={d.reasons}>
            {chosen.map((s) => (
              <Form.Item key={s} name={s} label={`Lý do chọn ${supplier(s).name}`} rules={[{ required: true, message: "Nhập lý do lựa chọn" }]}>
                <Input.TextArea autoSize={{ minRows: 2 }} />
              </Form.Item>
            ))}
          </Form>
          <Typography.Text className="hint">Bạn có thể chọn nhà cung cấp cho một phần mặt hàng; mặt hàng đã nằm trong đề xuất sẽ không chọn lại được.</Typography.Text>
        </Card>
      </>}
    </div>
  );
}
