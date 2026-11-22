import { useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, App, Alert, Typography, Tabs, Checkbox } from "antd";
import { SearchOutlined, SaveOutlined, CheckOutlined, PlusOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { api, useApi, isoDate } from "../api";
import { item, itemLabel, itemOptions, supplier, supplierOptions, warehouses } from "../data/lookups";
import { PageHead, StatusTag, Info, HistoryTable, Loading, fmt, dash, searchable, rangeParam, useListFilters } from "../components/ui";

const D = "DD/MM/YYYY";
const inRange = (s, r) => !r || (dayjs(s, D) >= r[0].startOf("day") && dayjs(s, D) <= r[1].endOf("day"));

/* MH-20 · Danh sách phiếu nhận hàng (UC-21, UC-22) */
export function GRList() {
  const nav = useNavigate();
  const q = useApi("/grs");
  const { form, f, setF, init, reset } = useListFilters((p) => ({ status: p.get("status"), inspected: rangeParam(p.get("inspected")) }));
  const data = (q.data || []).filter((g) => (!f.code || g.code.includes(f.code.trim().toUpperCase())) && (!f.po || g.po.includes(f.po.trim().toUpperCase()))
    && (!f.status || g.status === f.status) && (!f.sup || g.supplier === f.sup) && inRange(g.receivedAt, f.date) && (!f.inspected || (g.inspectedAt && inRange(g.inspectedAt, f.inspected))));
  return (
    <div className="page-stack">
      <PageHead title="Phiếu nhận hàng (GR)" crumbs={["Nhận hàng", "Phiếu nhận hàng"]}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/po")}>Ghi nhận nhận hàng</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã GR" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={4}><Form.Item label="Mã PO" name="po"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={["Chờ kiểm tra", "Đã kiểm tra"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Ngày nhận" name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Ngày kiểm tra" name="inspected"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} loading={q.loading} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} phiếu` }}
          columns={[
            { title: "Mã GR", dataIndex: "code", render: (v, g) => <Link to={g.status === "Chờ kiểm tra" ? `/gr/${v}/inspect` : `/gr/${v}`}>{v}</Link> },
            { title: "Mã PO", dataIndex: "po", render: (v) => <Link to={`/po/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", className: "wrap", render: (s) => supplier(s).name },
            { title: "Ngày nhận", dataIndex: "receivedAt" }, { title: "Kho nhận", dataIndex: "warehouse" },
            { title: "Số phiếu giao", dataIndex: "deliveryRef", render: dash },
            { title: "Số dòng", align: "right", render: (_, g) => g.lines.length },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, g) => (g.status === "Chờ kiểm tra"
              ? <Space split="·"><Link to={`/gr/new?po=${g.po}&gr=${g.code}`}>Sửa</Link><Link to={`/gr/${g.code}/inspect`}>Kiểm tra</Link></Space> : <Link to={`/gr/${g.code}`}>Xem</Link>) },
          ]} />
      </Card>
      <Typography.Text className="hint">Phiếu đã kiểm tra thì không chỉnh sửa được. Để ghi nhận hàng mới về, chọn đơn mua hàng trong mục PO cần nhận.</Typography.Text>
    </div>
  );
}

/* MH-21 · Ghi nhận nhận hàng theo PO (UC-21) */
export function GRForm() {
  const [params] = useSearchParams();
  const gr = params.get("gr");
  const q = useApi(`/grs/prefill?po=${params.get("po")}${gr ? `&gr=${gr}` : ""}`);
  if (!q.data) return <Loading q={q} />;
  return <GRFormInner d={q.data} />;
}

