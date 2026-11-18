import { useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, Row, Col, Space, App, Modal, Tabs, Typography, Progress, Alert } from "antd";
import { SearchOutlined, SaveOutlined, SendOutlined, PrinterOutlined, EditOutlined, InboxOutlined, StopOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../auth";
import { ROLES, POS, GRS, WAREHOUSES, WAREHOUSE_ADDR, item, itemLabel, supplier, po as getPO, poTotal, proposal as getP, proposalTotal } from "../data/mock";
import { PageHead, StatusTag, Info, HistoryTable, fmt, dash } from "../components/ui";
import { supplierOptions } from "./Supplier";

const D = "DD/MM/YYYY";
const progress = (p) => {
  const o = p.lines.reduce((s, l) => s + l.qty, 0);
  const r = p.lines.reduce((s, l) => s + l.received, 0);
  return Math.round((r / o) * 100);
};

/* MH-17 · Danh sách PO / PO cần nhận (UC-19, UC-21) */
export function POList() {
  const { user } = useAuth();
  const isKho = user.role === ROLES.KHO;
  const [form] = Form.useForm();
  const [f, setF] = useState({});
  const data = POS.filter((p) => !isKho || ["Đã gửi NCC", "Nhận một phần"].includes(p.status))
    .filter((p) => (!f.code || p.code.includes(f.code.toUpperCase())) && (!f.status || p.status === f.status) && (!f.sup || p.supplier === f.sup));
  return (
    <div className="page-stack">
      <PageHead title={isKho ? "PO cần nhận" : "Đơn mua hàng (PO)"} crumbs={["Đơn mua hàng", isKho ? "PO cần nhận" : "Đơn mua hàng"]} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã PO" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
            {!isKho && <Col span={4}><Form.Item label="Đề xuất / PR nguồn" name="src"><Input allowClear /></Form.Item></Col>}
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả"
              options={(isKho ? ["Đã gửi NCC", "Nhận một phần"] : ["Đã tạo", "Đã gửi NCC", "Nhận một phần", "Hoàn tất", "Đã hủy"]).map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={4}><Form.Item label={isKho ? "Ngày giao dự kiến" : "Ngày tạo"} name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={() => { form.resetFields(); setF({}); }}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} PO` }}
          columns={[
            { title: "Mã PO", dataIndex: "code", render: (v) => <Link to={`/po/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", className: "wrap", render: (s) => supplier(s).name },
            ...(isKho ? [{ title: "Kho nhận", dataIndex: "location" }] : [{ title: "Đề xuất", dataIndex: "proposal" }, { title: "Tổng giá trị", align: "right", render: (_, p) => fmt(poTotal(p)) }, { title: "Ngày tạo", dataIndex: "createdAt" }]),
            { title: "Ngày giao dự kiến", dataIndex: "expectedDate" },
            { title: "Tiến độ nhận", width: 160, render: (_, p) => <Progress percent={progress(p)} size="small" status={p.status === "Hoàn tất" ? "success" : "normal"} /> },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, p) => isKho ? <Link to={`/gr/new?po=${p.code}`}>Ghi nhận nhận hàng</Link>
              : p.status === "Đã tạo" ? <Space split="·"><Link to={`/po/${p.code}/edit`}>Sửa</Link><Link to={`/po/${p.code}`}>Phát hành</Link></Space> : <Link to={`/po/${p.code}`}>Xem</Link> },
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
  const nav = useNavigate();
  const { message } = App.useApp();
  const existing = code ? getPO(code) : null;
  const prop = getP(existing?.proposal || params.get("proposal") || "DX-2026-0009");
  const lines = existing ? existing.lines : prop.lines.map((l) => ({ item: l.item, qty: l.qty, price: l.price }));
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const [form] = Form.useForm();
  const save = async () => { try { await form.validateFields(); message.success(existing ? `Đã cập nhật ${existing.code}` : "Đã tạo PO-2026-0032"); nav("/po"); } catch { /* lỗi tại trường */ } };
  return (
    <div className="page-stack">
      <PageHead title={existing ? `Chỉnh sửa ${existing.code}` : `Tạo PO từ đề xuất ${prop.code}`} status="Đã tạo"
        crumbs={existing ? [{ t: "Đơn mua hàng", to: "/po" }, existing.code, "Chỉnh sửa"] : [{ t: "Đề xuất mua hàng", to: "/proposals" }, { t: prop.code, to: `/proposals/${prop.code}` }, "Tạo PO"]} />
      <Card title="Thông tin kế thừa từ đề xuất (chỉ xem)">
        <Row gutter={16}>
          <Col span={5}><Form.Item label="Mã PO" layout="vertical"><Input disabled value={existing?.code ?? "PO-2026-0032 (tự động)"} /></Form.Item></Col>
          <Col span={7}><Form.Item label="Nhà cung cấp" layout="vertical"><Input disabled value={supplier(prop.supplier).name} /></Form.Item></Col>
          <Col span={5}><Form.Item label="Đề xuất" layout="vertical"><Input disabled value={prop.code} /></Form.Item></Col>
          <Col span={7}><Form.Item label="Điều kiện thanh toán" layout="vertical"><Input disabled value={existing?.payment ?? prop.payment ?? "Chuyển khoản 15 ngày"} /></Form.Item></Col>
        </Row>
        <Table size="middle" pagination={false} rowKey="item" dataSource={lines}
          summary={() => (<Table.Summary.Row><Table.Summary.Cell index={0} colSpan={4}>Tổng giá trị PO</Table.Summary.Cell><Table.Summary.Cell index={4} align="right">{fmt(total)}</Table.Summary.Cell></Table.Summary.Row>)}
          columns={[
            { title: "Mặt hàng", dataIndex: "item", render: itemLabel }, { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt }, { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
            { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) },
          ]} />
      </Card>
      <Form form={form} layout="vertical" requiredMark
        initialValues={{ location: existing?.location ?? "Kho Tân Bình", expectedDate: existing ? dayjs(existing.expectedDate, D) : dayjs().add(4, "day"),
          additionalTerms: existing?.additionalTerms ?? "Giao kèm phiếu kiểm định chất lượng", note: existing?.note ?? "" }}>
        <Card title="Thông tin giao hàng">
          <Row gutter={16}>
            <Col span={12}><Form.Item label="Địa điểm giao hàng" name="location" rules={[{ required: true, message: "Chọn địa điểm giao hàng" }]}
              extra={<Form.Item noStyle shouldUpdate>{() => WAREHOUSE_ADDR[form.getFieldValue("location")]}</Form.Item>}>
              <Select options={WAREHOUSES.map((w) => ({ value: w, label: w }))} /></Form.Item></Col>
            <Col span={6}><Form.Item label="Ngày giao dự kiến" name="expectedDate" rules={[{ required: true, message: "Chọn ngày giao dự kiến" },
              { validator: (_, v) => (!v || !v.isBefore(dayjs(), "day") ? Promise.resolve() : Promise.reject(new Error("Ngày giao dự kiến phải từ hôm nay trở đi"))) }]}>
              <DatePicker format={D} style={{ width: "100%" }} /></Form.Item></Col>
            <Col span={12}><Form.Item label="Điều khoản bổ sung" name="additionalTerms" style={{ marginBottom: 0 }}><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item></Col>
            <Col span={12}><Form.Item label="Ghi chú" name="note" style={{ marginBottom: 0 }}><Input.TextArea autoSize={{ minRows: 2 }} /></Form.Item></Col>
          </Row>
        </Card>
      </Form>
      <Typography.Text className="hint">Nhà cung cấp, mặt hàng, số lượng và đơn giá lấy theo đề xuất đã duyệt. PO chỉ chỉnh sửa được trước khi gửi cho nhà cung cấp.</Typography.Text>
      <div className="actions-bar">
        <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
        <Button type="primary" icon={<SaveOutlined />} onClick={save}>Lưu PO</Button>
      </div>
    </div>
  );
}

