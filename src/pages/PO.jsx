import { useState } from "react";
import { AutoComplete, Card, Form, Input, Select, DatePicker, Button, Table, Row, Col, Space, App, Modal, Tabs, Typography, Progress, Alert } from "antd";
import { SearchOutlined, SaveOutlined, SendOutlined, PrinterOutlined, EditOutlined, InboxOutlined, StopOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../auth";
import { api, useApi, isoDate } from "../api";
import { ROLES, WAREHOUSE_ADDR } from "../data/constants";
import { item, itemLabel, supplier, supplierOptions, warehouses } from "../data/lookups";
import { PageHead, StatusTag, Info, HistoryTable, Loading, fmt, dash, searchable, matchOption, useListFilters } from "../components/ui";

const D = "DD/MM/YYYY";
const inRange = (s, r) => !r || (s && dayjs(s, D) >= r[0].startOf("day") && dayjs(s, D) <= r[1].endOf("day"));
const progress = (p) => {
  const o = p.lines.reduce((s, l) => s + l.qty, 0);
  const r = p.lines.reduce((s, l) => s + l.received, 0);
  return o ? Math.round((r / o) * 100) : 0;
};

/* MH-17 · Danh sách PO / PO cần nhận (UC-19, UC-21) */
export function POList() {
  const { user } = useAuth();
  const isKho = user.role === ROLES.KHO;
  const q = useApi("/pos");
  const { form, f, setF, init, reset } = useListFilters((p) => ({ status: p.get("status") }));
  const srcOptions = [...new Set((q.data || []).flatMap((p) => [p.proposal, ...p.sourcePRs]))].sort().reverse().map((c) => ({ value: c, label: c }));
  const data = (q.data || []).filter((p) => (!f.code || p.code.includes(f.code.trim().toUpperCase())) && (!f.status || p.status === f.status) && (!f.sup || p.supplier === f.sup)
    && (!f.src || [p.proposal, ...p.sourcePRs].some((x) => x.includes(f.src.trim().toUpperCase()))) && inRange(isKho ? p.expectedDate : p.createdAt, f.date));
  return (
    <div className="page-stack">
      <PageHead title={isKho ? "PO cần nhận" : "Đơn mua hàng (PO)"} crumbs={["Đơn mua hàng", isKho ? "PO cần nhận" : "Đơn mua hàng"]} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã PO" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} {...searchable} /></Form.Item></Col>
            {!isKho && <Col span={4}><Form.Item label="Đề xuất / PR nguồn" name="src"><AutoComplete allowClear placeholder="Gõ hoặc chọn mã" options={srcOptions} filterOption={matchOption} /></Form.Item></Col>}
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả"
              options={(isKho ? ["Đã gửi NCC", "Nhận một phần"] : ["Đã tạo", "Đã gửi NCC", "Nhận một phần", "Hoàn tất", "Đã hủy"]).map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={4}><Form.Item label={isKho ? "Ngày giao dự kiến" : "Ngày tạo"} name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} loading={q.loading} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} PO` }}
          locale={{ emptyText: isKho ? "Hiện không có đơn mua hàng nào chờ nhận" : "Chưa có đơn mua hàng" }}
          columns={[
            { title: "Mã PO", dataIndex: "code", render: (v) => <Link to={`/po/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", className: "wrap", render: (s) => supplier(s).name },
            ...(isKho ? [{ title: "Kho nhận", dataIndex: "location" }] : [{ title: "Đề xuất", dataIndex: "proposal" }, { title: "Tổng giá trị", dataIndex: "total", align: "right", render: fmt }, { title: "Ngày tạo", dataIndex: "createdAt" }]),
            { title: "Ngày giao dự kiến", dataIndex: "expectedDate" },
            { title: "Tiến độ nhận", width: 160, render: (_, p) => <Progress percent={progress(p)} size="small" status={p.status === "Hoàn tất" ? "success" : "normal"} /> },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, p) => (isKho ? <Link to={`/gr/new?po=${p.code}`}>Ghi nhận nhận hàng</Link>
              : p.status === "Đã tạo" ? <Space split="·"><Link to={`/po/${p.code}/edit`}>Sửa</Link><Link to={`/po/${p.code}`}>Phát hành</Link></Space> : <Link to={`/po/${p.code}`}>Xem</Link>) },
          ]} />
      </Card>
      <Typography.Text className="hint">{isKho ? "Danh sách gồm các đơn mua hàng đang chờ giao hoặc mới giao một phần." : "Để tạo PO mới, mở một đề xuất đã được phê duyệt và chọn Tạo PO."}</Typography.Text>
    </div>
  );
}

