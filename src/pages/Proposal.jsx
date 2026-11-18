import { useState } from "react";
import { Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, App, Alert, Radio, Modal, Tabs, Typography, Steps } from "antd";
import { PlusOutlined, SearchOutlined, SendOutlined, SaveOutlined, CheckOutlined, CloseOutlined, DeleteOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth";
import { ROLES, PROPOSALS, item, itemLabel, supplier, proposal as getP, proposalTotal } from "../data/mock";
import { PageHead, StatusTag, Info, HistoryTable, fmt, dash } from "../components/ui";
import { supplierOptions } from "./Supplier";

const D = "DD/MM/YYYY";
const STATUSES = ["Nháp", "Chờ phê duyệt", "Cần điều chỉnh", "Được phê duyệt", "Đã tạo PO", "Đã hủy"];

/* MH-14 · Danh sách đề xuất mua hàng (UC-14) */
export function ProposalList() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const isQL = user.role === ROLES.QL;
  const [f, setF] = useState({ status: params.get("status") || (isQL ? "Chờ phê duyệt" : undefined) });
  const [form] = Form.useForm();
  const data = PROPOSALS.filter((p) => (!isQL || p.status !== "Nháp") && (!f.status || p.status === f.status)
    && (!f.code || p.code.includes(f.code.toUpperCase())) && (!f.sup || p.supplier === f.sup));
  const action = (p) => {
    if (isQL) return <Link to={`/proposals/${p.code}`}>{p.status === "Chờ phê duyệt" ? "Xem xét" : "Xem"}</Link>;
    if (p.status === "Cần điều chỉnh" || p.status === "Nháp") return <Link to={`/proposals/${p.code}/edit`}>{p.status === "Nháp" ? "Sửa" : "Điều chỉnh"}</Link>;
    if (p.status === "Được phê duyệt") return <Space split="·"><Link to={`/proposals/${p.code}`}>Xem</Link><Link to={`/po/new?proposal=${p.code}`}>Tạo PO</Link></Space>;
    return <Link to={`/proposals/${p.code}`}>Xem</Link>;
  };
  return (
    <div className="page-stack">
      <PageHead title="Đề xuất mua hàng" crumbs={["Đề xuất mua hàng"]}
        extra={!isQL && <Button type="primary" icon={<PlusOutlined />} onClick={() => nav("/proposals/new")}>Lập đề xuất</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF} initialValues={f}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã đề xuất" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} /></Form.Item></Col>
            <Col span={4}><Form.Item label="PR nguồn" name="pr"><Input allowClear /></Form.Item></Col>
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={STATUSES.filter((s) => !isQL || s !== "Nháp").map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Ngày lập" name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={() => { form.setFieldsValue({ code: undefined, sup: undefined, pr: undefined, status: undefined, date: undefined }); setF({}); }}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} đề xuất` }}
          columns={[
            { title: "Mã đề xuất", dataIndex: "code", render: (v) => <Link to={`/proposals/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", className: "wrap", render: (s) => supplier(s).name },
            { title: "PR nguồn", dataIndex: "sourcePRs", className: "wrap", render: (a) => a.join(", ") },
            { title: "Tổng giá trị (đồng)", align: "right", render: (_, p) => fmt(proposalTotal(p)) },
            ...(isQL ? [{ title: "Người lập", dataIndex: "creator" }] : []),
            { title: isQL ? "Ngày trình" : "Ngày lập", dataIndex: "createdAt" },
            { title: "Lần trình", dataIndex: "submitCount", align: "right" },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, p) => action(p) },
          ]} />
      </Card>
    </div>
  );
}

/* MH-15a · Lập đề xuất – bước 1: chọn nhóm dòng hàng đã chọn NCC (UC-10) */
const GROUPS = [
  { supplier: "NCC-0001", quote: "BG-2026-0051", rfq: "RFQ-2026-0040", lines: [
    { pr: "PR-2026-0102", item: "VAI-001", qty: 200, price: 45000 }, { pr: "PR-2026-0099", item: "VAI-001", qty: 300, price: 45000 }, { pr: "PR-2026-0102", item: "PHU-014", qty: 1000, price: 51 }] },
  { supplier: "NCC-0002", quote: "BG-2026-0049", rfq: "RFQ-2026-0041", lines: [{ pr: "PR-2026-0097", item: "CHI-003", qty: 40, price: 16000 }] },
];
export function ProposalPick() {
  const nav = useNavigate();
  const [g, setG] = useState("NCC-0001");
  return (
    <div className="page-stack">
      <PageHead title="Lập đề xuất mua hàng" crumbs={[{ t: "Đề xuất mua hàng", to: "/proposals" }, "Lập đề xuất"]}
        extra={<Button type="primary" onClick={() => nav(`/proposals/new/form?supplier=${g}`)}>Tiếp tục</Button>} />
      <Card><Steps size="small" current={0} items={[{ title: "Chọn nhà cung cấp và mặt hàng" }, { title: "Hoàn thiện và trình phê duyệt" }]} /></Card>
      <Radio.Group value={g} onChange={(e) => setG(e.target.value)} style={{ width: "100%" }}>
        <div className="page-stack">
          {GROUPS.map((grp) => (
            <Card key={grp.supplier} title={<Radio value={grp.supplier}><b>{supplier(grp.supplier).name}</b> <span className="hint">({grp.lines.length} dòng · {grp.quote})</span></Radio>}
              style={{ borderColor: g === grp.supplier ? "#157552" : undefined }} styles={{ body: { paddingTop: 0 } }}>
              <Table size="middle" pagination={false} rowKey={(l) => l.pr + l.item} dataSource={grp.lines}
                columns={[
                  { title: "PR nguồn", dataIndex: "pr" }, { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
                  { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt }, { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
                  { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) }, { title: "Báo giá / RFQ", render: () => `${grp.quote} / ${grp.rfq}` },
                ]} />
            </Card>
          ))}
        </div>
      </Radio.Group>
      <Typography.Text className="hint">Mỗi đề xuất dành cho một nhà cung cấp. Danh sách gồm các mặt hàng đã chọn nhà cung cấp và chưa nằm trong đề xuất nào.</Typography.Text>
    </div>
  );
}

/* MH-15 · Lập (bước 2) / điều chỉnh đề xuất (UC-10, UC-11, UC-13, UC-15) */
export function ProposalForm() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const existing = code ? getP(code) : null;
  const grp = GROUPS.find((x) => x.supplier === (params.get("supplier") || "NCC-0001"));
  const p = existing || { code: "DX-2026-0013", supplier: grp.supplier, quote: grp.quote, status: "Nháp", reason: "Giá thấp nhất cả hai dòng, đối tác ổn định", note: "",
    lines: grp.lines.map((l) => ({ ...l, maxQty: l.qty })) };
  const [lines, setLines] = useState(p.lines.map((l, i) => ({ key: i, ...l })));
  const [form] = Form.useForm();
  const total = lines.reduce((s, l) => s + (l.qty || 0) * l.price, 0);
  const adjust = existing?.status === "Cần điều chỉnh";

  const submit = async () => {
    try { await form.validateFields(); message.success(`Đã trình ${p.code} cho Quản lý phê duyệt`); nav("/proposals"); } catch { /* lỗi tại trường */ }
  };
  const cancel = () => modal.confirm({ title: `Hủy ${p.code}?`, content: "Sau khi hủy, các mặt hàng trong đề xuất có thể đưa vào đề xuất khác.",
    okText: "Hủy đề xuất", okButtonProps: { danger: true }, cancelText: "Quay lại", onOk: () => { message.success("Đã hủy đề xuất"); nav("/proposals"); } });

  return (
    <div className="page-stack">
      <PageHead title={adjust ? `Điều chỉnh đề xuất ${p.code}` : "Lập đề xuất mua hàng"} status={p.status}
        crumbs={[{ t: "Đề xuất mua hàng", to: "/proposals" }, existing ? p.code : "Lập đề xuất"]} />
      {!existing && <Card><Steps size="small" current={1} items={[{ title: "Chọn nhà cung cấp và mặt hàng" }, { title: "Hoàn thiện và trình phê duyệt" }]} /></Card>}
      {adjust && <Alert type="warning" showIcon message={<>Lý do không phê duyệt gần nhất: <b>“{p.rejectReason}”</b></>}
        description={`Người xử lý: ${p.rejectBy} (Quản lý) · ${p.rejectAt} · Số lần bị trả lại: ${p.rejectCount}`} />}
      <Form form={form} layout="vertical" requiredMark initialValues={{ note: p.note, reason: p.reason }}>
        <div className="page-stack">
          <Card title="Thông tin đề xuất">
            <Row gutter={16}>
              <Col span={5}><Form.Item label="Mã đề xuất"><Input disabled value={existing ? p.code : "DX-2026-0013 (tự động)"} /></Form.Item></Col>
              <Col span={7}><Form.Item label="Nhà cung cấp"><Input disabled value={supplier(p.supplier).name} /></Form.Item></Col>
              <Col span={5}><Form.Item label="Báo giá tham chiếu"><Input disabled value={p.quote} /></Form.Item></Col>
              <Col span={7}><Form.Item label="Thời gian giao · Thanh toán"><Input disabled value="10 ngày · Chuyển khoản 30 ngày" /></Form.Item></Col>
              <Col span={12}><Form.Item label="Lý do chọn nhà cung cấp" name="reason" style={{ marginBottom: 0 }}><Input.TextArea disabled autoSize /></Form.Item></Col>
              <Col span={12}><Form.Item label={adjust ? "Nội dung đã điều chỉnh" : "Ghi chú"} name="note" style={{ marginBottom: 0 }}
                rules={adjust ? [{ required: true, message: "Vui lòng ghi rõ nội dung đã điều chỉnh" }] : []}><Input.TextArea autoSize={{ minRows: 1 }} /></Form.Item></Col>
            </Row>
          </Card>
          <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
            <Table size="middle" pagination={false} dataSource={lines} rowKey="key"
              summary={() => (<Table.Summary.Row><Table.Summary.Cell index={0} colSpan={5}>Tổng giá trị đề xuất</Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">{fmt(total)}</Table.Summary.Cell><Table.Summary.Cell index={6} /></Table.Summary.Row>)}
              columns={[
                { title: "PR nguồn", dataIndex: "pr" },
                { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
                { title: "Số lượng tối đa", dataIndex: "maxQty", align: "right", render: fmt },
                { title: <><span style={{ color: "#ff4d4f" }}>* </span>Số lượng đề xuất</>, width: 160, render: (_, l) => (
                  <Form.Item name={["qty", l.key]} initialValue={l.qty} style={{ margin: 0 }}
                    rules={[{ required: true, message: "Nhập số lượng" }, { type: "number", min: 1, max: l.maxQty, message: `Nhập từ 1 đến ${fmt(l.maxQty)}` }]}>
                    <InputNumber style={{ width: "100%" }} formatter={(v) => (v ? Number(v).toLocaleString("vi-VN") : "")} parser={(v) => v.replace(/\./g, "")} onChange={(v) => setLines(lines.map((x) => (x.key === l.key ? { ...x, qty: v } : x)))} /></Form.Item>) },
                { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
                { title: "Thành tiền", align: "right", render: (_, l) => fmt((l.qty || 0) * l.price) },
                { title: "", width: 50, render: (_, l) => <Button type="text" danger icon={<DeleteOutlined />} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))} /> },
              ]} />
            <Button icon={<PlusOutlined />} style={{ marginTop: 12 }}>Thêm dòng của cùng NCC</Button>
          </Card>
          <Typography.Text className="hint">Đơn giá lấy theo báo giá đã chọn. Số lượng đề xuất không vượt quá số lượng còn cần mua.</Typography.Text>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            {existing && <Button danger onClick={cancel}>Hủy đề xuất</Button>}
            <Button icon={<SaveOutlined />} onClick={() => message.success("Đã lưu đề xuất")}>Lưu</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={submit}>{adjust ? "Trình duyệt lại" : "Trình phê duyệt"}</Button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/* MH-16 · Chi tiết đề xuất và phê duyệt (UC-12, UC-14) */
export function ProposalDetail() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const p = getP(code) || PROPOSALS[1];
  const [reject, setReject] = useState(params.get("reject") === "1");
  const [form] = Form.useForm();
  const isQL = user.role === ROLES.QL;
  const canApprove = isQL && p.status === "Chờ phê duyệt" && p.creator !== user.fullName;
  const approve = () => modal.confirm({ title: `Phê duyệt ${p.code}?`, content: `Tổng giá trị ${fmt(proposalTotal(p))} đồng. Sau khi duyệt, bộ phận Mua hàng có thể lập đơn mua hàng.`,
    okText: "Phê duyệt", cancelText: "Quay lại", onOk: () => { message.success("Đã phê duyệt đề xuất"); nav("/proposals"); } });
  const doReject = async () => { try { await form.validateFields(); setReject(false); message.success("Đã trả đề xuất về Nhân viên Mua hàng"); nav("/proposals"); } catch { /* lỗi */ } };

  const history = [
    { at: `${p.createdAt} 15:20`, by: p.creator, from: "Nháp", to: "Chờ phê duyệt", note: "" },
    { at: `${p.createdAt} 10:05`, by: p.creator, from: null, to: "Nháp", note: "Tạo mới" },
  ];
  return (
    <div className="page-stack">
      <PageHead title={p.code} status={p.status} crumbs={[{ t: "Đề xuất mua hàng", to: "/proposals" }, p.code]}
        extra={<>
          {canApprove && <><Button danger icon={<CloseOutlined />} onClick={() => setReject(true)}>Không phê duyệt</Button><Button type="primary" icon={<CheckOutlined />} onClick={approve}>Phê duyệt</Button></>}
          {!isQL && p.status === "Được phê duyệt" && <Button type="primary" icon={<ShoppingCartOutlined />} onClick={() => nav(`/po/new?proposal=${p.code}`)}>Tạo PO</Button>}
          {!isQL && p.status === "Cần điều chỉnh" && <Button type="primary" onClick={() => nav(`/proposals/${p.code}/edit`)}>Điều chỉnh</Button>}
        </>} />
      <Card title="Thông tin đề xuất">
        <Info column={6} items={[["Nhà cung cấp", supplier(p.supplier).name], ["PR nguồn", p.sourcePRs.join(", ")], ["Báo giá", p.quote], ["Tổng giá trị (đồng)", fmt(proposalTotal(p))],
          ["Người lập", p.creator], ["Lần trình / bị trả lại", `${p.submitCount} / ${p.rejectCount}`], ["Lý do chọn NCC", dash(p.reason), 2], ["Điều kiện mua", dash(p.deliveryTerms), 2]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey={(l) => l.pr + l.item} dataSource={p.lines}
          summary={() => (<Table.Summary.Row><Table.Summary.Cell index={0} colSpan={5}>Tổng cộng</Table.Summary.Cell><Table.Summary.Cell index={5} align="right">{fmt(proposalTotal(p))}</Table.Summary.Cell></Table.Summary.Row>)}
          columns={[
            { title: "PR nguồn", dataIndex: "pr" }, { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
            { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt }, { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
            { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) },
          ]} />
      </Card>
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs items={[
          { key: "h", label: "Lịch sử xử lý", children: <HistoryTable rows={history} /> },
          { key: "r", label: "Chứng từ liên quan", children: <Typography.Text type="secondary">{p.sourcePRs.join(", ")} · {p.quote}</Typography.Text> },
        ]} />
      </Card>
      <Modal open={reject} title={`Không phê duyệt đề xuất ${p.code}`} onCancel={() => setReject(false)} onOk={doReject}
        okText="Xác nhận không phê duyệt" okButtonProps={{ danger: true }} cancelText="Quay lại" destroyOnClose>
        <Form form={form} layout="vertical" requiredMark style={{ marginTop: 12 }}>
          <Form.Item name="reason" label="Lý do không phê duyệt" rules={[{ required: true, message: "Vui lòng nhập lý do để người lập biết cần điều chỉnh gì" }]}
            extra="Đề xuất sẽ được gửi lại cho người lập để chỉnh sửa.">
            <Input.TextArea autoSize={{ minRows: 3 }} maxLength={500} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
