import { useEffect, useMemo, useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, Tabs, App, Alert, Steps, Typography } from "antd";
import { PlusOutlined, DeleteOutlined, SearchOutlined, SendOutlined, SaveOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../auth";
import { ROLES, PRS, PR_HISTORY, ITEMS, DEPARTMENTS, item, itemLabel, pr as getPR } from "../data/mock";
import { PageHead, StatusTag, Info, HistoryTable, fmt, dash } from "../components/ui";

const D = "DD/MM/YYYY";
const itemOptions = ITEMS.map((i) => ({ value: i.code, label: itemLabel(i.code) }));

/* MH-03 · Danh sách PR (UC-04) */
export function PRList() {
  const { user } = useAuth();
  const nav = useNavigate();
  const isReq = user.role === ROLES.BPYC;
  const [f, setF] = useState({});
  const data = PRS.filter((p) => (isReq ? p.department === user.department : p.status !== "Nháp"))
    .filter((p) => !f.code || p.code.includes(f.code.toUpperCase()))
    .filter((p) => !f.dept || p.department === f.dept)
    .filter((p) => !f.status || p.status === f.status)
    .filter((p) => !f.item || p.lines.some((l) => l.item === f.item));
  const [form] = Form.useForm();

  return (
    <div className="page-stack">
      <PageHead title="Yêu cầu mua hàng (PR)" crumbs={["Nhu cầu", "Yêu cầu mua hàng"]}
        extra={isReq && <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/pr/new")}>Lập PR</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã PR" name="code"><Input placeholder="PR-2026-..." allowClear /></Form.Item></Col>
            {!isReq && <Col span={4}><Form.Item label="Bộ phận" name="dept"><Select allowClear placeholder="Tất cả" options={DEPARTMENTS.map((d) => ({ value: d, label: d }))} /></Form.Item></Col>}
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả"
              options={(isReq ? ["Nháp"] : []).concat(["Đã gửi", "Đã tổng hợp", "Đang xử lý mua hàng", "Đã hoàn tất"]).map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={5}><Form.Item label="Ngày lập" name="date"><DatePicker.RangePicker format={D} style={{ width: "100%" }} placeholder={["Từ ngày", "Đến ngày"]} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Mặt hàng" name="item"><Select allowClear showSearch placeholder="Tất cả" options={itemOptions} optionFilterProp="label" /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={() => { form.resetFields(); setF({}); }}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data}
          pagination={{ total: isReq ? data.length : 128, pageSize: 10, showTotal: (t) => `Tổng ${t} PR`, showSizeChanger: false }}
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
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { message } = App.useApp();
  const nav = useNavigate();
  const [form] = Form.useForm();
  const existing = code ? getPR(code) : null;
  const demoErr = params.get("demo") === "error";

  const initial = existing
    ? { department: existing.department, neededDate: existing.neededDate ? dayjs(existing.neededDate, D) : null, reason: existing.reason, lines: existing.lines }
    : { department: user.department, neededDate: demoErr ? dayjs().subtract(2, "day") : dayjs().add(14, "day"), reason: "Chuẩn bị mẫu cho bộ sưu tập Xuân 2027",
        lines: [{ item: "VAI-001", qty: 200, note: "Khổ 1m6" }, { item: "PHU-014", qty: 1000, note: "" }, { item: undefined, qty: null, note: "" }] };

  useEffect(() => { if (demoErr) form.validateFields(["neededDate"]).catch(() => {}); }, []); // eslint-disable-line

  const save = async (send) => {
    try {
      if (send) await form.validateFields();
      else await form.validateFields(["department", "reason"]);
      message.success(send ? "Đã gửi PR-2026-0104 cho bộ phận Mua hàng" : "Đã lưu nháp PR-2026-0104");
      nav("/pr");
    } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); }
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
              <Col span={6}><Form.Item label="Mã PR"><Input disabled value={existing?.code ?? "PR-2026-0104 (tự động)"} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày lập"><Input disabled value={existing?.createdAt ?? dayjs().format(D)} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Bộ phận yêu cầu" name="department" rules={[{ required: true, message: "Chọn bộ phận yêu cầu" }]}>
                <Select options={DEPARTMENTS.map((d) => ({ value: d, label: d }))} /></Form.Item></Col>
              <Col span={6}><Form.Item label="Ngày cần hàng" name="neededDate" rules={[{ required: true, message: "Chọn ngày cần hàng" }, dateRule]}>
                <DatePicker format={D} style={{ width: "100%" }} /></Form.Item></Col>
              <Col span={24}><Form.Item label="Lý do mua hàng" name="reason" rules={[{ required: true, message: "Nhập lý do mua hàng" }]} style={{ marginBottom: 0 }}>
                <Input.TextArea autoSize={{ minRows: 2 }} maxLength={500} showCount /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Dòng hàng">
            <Form.List name="lines" rules={[{ validator: (_, v) => (v && v.length ? Promise.resolve() : Promise.reject(new Error("PR cần ít nhất một dòng hàng"))) }]}>
              {(fields, { add, remove }) => (
                <>
                  <Table size="middle" pagination={false} dataSource={fields} rowKey="key"
                    columns={[
                      { title: "STT", width: 60, render: (_, __, i) => i + 1 },
                      { title: <><span style={{ color: "#ff4d4f" }}>* </span>Mặt hàng</>, render: (_, f) => (
                        <Form.Item name={[f.name, "item"]} rules={[{ required: true, message: "Chọn mặt hàng" }]} style={{ margin: 0 }}>
                          <Select showSearch placeholder="Chọn mặt hàng" options={itemOptions} optionFilterProp="label" /></Form.Item>) },
                      { title: "Đơn vị tính", width: 120, render: (_, f) => <Form.Item noStyle shouldUpdate>{() => dash(item(form.getFieldValue(["lines", f.name, "item"]))?.unit)}</Form.Item> },
                      { title: <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng</>, width: 170, render: (_, f) => (
                        <Form.Item name={[f.name, "qty"]} rules={[{ required: true, message: "Nhập số lượng" }, { type: "number", min: 0.01, message: "Số lượng phải lớn hơn 0" }]} style={{ margin: 0 }}>
                          <InputNumber style={{ width: "100%" }} min={0} formatter={(v) => (v ? Number(v).toLocaleString("vi-VN") : "")} parser={(v) => v.replace(/\./g, "")} /></Form.Item>) },
                      { title: "Ghi chú", render: (_, f) => <Form.Item name={[f.name, "note"]} style={{ margin: 0 }}><Input /></Form.Item> },
                      { title: "", width: 56, render: (_, f) => <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} /> },
                    ]} />
                  <Button style={{ marginTop: 12 }} icon={<PlusOutlined />} onClick={() => add({ qty: null })}>Thêm dòng</Button>
                </>
              )}
            </Form.List>
          </Card>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            <Button icon={<SaveOutlined />} onClick={() => save(false)}>Lưu nháp</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={() => save(true)}>Gửi PR</Button>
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
  const p = getPR(code) || PRS[1];
  const own = user.role === ROLES.BPYC && p.status === "Nháp";
  const history = PR_HISTORY[p.code] || [{ at: `${p.createdAt} 09:00`, by: p.creator, from: null, to: "Nháp", note: "Tạo mới" }];
  return (
    <div className="page-stack">
      <PageHead title={p.code} status={p.status} crumbs={[{ t: "Yêu cầu mua hàng", to: "/pr" }, p.code]}
        extra={own && <><Button onClick={() => nav(`/pr/${p.code}/edit`)}>Chỉnh sửa</Button><Button type="primary" icon={<SendOutlined />}>Gửi PR</Button></>} />
      <Card title="Thông tin chung">
        <Info column={6} items={[["Bộ phận", p.department], ["Người lập", p.creator], ["Ngày lập", p.createdAt], ["Ngày cần hàng", dash(p.neededDate)], ["Lý do", p.reason, 2]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="item" dataSource={p.lines}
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
          { key: "h", label: "Lịch sử trạng thái", children: <HistoryTable rows={history} /> },
          { key: "r", label: "Chứng từ liên quan", children: (
            <Table size="small" pagination={false} rowKey="code"
              dataSource={p.code === "PR-2026-0102" ? [{ code: "RFQ-2026-0040", type: "Yêu cầu báo giá", status: "Đã gửi", to: "/rfq/RFQ-2026-0040" }, { code: "DX-2026-0012", type: "Đề xuất mua hàng", status: "Cần điều chỉnh", to: "/proposals/DX-2026-0012" }] : []}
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
  const sent = PRS.filter((p) => p.status === "Đã gửi");
  const [sel, setSel] = useState(["PR-2026-0102", "PR-2026-0099"]);
  const summary = useMemo(() => {
    const m = {};
    sent.filter((p) => sel.includes(p.code)).forEach((p) => p.lines.forEach((l) => {
      m[l.item] = m[l.item] || { item: l.item, total: 0, src: [] };
      m[l.item].total += l.qty;
      m[l.item].src.push(`${p.code} (${fmt(l.qty)})`);
    }));
    return Object.values(m);
  }, [sel]); // eslint-disable-line

  const confirm = () => {
    if (!sel.length) { message.error("Vui lòng chọn ít nhất một PR để tổng hợp"); return; }
    modal.confirm({
      title: `Xác nhận tổng hợp ${sel.length} PR?`,
      content: "Sau khi tổng hợp, các PR này sẽ không chỉnh sửa được nữa.",
      okText: "Xác nhận", cancelText: "Quay lại",
      onOk: () => { message.success(`Đã tổng hợp ${sel.length} PR`); nav("/rfq/new"); },
    });
  };

  return (
    <div className="page-stack">
      <PageHead title="Tổng hợp nhu cầu mua hàng" crumbs={["Nhu cầu", "Tổng hợp nhu cầu"]}
        extra={<Button type="primary" onClick={confirm}>Xác nhận tổng hợp ({sel.length} PR)</Button>} />
      <Card><Steps size="small" current={sel.length ? 1 : 0} items={[{ title: "Chọn các PR cần tổng hợp" }, { title: "Xem tổng số lượng theo mặt hàng" }, { title: "Xác nhận và lập RFQ" }]} /></Card>
      <Card title="Bước 1 · Chọn các PR cần tổng hợp" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" rowKey="code" pagination={false} dataSource={sent}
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
        <Table size="middle" rowKey="item" pagination={false} dataSource={summary}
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