/* MH-18 · Tạo / sửa PO từ đề xuất (UC-16, UC-17) */
export function POForm() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const q = useApi(code ? `/pos/${code}` : `/pos/prefill?proposal=${params.get("proposal")}`);
  if (!q.data) return <Loading q={q} />;
  return <POFormInner d={q.data} existing={code ? q.data : null} />;
}

function POFormInner({ d, existing }) {
  const nav = useNavigate();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const total = d.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const [form] = Form.useForm();
  const save = async () => {
    let v; try { v = await form.validateFields(); } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); return; }
    const body = { ...v, expectedDate: isoDate(v.expectedDate), proposal: d.proposal };
    setBusy(true);
    try {
      const r = existing ? await api("PUT", `/pos/${existing.code}`, body) : await api("POST", "/pos", body);
      message.success(existing ? `Đã cập nhật ${r.code}` : `Đã tạo ${r.code}`); nav(`/po/${r.code}`);
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="page-stack">
      <PageHead title={existing ? `Chỉnh sửa ${existing.code}` : `Tạo PO từ đề xuất ${d.proposal}`} status="Đã tạo"
        crumbs={existing ? [{ t: "Đơn mua hàng", to: "/po" }, { t: existing.code, to: `/po/${existing.code}` }, "Chỉnh sửa"] : [{ t: "Đề xuất mua hàng", to: "/proposals" }, { t: d.proposal, to: `/proposals/${d.proposal}` }, "Tạo PO"]} />
      <Card title="Thông tin kế thừa từ đề xuất (chỉ xem)">
        <Row gutter={16}>
          <Col span={5}><Form.Item label="Mã PO" layout="vertical"><Input disabled value={existing?.code ?? "Tự động tạo khi lưu"} /></Form.Item></Col>
          <Col span={7}><Form.Item label="Nhà cung cấp" layout="vertical"><Input disabled value={supplier(d.supplier).name} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Đề xuất" layout="vertical"><Input disabled value={d.proposal} /></Form.Item></Col>
          <Col span={7}><Form.Item label="Điều kiện thanh toán" layout="vertical"><Input disabled value={d.payment || "—"} /></Form.Item></Col>
        </Row>
        <Table size="middle" pagination={false} rowKey="id" dataSource={d.lines}
          summary={() => (<Table.Summary.Row><Table.Summary.Cell index={0} colSpan={4}>Tổng giá trị PO</Table.Summary.Cell><Table.Summary.Cell index={4} align="right">{fmt(total)}</Table.Summary.Cell></Table.Summary.Row>)}
          columns={[
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt }, { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
            { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) },
          ]} />
      </Card>
      <Form form={form} layout="vertical" requiredMark
        initialValues={{ location: existing?.location ?? warehouses()[0], expectedDate: existing ? dayjs(existing.expectedDate, D) : null,
          additionalTerms: existing?.additionalTerms ?? "", note: existing?.note ?? "" }}>
        <Card title="Thông tin giao hàng">
          <Row gutter={16}>
            <Col span={12}><Form.Item label="Địa điểm giao hàng" name="location" rules={[{ required: true, message: "Chọn địa điểm giao hàng" }]}
              extra={<Form.Item noStyle shouldUpdate>{() => WAREHOUSE_ADDR[form.getFieldValue("location")]}</Form.Item>}>
              <Select options={warehouses().map((w) => ({ value: w, label: w }))} /></Form.Item></Col>
            <Col span={6}><Form.Item label="Ngày giao dự kiến" name="expectedDate" rules={[{ required: true, message: "Chọn ngày giao dự kiến" },
              { validator: (_, v) => (!v || !v.isBefore(dayjs(), "day") ? Promise.resolve() : Promise.reject(new Error("Ngày giao dự kiến phải từ hôm nay trở đi"))) }]}>
              <DatePicker format={D} style={{ width: "100%" }} disabledDate={(x) => x && x.isBefore(dayjs(), "day")} /></Form.Item></Col>
            <Col span={12}><Form.Item label="Điều khoản bổ sung" name="additionalTerms" style={{ marginBottom: 0 }}><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item></Col>
            <Col span={12}><Form.Item label="Ghi chú" name="note" style={{ marginBottom: 0 }}><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item></Col>
          </Row>
        </Card>
      </Form>
      <Typography.Text className="hint">Nhà cung cấp, mặt hàng, số lượng và đơn giá lấy theo đề xuất đã duyệt. PO chỉ chỉnh sửa được trước khi gửi cho nhà cung cấp.</Typography.Text>
      <div className="actions-bar">
        <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
        <Button type="primary" icon={<SaveOutlined />} loading={busy} onClick={save}>Lưu PO</Button>
      </div>
    </div>
  );
}