function GRFormInner({ d }) {
  const nav = useNavigate();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const ex = d.gr;
  const rows = d.rows;
  const initQty = Object.fromEntries(rows.map((r) => [r.poLineId, ex ? (ex.lines.find((l) => l.poLineId === r.poLineId)?.delivered ?? 0) : null]));
  const save = async (inspect) => {
    let v; try { v = await form.validateFields(); } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); return; }
    const body = { ...v, po: d.po, receivedAt: isoDate(v.receivedAt) };
    setBusy(true);
    try {
      const r = ex ? await api("PUT", `/grs/${ex.code}`, body) : await api("POST", "/grs", body);
      message.success(`Đã lưu phiếu nhận hàng ${r.code}, chờ kiểm tra`);
      nav(inspect ? `/gr/${r.code}/inspect` : "/gr");
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="page-stack">
      <PageHead title={ex ? `Sửa phiếu nhận hàng ${ex.code}` : `Ghi nhận nhận hàng – ${d.po}`} status={ex ? ex.status : d.status} crumbs={[{ t: "PO cần nhận", to: "/po" }, { t: d.po, to: `/po/${d.po}` }, "Ghi nhận nhận hàng"]} />
      <Form form={form} layout="vertical" requiredMark
        initialValues={{ receivedAt: ex ? dayjs(ex.receivedAt, D) : dayjs(), deliveryRef: ex?.deliveryRef ?? "", warehouse: ex?.warehouse ?? d.location, note: ex?.note ?? "", qty: initQty }}>
        <div className="page-stack">
          <Card title="Thông tin phiếu nhận hàng">
            <Row gutter={16}>
              <Col span={6}><Form.Item label="Mã GR"><Input disabled value={ex?.code ?? "Tự động tạo khi lưu"} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Nhà cung cấp"><Input disabled value={supplier(d.supplier).name} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày nhận" name="receivedAt" rules={[{ required: true, message: "Chọn ngày nhận" },
                { validator: (_, v) => (!v || !v.isAfter(dayjs(), "day") ? Promise.resolve() : Promise.reject(new Error("Ngày nhận không được sau ngày hôm nay"))) }]}>
                <DatePicker format={D} style={{ width: "100%" }} disabledDate={(x) => x && x.isAfter(dayjs(), "day")} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Số phiếu giao hàng của NCC" name="deliveryRef"><Input /></Form.Item></Col>
              <Col span={6}><Form.Item label="Kho tiếp nhận" name="warehouse" rules={[{ required: true, message: "Chọn kho tiếp nhận" }]} style={{ marginBottom: 0 }}>
                <Select options={warehouses().map((w) => ({ value: w, label: w }))} /></Form.Item></Col>
              <Col span={18}><Form.Item label="Ghi chú" name="note" style={{ marginBottom: 0 }}><Input /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Số lượng giao lần này" styles={{ body: { paddingTop: 0 } }}>
            <Table size="middle" pagination={false} rowKey="poLineId" dataSource={rows}
              columns={[
                { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "ĐVT", dataIndex: "item", render: (c) => item(c).unit },
                { title: "Đặt", dataIndex: "qty", align: "right", render: fmt }, { title: "Đã nhận (đạt)", dataIndex: "received", align: "right", render: fmt },
                { title: "Đang chờ kiểm tra", dataIndex: "wait", align: "right", render: fmt }, { title: "Còn lại", dataIndex: "left", align: "right", render: (v) => <b>{fmt(v)}</b> },
                { title: <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng giao lần này</>, width: 200, render: (_, r) => (
                  <Form.Item name={["qty", String(r.poLineId)]} style={{ margin: 0 }} rules={[{ required: true, message: "Nhập số lượng (0 nếu không giao)" },
                    { type: "number", min: 0, max: r.left, message: `Vượt quá số còn phải nhận (tối đa ${fmt(r.left)})` }]}>
                    <InputNumber style={{ width: "100%" }} min={0} /></Form.Item>) },
              ]} />
          </Card>
          <Typography.Text className="hint">"Còn lại" là số lượng nhà cung cấp còn phải giao. Mặt hàng không giao lần này thì nhập 0.</Typography.Text>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button icon={<SaveOutlined />} loading={busy} onClick={() => save(false)}>Lưu</Button>
            <Button type="primary" icon={<CheckOutlined />} loading={busy} onClick={() => save(true)}>Lưu và kiểm tra ngay</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-22 · Kiểm tra hàng nhận (UC-22, UC-23); chế độ xem khi phiếu Đã kiểm tra */
export function GRInspect({ readOnly }) {
  const { code } = useParams();
  const q = useApi(`/grs/${code}`);
  const poq = useApi(q.data ? `/pos/${q.data.po}` : null);
  if (!q.data || !poq.data) return <Loading q={q.data ? poq : q} />;
  return <GRInspectInner g={q.data} p={poq.data} readOnly={readOnly} />;
}

function GRInspectInner({ g, p, readOnly }) {
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const view = readOnly || g.status === "Đã kiểm tra";
  const [form] = Form.useForm();
  const key = (l) => String(l.poLineId);
  const init = Object.fromEntries(g.lines.map((l) => [key(l), { passed: l.passed ?? l.delivered, reason: l.reason || "" }]));
  const vals = Form.useWatch([], form) || init;
  const passedOf = (l) => vals[key(l)]?.passed ?? 0;
  const sumFailed = g.lines.reduce((s, l) => s + l.delivered - passedOf(l), 0);
  const after = p.lines.map((pl) => { const gl = g.lines.find((l) => l.poLineId === pl.id); return { ...pl, after: pl.received + (gl ? passedOf(gl) : 0) }; });
  const allDone = after.every((x) => x.after >= x.qty);
  const confirm = async () => {
    let v; try { v = await form.validateFields(); } catch { message.error("Vui lòng nhập nguyên nhân cho hàng không đạt"); return; }
    modal.confirm({ title: "Xác nhận kết quả kiểm tra?", content: "Sau khi xác nhận, kết quả kiểm tra sẽ không chỉnh sửa được nữa.", okText: "Xác nhận", cancelText: "Quay lại",
      onOk: async () => { try { await api("POST", `/grs/${g.code}/inspect`, { lines: v }); message.success("Đã lưu kết quả kiểm tra"); nav(`/gr/${g.code}`); } catch (e) { message.error(e.message); } } });
  };
  return (
    <div className="page-stack">
      <PageHead title={view ? g.code : `Kiểm tra hàng – ${g.code}`} status={g.status}
        crumbs={[{ t: "Phiếu nhận hàng", to: "/gr" }, g.code, ...(view ? [] : ["Kiểm tra"])]}
        extra={!view && <Button onClick={() => nav(`/gr/new?po=${g.po}&gr=${g.code}`)}>Sửa phiếu</Button>} />
      <Card title="Đối chiếu với PO">
        <Info column={6} items={[["PO", <Link to={`/po/${p.code}`}>{p.code}</Link>], ["Nhà cung cấp", supplier(p.supplier).name], ["Ngày nhận", g.receivedAt], ["Kho nhận", g.warehouse], ["Số phiếu giao", dash(g.deliveryRef)], ["Người nhận", g.creator]]} />
      </Card>
      <Form form={form} layout="vertical" initialValues={init} disabled={view}>
        <Card title="Kết quả kiểm tra" styles={{ body: { paddingTop: 0 } }}>
          <Table size="middle" pagination={false} rowKey="poLineId" dataSource={g.lines}
            columns={[
              { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "ĐVT", dataIndex: "item", render: (c) => item(c).unit },
              { title: "Đặt", dataIndex: "ordered", align: "right", render: fmt }, { title: "Đã nhận trước", dataIndex: "receivedBefore", align: "right", render: fmt },
              { title: "Giao lần này", dataIndex: "delivered", align: "right", render: fmt },
              { title: view ? "Số lượng đạt" : <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng đạt</>, width: 140, render: (_, l) => (
                <Form.Item name={[key(l), "passed"]} style={{ margin: 0 }} rules={[{ required: true, message: "Nhập số lượng đạt" }, { type: "number", min: 0, max: l.delivered, message: `Nhập từ 0 đến ${fmt(l.delivered)}` }]}>
                  <InputNumber style={{ width: "100%" }} min={0} /></Form.Item>) },
              { title: "Không đạt", align: "right", render: (_, l) => { const f = l.delivered - passedOf(l); return <span style={{ color: f > 0 ? "#cf1322" : undefined, fontWeight: f > 0 ? 500 : 400 }}>{fmt(f)}</span>; } },
              { title: view ? "Nguyên nhân không đạt" : <><span style={{ color: "#ff4d4f" }}>* </span>Nguyên nhân không đạt</>, width: 300, render: (_, l) => (
                <Form.Item noStyle shouldUpdate>{() => {
                  const failed = l.delivered - (form.getFieldValue([key(l), "passed"]) ?? 0);
                  return <Form.Item name={[key(l), "reason"]} style={{ margin: 0 }} rules={failed > 0 ? [{ required: true, message: "Vui lòng nhập nguyên nhân" }] : []}>
                    <Input disabled={view || failed <= 0} placeholder={failed > 0 ? "Nhập nguyên nhân" : "—"} /></Form.Item>; }}</Form.Item>) },
            ]} />
        </Card>
      </Form>
      {!view && <Alert type="info" showIcon message="Sau khi xác nhận"
        description={<>Số hàng đạt của đơn {p.code} sẽ là {after.map((x, i) => <span key={x.id}>{i > 0 && ", "}<b>{fmt(x.after)} / {fmt(x.qty)} {item(x.item).unit.toLowerCase()}</b>{after.length > 1 && ` ${x.item}`}</span>)}
          {allDone ? ", đơn hàng đã nhận đủ." : ", nhà cung cấp còn phải giao tiếp phần còn lại."}{sumFailed > 0 && <> Hàng không đạt ({fmt(sumFailed)}) sẽ được lưu lại để theo dõi đổi trả.</>}</>} />}
      {!view && <Typography.Text className="hint">Số lượng không đạt được tính tự động từ số lượng giao và số lượng đạt.</Typography.Text>}
      {!view && <div className="actions-bar"><Button onClick={() => nav(-1)}>Hủy bỏ</Button><Button type="primary" icon={<CheckOutlined />} onClick={confirm}>Xác nhận kết quả kiểm tra</Button></div>}
      {view && g.history && <Card styles={{ body: { paddingTop: 4 } }}><Tabs items={[{ key: "h", label: "Lịch sử trạng thái", children: <HistoryTable rows={g.history} /> }]} /></Card>}
    </div>
  );
}

/* MH-23 · Theo dõi đổi trả / bổ sung (UC-24*, mức Could) */
export function Returns() {
  const q = useApi("/rejected-items");
  const { form, f, setF, init, reset } = useListFilters((p) => ({ pending: p.get("pending") === "1" || undefined }));
  const data = (q.data || []).filter((r) => (!f.po || r.po.includes(f.po.trim().toUpperCase())) && (!f.sup || r.sup === f.sup) && (!f.item || r.item === f.item) && inRange(r.at, f.date)
    && (!f.pending || r.left > 0));
  return (
    <div className="page-stack">
      <PageHead title="Theo dõi đổi trả / bổ sung hàng" crumbs={["Nhận hàng", "Đổi trả – bổ sung"]} />
      <Alert type="info" showIcon message="Danh sách hàng không đạt được ghi nhận khi kiểm tra. Chức năng xử lý đổi trả với nhà cung cấp sẽ được bổ sung trong phiên bản tiếp theo." />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}><Row gutter={16} align="bottom">
          <Col span={4}><Form.Item label="Mã PO" name="po"><Input allowClear /></Form.Item></Col>
          <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} {...searchable} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Mặt hàng" name="item"><Select allowClear placeholder="Tất cả" options={itemOptions()} {...searchable} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Ngày ghi nhận" name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
          <Col flex="none"><Form.Item name="pending" valuePropName="checked"><Checkbox>Chỉ dòng còn phải giao bù</Checkbox></Form.Item></Col>
          <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
        </Row></Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey={(r) => r.gr + r.item} dataSource={data} loading={q.loading} pagination={{ pageSize: 10 }} locale={{ emptyText: "Chưa có hàng không đạt" }}
          columns={[
            { title: "Ngày ghi nhận", dataIndex: "at" }, { title: "GR", dataIndex: "gr", render: (v) => <Link to={`/gr/${v}`}>{v}</Link> }, { title: "PO", dataIndex: "po", render: (v) => <Link to={`/po/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "sup", className: "wrap", render: (s) => supplier(s).name }, { title: "Mặt hàng", dataIndex: "item", className: "wrap", render: itemLabel },
            { title: "Số lượng không đạt", dataIndex: "failed", align: "right", render: fmt }, { title: "Nguyên nhân", dataIndex: "reason", className: "wrap" },
            { title: "Còn phải giao bù", dataIndex: "left", align: "right", render: (v) => (v ? <b style={{ color: "#d46b08" }}>{fmt(v)}</b> : <span className="hint">0 (đã giao bù)</span>) },
          ]} />
      </Card>
    </div>
  );
}
