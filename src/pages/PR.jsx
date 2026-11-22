import { useMemo, useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, Tabs, App, Steps, Typography } from "antd";
import { PlusOutlined, DeleteOutlined, SearchOutlined, SendOutlined, SaveOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../auth";
import { api, useApi, isoDate } from "../api";
import { ROLES } from "../data/constants";
import { departments, item, itemLabel, itemOptions } from "../data/lookups";
import { PageHead, StatusTag, Info, HistoryTable, Loading, fmt, dash, searchable, useListFilters } from "../components/ui";

const D = "DD/MM/YYYY";
const inRange = (s, r) => !r || (dayjs(s, D) >= r[0].startOf("day") && dayjs(s, D) <= r[1].endOf("day"));

/* MH-03 · Danh sách PR (UC-04) */
export function PRList() {
  const { user } = useAuth();
  const nav = useNavigate();
  const isReq = user.role === ROLES.BPYC;
  const q = useApi("/prs");
  const { form, f, setF, init, reset } = useListFilters((p) => ({ status: p.get("status") }));
  const data = (q.data || [])
    .filter((p) => !f.code || p.code.includes(f.code.trim().toUpperCase()))
    .filter((p) => !f.dept || p.department === f.dept)
    .filter((p) => !f.status || p.status === f.status)
    .filter((p) => inRange(p.createdAt, f.date))
    .filter((p) => !f.item || p.lines.some((l) => l.item === f.item));

  return (
    <div className="page-stack">
      <PageHead title="Yêu cầu mua hàng (PR)" crumbs={["Nhu cầu", "Yêu cầu mua hàng"]}
        extra={isReq && <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/pr/new")}>Lập PR</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã PR" name="code"><Input placeholder="PR-2026-..." allowClear /></Form.Item></Col>
            {!isReq && <Col span={4}><Form.Item label="Bộ phận" name="dept"><Select allowClear placeholder="Tất cả" options={departments().map((d) => ({ value: d, label: d }))} {...searchable} /></Form.Item></Col>}
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả"
              options={(isReq ? ["Nháp"] : []).concat(["Đã gửi", "Đã tổng hợp", "Đang xử lý mua hàng", "Đã hoàn tất"]).map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={5}><Form.Item label="Ngày lập" name="date"><DatePicker.RangePicker format={D} style={{ width: "100%" }} placeholder={["Từ ngày", "Đến ngày"]} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Mặt hàng" name="item"><Select allowClear placeholder="Tất cả" options={itemOptions()} {...searchable} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} loading={q.loading}
          pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} PR`, showSizeChanger: false }}
          columns={[
            { title: "Mã PR", dataIndex: "code", render: (v) => <Link to={`/pr/${v}`}>{v}</Link> },
            { title: "Bộ phận", dataIndex: "department" },
            { title: "Người lập", dataIndex: "creator" },
            { title: "Ngày lập", dataIndex: "createdAt" },
            { title: "Ngày cần hàng", dataIndex: "neededDate", render: dash },
            { title: "Số dòng", align: "right", render: (_, r) => r.lines.length },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", width: 110, render: (_, r) => r.status === "Nháp" && isReq ? <Link to={`/pr/${r.code}/edit`}>Sửa</Link> : <Link to={`/pr/${r.code}`}>Xem</Link> },
          ]} />
      </Card>
    </div>
  );
}

/* MH-04 · Lập / sửa PR (UC-01, UC-02) */
export function PRForm() {
  const { code } = useParams();
  const q = useApi(code ? `/prs/${code}` : null);
  if (code && !q.data) return <Loading q={q} />;
  return <PRFormInner existing={q.data} />;
}

function PRFormInner({ existing }) {
  const { user } = useAuth();
  const { message } = App.useApp();
  const nav = useNavigate();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);

  const initial = existing
    ? { neededDate: existing.neededDate ? dayjs(existing.neededDate, D) : null, reason: existing.reason, lines: existing.lines }
    : { neededDate: null, reason: "", lines: [{ item: undefined, qty: null, note: "" }] };

  const save = async (submit) => {
    try {
      if (submit) await form.validateFields();
      else await form.validateFields([["lines"]]);
    } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); return; }
    const v = form.getFieldsValue();
    const body = { submit, neededDate: isoDate(v.neededDate), reason: v.reason, lines: (v.lines || []).filter((l) => l?.item).map((l) => ({ item: l.item, qty: l.qty, note: l.note })) };
    setBusy(true);
    try {
      const r = existing ? await api("PUT", `/prs/${existing.code}`, body) : await api("POST", "/prs", body);
      message.success(submit ? `Đã gửi ${r.code} cho bộ phận Mua hàng` : `Đã lưu nháp ${r.code}`);
      nav(`/pr/${r.code}`);
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };

  const dateRule = { validator: (_, v) => (!v || !v.isBefore(dayjs(), "day") ? Promise.resolve()
    : Promise.reject(new Error(`Ngày cần hàng phải từ hôm nay (${dayjs().format(D)}) trở đi`))) };

  return (
    <div className="page-stack">
      <PageHead title={existing ? `Chỉnh sửa ${existing.code}` : "Lập yêu cầu mua hàng"} status="Nháp"
        crumbs={[{ t: "Yêu cầu mua hàng", to: "/pr" }, existing ? existing.code : "Lập PR"]} />
      <Form form={form} layout="vertical" initialValues={initial} requiredMark>
        <div className="page-stack">
          <Card title="Thông tin chung">
            <Row gutter={16}>
              <Col span={6}><Form.Item label="Mã PR"><Input disabled value={existing?.code ?? "Tự động tạo khi lưu"} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày lập"><Input disabled value={existing?.createdAt ?? dayjs().format(D)} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Bộ phận yêu cầu" required><Input disabled value={existing?.department ?? user.department} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày cần hàng" name="neededDate" rules={[{ required: true, message: "Chọn ngày cần hàng" }, dateRule]}>
                <DatePicker format={D} style={{ width: "100%" }} disabledDate={(d) => d && d.isBefore(dayjs(), "day")} /></Form.Item></Col>
              <Col span={24}><Form.Item label="Lý do mua hàng" name="reason" rules={[{ required: true, message: "Nhập lý do mua hàng" }]} style={{ marginBottom: 0 }}>
                <Input.TextArea autoSize={{ minRows: 2 }} maxLength={500} showCount /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Dòng hàng">
            <Form.List name="lines" rules={[{ validator: (_, v) => (v && v.some((l) => l?.item) ? Promise.resolve() : Promise.reject(new Error("PR cần ít nhất một dòng hàng"))) }]}>
              {(fields, { add, remove }, { errors }) => (
                <>
                  <Table size="middle" pagination={false} dataSource={fields} rowKey="key"
                    columns={[
                      { title: "STT", width: 60, render: (_, __, i) => i + 1 },
                      { title: <><span style={{ color: "#ff4d4f" }}>* </span>Mặt hàng</>, render: (_, f) => (
                        <Form.Item name={[f.name, "item"]} rules={[{ required: true, message: "Chọn mặt hàng" }]} style={{ margin: 0 }}>
                          <Select placeholder="Chọn mặt hàng" options={itemOptions()} {...searchable} /></Form.Item>) },
                      { title: "Đơn vị tính", width: 120, render: (_, f) => <Form.Item noStyle shouldUpdate>{() => dash(item(form.getFieldValue(["lines", f.name, "item"]))?.unit)}</Form.Item> },
                      { title: <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng</>, width: 170, render: (_, f) => (
                        <Form.Item name={[f.name, "qty"]} rules={[{ required: true, message: "Nhập số lượng" }, { type: "number", min: 0.01, message: "Số lượng phải lớn hơn 0" }]} style={{ margin: 0 }}>
                          <InputNumber style={{ width: "100%" }} min={0} formatter={(v) => (v ? Number(v).toLocaleString("vi-VN") : "")} parser={(v) => v.replace(/\./g, "")} /></Form.Item>) },
                      { title: "Ghi chú", render: (_, f) => <Form.Item name={[f.name, "note"]} style={{ margin: 0 }}><Input /></Form.Item> },
                      { title: "", width: 56, render: (_, f) => <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} /> },
                    ]} />
                  <Form.ErrorList errors={errors} />
                  <Button style={{ marginTop: 12 }} icon={<PlusOutlined />} onClick={() => add({ qty: null })}>Thêm dòng</Button>
                </>
              )}
            </Form.List>
          </Card>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button icon={<SaveOutlined />} loading={busy} onClick={() => save(false)}>Lưu nháp</Button>
            <Button type="primary" icon={<SendOutlined />} loading={busy} onClick={() => save(true)}>Gửi PR</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-05 · Chi tiết PR (UC-04) */
export function PRDetail() {
  const { code } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const q = useApi(`/prs/${code}`);
  if (!q.data) return <Loading q={q} />;
  const p = q.data;
  const own = user.role === ROLES.BPYC && p.status === "Nháp";
  const submit = () => modal.confirm({ title: `Gửi ${p.code}?`, content: "Sau khi gửi, PR sẽ chuyển cho bộ phận Mua hàng và không chỉnh sửa được nữa.", okText: "Gửi PR", cancelText: "Quay lại",
    onOk: async () => { try { await api("POST", `/prs/${p.code}/submit`); message.success("Đã gửi PR"); q.reload(); } catch (e) { message.error(e.message); } } });
  return (
    <div className="page-stack">
      <PageHead title={p.code} status={p.status} crumbs={[{ t: "Yêu cầu mua hàng", to: "/pr" }, p.code]}
        extra={own && <><Button onClick={() => nav(`/pr/${p.code}/edit`)}>Chỉnh sửa</Button><Button type="primary" icon={<SendOutlined />} onClick={submit}>Gửi PR</Button></>} />
      <Card title="Thông tin chung">
        <Info column={6} items={[["Bộ phận", p.department], ["Người lập", p.creator], ["Ngày lập", p.createdAt], ["Ngày cần hàng", dash(p.neededDate)], ["Lý do", dash(p.reason), 2]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="id" dataSource={p.lines}
          columns={[
            { title: "STT", width: 60, render: (_, __, i) => i + 1 },
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
            { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt },
            { title: "Ghi chú", dataIndex: "note", className: "wrap", render: dash },
          ]} />
      </Card>
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs items={[
          { key: "h", label: "Lịch sử trạng thái", children: <HistoryTable rows={p.history} /> },
          { key: "r", label: `Chứng từ liên quan (${p.related.length})`, children: (
            <Table size="small" pagination={false} rowKey="code" dataSource={p.related} locale={{ emptyText: "Chưa có chứng từ liên quan" }}
              columns={[{ title: "Mã chứng từ", dataIndex: "code", render: (v, r) => (user.role === ROLES.MUA ? <Link to={r.to}>{v}</Link> : v) }, { title: "Loại", dataIndex: "type" }, { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> }]} />) },
        ]} />
      </Card>
    </div>
  );
}

/* MH-06 · Tổng hợp nhu cầu (UC-03) */
export function Consolidate() {
  const { message, modal } = App.useApp();
  const nav = useNavigate();
  const q = useApi("/prs/consolidation");
  const sent = q.data || [];
  const [sel, setSel] = useState([]);
  const summary = useMemo(() => {
    const m = {};
    sent.filter((p) => sel.includes(p.code)).forEach((p) => p.lines.forEach((l) => {
      m[l.item] = m[l.item] || { item: l.item, total: 0, src: [] };
      m[l.item].total += l.qty;
      m[l.item].src.push(`${p.code} (${fmt(l.qty)})`);
    }));
    return Object.values(m);
  }, [sel, sent]);

  const confirm = () => {
    if (!sel.length) { message.error("Vui lòng chọn ít nhất một PR để tổng hợp"); return; }
    modal.confirm({
      title: `Xác nhận tổng hợp ${sel.length} PR?`,
      content: "Sau khi tổng hợp, các PR này sẽ không chỉnh sửa được nữa.",
      okText: "Xác nhận", cancelText: "Quay lại",
      onOk: async () => {
        try { await api("POST", "/prs/consolidate", { codes: sel }); message.success(`Đã tổng hợp ${sel.length} PR`); nav("/rfq/new"); }
        catch (e) { message.error(e.message); q.reload(); }
      },
    });
  };

  return (
    <div className="page-stack">
      <PageHead title="Tổng hợp nhu cầu mua hàng" crumbs={["Nhu cầu", "Tổng hợp nhu cầu"]}
        extra={<Button type="primary" onClick={confirm}>Xác nhận tổng hợp ({sel.length} PR)</Button>} />
      <Card><Steps size="small" current={sel.length ? 1 : 0} items={[{ title: "Chọn các PR cần tổng hợp" }, { title: "Xem tổng số lượng theo mặt hàng" }, { title: "Xác nhận và lập RFQ" }]} /></Card>
      <Card title="Bước 1 · Chọn các PR cần tổng hợp" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" rowKey="code" pagination={false} dataSource={sent} loading={q.loading} locale={{ emptyText: "Không có PR nào đang chờ tổng hợp" }}
          rowSelection={{ selectedRowKeys: sel, onChange: setSel }}
          columns={[
            { title: "Mã PR", dataIndex: "code", render: (v) => <Link to={`/pr/${v}`}>{v}</Link> },
            { title: "Bộ phận", dataIndex: "department" },
            { title: "Ngày cần hàng", dataIndex: "neededDate" },
            { title: "Lý do", dataIndex: "reason", className: "wrap" },
            { title: "Số dòng", align: "right", render: (_, r) => r.lines.length },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
          ]} />
      </Card>
      <Card title="Bước 2 · Kết quả tổng hợp theo mặt hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" rowKey="item" pagination={false} dataSource={summary} locale={{ emptyText: "Chọn PR ở bước 1 để xem tổng số lượng" }}
          columns={[
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
            { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Tổng số lượng", dataIndex: "total", align: "right", render: fmt },
            { title: "PR nguồn", dataIndex: "src", className: "wrap", render: (s) => s.join(", ") },
          ]} />
      </Card>
      <Typography.Text className="hint">Các PR chưa chọn vẫn được giữ lại để tổng hợp ở lần sau.</Typography.Text>
    </div>
  );
}