/* MH-19 · Chi tiết PO và phát hành (UC-18, UC-19, UC-20*) */
export function PODetail() {
  const { code } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const q = useApi(`/pos/${code}`);
  const [send, setSend] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cform] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  if (!q.data) return <Loading q={q} />;
  const p = q.data;
  const isKho = user.role === ROLES.KHO;
  // UC-20: hủy PO chưa có phiếu nhận hàng, bắt buộc nhập lý do
  const canCancel = !isKho && (p.status === "Đã tạo" || (p.status === "Đã gửi NCC" && !p.grs.length));
  const doCancel = async () => {
    let v; try { v = await cform.validateFields(); } catch { return; }
    setBusy(true);
    try { await api("POST", `/pos/${p.code}/cancel`, { reason: v.reason }); setCancelOpen(false); message.success("Đã hủy đơn mua hàng"); q.reload(); }
    catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  const doSend = async () => {
    let v; try { v = await form.validateFields(); } catch { return; }
    setBusy(true);
    try { await api("POST", `/pos/${p.code}/send`, { sentAt: v.sentAt.toISOString(), method: v.method }); setSend(false); message.success(`Đã ghi nhận gửi ${p.code} cho nhà cung cấp`); q.reload(); }
    catch (e) { message.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page-stack">
      <PageHead title={p.code} status={p.status} crumbs={[{ t: isKho ? "PO cần nhận" : "Đơn mua hàng", to: "/po" }, p.code]}
        extra={isKho ? (["Đã gửi NCC", "Nhận một phần"].includes(p.status) && <Button type="primary" icon={<InboxOutlined />} onClick={() => nav(`/gr/new?po=${p.code}`)}>Ghi nhận nhận hàng</Button>)
          : p.status === "Đã tạo" ? <>
            <Button danger icon={<StopOutlined />} onClick={() => setCancelOpen(true)}>Hủy PO</Button>
            <Button icon={<EditOutlined />} onClick={() => nav(`/po/${p.code}/edit`)}>Chỉnh sửa</Button>
            <Button icon={<PrinterOutlined />} onClick={() => nav(`/po/${p.code}/print`)}>Xem / In PO</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={() => setSend(true)}>Phát hành PO</Button>
          </> : p.status !== "Đã hủy" && <Space>{canCancel && <Button danger icon={<StopOutlined />} onClick={() => setCancelOpen(true)}>Hủy PO</Button>}
            <Button icon={<PrinterOutlined />} onClick={() => nav(`/po/${p.code}/print`)}>Xem / In PO</Button></Space>} />
      <Card title="Thông tin PO">
        <Info column={7} items={[["Nhà cung cấp", supplier(p.supplier).name, 2], ["Đề xuất", p.proposal], ["PR nguồn", p.sourcePRs.join(", ")], ["Ngày giao dự kiến", p.expectedDate],
          ["Địa điểm giao", p.location], ["Thanh toán", dash(p.payment)], ["Điều khoản bổ sung", dash(p.additionalTerms), 4], ["Gửi NCC", p.sentAt ? `${p.sentAt}${p.sendMethod ? ` · ${p.sendMethod}` : ""}` : "Chưa gửi"], ["Tổng giá trị (đồng)", fmt(p.total)]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="id" dataSource={p.lines}
          columns={[
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "ĐVT", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng đặt", dataIndex: "qty", align: "right", render: fmt },
            ...(isKho ? [] : [{ title: "Đơn giá", dataIndex: "price", align: "right", render: fmt }, { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) }]),
            { title: "Đã nhận (đạt)", dataIndex: "received", align: "right", render: fmt },
            { title: "Còn lại", align: "right", render: (_, l) => fmt(l.qty - l.received) },
            { title: "Tiến độ", width: 170, render: (_, l) => <Progress size="small" percent={Math.round((l.received / l.qty) * 100)} /> },
          ]} />
      </Card>
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs items={[
          { key: "gr", label: `Các lần nhận hàng (${p.grs.length})`, children: p.grs.length ? (
            <Table size="small" pagination={false} rowKey="code" dataSource={p.grs}
              columns={[{ title: "Phiếu", dataIndex: "code", render: (v) => (isKho ? <Link to={`/gr/${v}`}>{v}</Link> : v) }, { title: "Ngày nhận", dataIndex: "receivedAt" }, { title: "Số phiếu giao", dataIndex: "deliveryRef", render: dash },
                { title: "Giao", dataIndex: "delivered", render: fmt }, { title: "Đạt", dataIndex: "passed", render: (v, g) => (g.status === "Đã kiểm tra" ? fmt(v) : "—") },
                { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> }]} />) : <Typography.Text type="secondary">Chưa có phiếu nhận hàng.</Typography.Text> },
          { key: "h", label: "Lịch sử trạng thái", children: <HistoryTable rows={p.history} /> },
          { key: "r", label: "Chứng từ liên quan", children: (
            <Space size="large" wrap>
              <span>Đề xuất: {isKho ? <b>{p.proposal}</b> : <Link to={`/proposals/${p.proposal}`}>{p.proposal}</Link>}</span>
              <span>PR nguồn: {p.sourcePRs.map((c) => (isKho ? <b key={c} style={{ marginRight: 8 }}>{c}</b> : <Link key={c} to={`/pr/${c}`} style={{ marginRight: 8 }}>{c}</Link>))}</span>
            </Space>) },
        ]} />
      </Card>
      <Modal open={cancelOpen} title={`Hủy ${p.code}?`} onCancel={() => setCancelOpen(false)} onOk={doCancel} confirmLoading={busy}
        okText="Hủy PO" okButtonProps={{ danger: true }} cancelText="Quay lại" destroyOnClose>
        <Alert type="warning" showIcon style={{ margin: "12px 0 16px" }} message={p.status === "Đã gửi NCC"
          ? "PO đã gửi cho nhà cung cấp. Hãy thống nhất với nhà cung cấp trước khi hủy."
          : "Đơn mua hàng đã hủy sẽ không thể khôi phục."} description="Đề xuất gốc cũng được hủy để các mặt hàng có thể đưa vào đề xuất mới." />
        <Form form={cform} layout="vertical" requiredMark preserve={false}>
          <Form.Item label="Lý do hủy" name="reason" style={{ marginBottom: 0 }} rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do hủy PO" }]}>
            <Input.TextArea rows={3} maxLength={500} placeholder="Ví dụ: nhà cung cấp báo hết hàng, không giao được" /></Form.Item>
        </Form>
      </Modal>
      <Modal open={send} title="Xác nhận đã gửi PO cho nhà cung cấp" onCancel={() => setSend(false)} onOk={doSend} confirmLoading={busy} okText="Xác nhận đã gửi" cancelText="Để sau" destroyOnClose>
        <Alert type="success" showIcon style={{ margin: "12px 0 16px" }} message="Đơn mua hàng đã đủ thông tin và sẵn sàng gửi." />
        <Form form={form} layout="vertical" requiredMark initialValues={{ sentAt: dayjs(), method: "Email" }} preserve={false}>
          <Form.Item label="Thời điểm gửi" name="sentAt" rules={[{ required: true, message: "Chọn thời điểm gửi" }]} extra="Mặc định là thời điểm hiện tại.">
            <DatePicker showTime={{ format: "HH:mm" }} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} disabledDate={(x) => x && x.isAfter(dayjs(), "day")} /></Form.Item>
          <Form.Item label="Hình thức gửi" name="method" style={{ marginBottom: 0 }}>
            <Select options={["Email", "Gửi trực tiếp", "Zalo / tin nhắn"].map((v) => ({ value: v, label: v }))} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