/* MH-19 · Chi tiết PO và phát hành (UC-18, UC-19, UC-20*) */
export function PODetail() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const p = getPO(code) || POS[0];
  const isKho = user.role === ROLES.KHO;
  const [send, setSend] = useState(params.get("send") === "1");
  const [form] = Form.useForm();
  const grs = GRS.filter((g) => g.po === p.code);
  const history = [
    ...(p.sentAt ? [{ at: p.sentAt, by: "Nguyễn Văn A", from: "Đã tạo", to: "Đã gửi NCC", note: "Gửi qua email" }] : []),
    { at: `${p.createdAt} 09:05`, by: "Nguyễn Văn A", from: null, to: "Đã tạo", note: `Tạo từ ${p.proposal}` },
  ];
  if (p.status === "Nhận một phần") history.unshift({ at: "15/11/2026 16:30", by: "Lê Thị H", from: "Đã gửi NCC", to: "Nhận một phần", note: "GR-2026-0018 đạt 180 cuộn" });
  const cancelPO = () => modal.confirm({ title: `Hủy ${p.code}?`, content: "Đơn mua hàng đã hủy sẽ không thể khôi phục.", okText: "Hủy PO", okButtonProps: { danger: true }, cancelText: "Quay lại", onOk: () => message.success("Đã hủy đơn mua hàng") });
  const doSend = async () => { try { await form.validateFields(); setSend(false); message.success(`Đã ghi nhận gửi ${p.code} cho nhà cung cấp`); } catch { /* lỗi */ } };

  return (
    <div className="page-stack">
      <PageHead title={p.code} status={p.status} crumbs={[{ t: isKho ? "PO cần nhận" : "Đơn mua hàng", to: "/po" }, p.code]}
        extra={isKho ? (["Đã gửi NCC", "Nhận một phần"].includes(p.status) && <Button type="primary" icon={<InboxOutlined />} onClick={() => nav(`/gr/new?po=${p.code}`)}>Ghi nhận nhận hàng</Button>)
          : p.status === "Đã tạo" ? <>
            <Button danger icon={<StopOutlined />} onClick={cancelPO}>Hủy PO</Button>
            <Button icon={<EditOutlined />} onClick={() => nav(`/po/${p.code}/edit`)}>Chỉnh sửa</Button>
            <Button icon={<PrinterOutlined />} onClick={() => nav(`/po/${p.code}/print`)}>Xem / In PO</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={() => setSend(true)}>Phát hành PO</Button>
          </> : <Button icon={<PrinterOutlined />} onClick={() => nav(`/po/${p.code}/print`)}>Xem / In PO</Button>} />
      <Card title="Thông tin PO">
        <Info column={7} items={[["Nhà cung cấp", supplier(p.supplier).name, 2], ["Đề xuất", p.proposal], ["PR nguồn", p.sourcePRs.join(", ")], ["Ngày giao dự kiến", p.expectedDate],
          ["Địa điểm giao", p.location], ["Thanh toán", p.payment], ["Điều khoản bổ sung", dash(p.additionalTerms), 4], ["Tổng giá trị (đồng)", fmt(poTotal(p))]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="item" dataSource={p.lines}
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
          { key: "gr", label: `Các lần nhận hàng (${grs.length})`, children: grs.length ? (
            <Table size="small" pagination={false} rowKey="code" dataSource={grs}
              columns={[{ title: "Phiếu", dataIndex: "code", render: (v, g) => (isKho ? <Link to={`/gr/${v}`}>{v}</Link> : v) }, { title: "Ngày nhận", dataIndex: "receivedAt" }, { title: "Số phiếu giao", dataIndex: "deliveryRef" },
                { title: "Giao", render: (_, g) => fmt(g.lines.reduce((s, l) => s + l.delivered, 0)) }, { title: "Đạt", render: (_, g) => fmt(g.lines.reduce((s, l) => s + (l.passed ?? 0), 0)) },
                { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> }]} />) : <Typography.Text type="secondary">Chưa có phiếu nhận hàng.</Typography.Text> },
          { key: "h", label: "Lịch sử trạng thái", children: <HistoryTable rows={history} /> },
          { key: "r", label: "Chứng từ liên quan", children: <Typography.Text type="secondary">{p.proposal} · {p.sourcePRs.join(", ")}</Typography.Text> },
        ]} />
      </Card>
      <Modal open={send} title="Xác nhận đã gửi PO cho nhà cung cấp" onCancel={() => setSend(false)} onOk={doSend} okText="Xác nhận đã gửi" cancelText="Để sau" destroyOnClose>
        <Alert type="success" showIcon style={{ margin: "12px 0 16px" }} message="Đơn mua hàng đã đủ thông tin và sẵn sàng gửi." />
        <Form form={form} layout="vertical" requiredMark initialValues={{ sentAt: dayjs(), method: "Email" }}>
          <Form.Item label="Thời điểm gửi" name="sentAt" rules={[{ required: true, message: "Chọn thời điểm gửi" }]} extra="Mặc định là thời điểm hiện tại.">
            <DatePicker showTime={{ format: "HH:mm" }} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} /></Form.Item>
          <Form.Item label="Hình thức gửi" name="method" style={{ marginBottom: 0 }}>
            <Select options={["Email", "Gửi trực tiếp", "Zalo / tin nhắn"].map((v) => ({ value: v, label: v }))} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
