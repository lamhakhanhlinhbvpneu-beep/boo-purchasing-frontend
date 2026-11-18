import { useState } from "react";
import { Card, Form, Input, Select, Button, Table, Row, Col, Space, Modal, Tabs, App, Alert } from "antd";
import { PlusOutlined, SearchOutlined, EditOutlined, StopOutlined, CheckOutlined } from "@ant-design/icons";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { SUPPLIERS, RFQS, QUOTES, supplier as getSup } from "../data/mock";
import { PageHead, StatusTag, Info, fmt } from "../components/ui";

function SupplierModal({ open, onClose, data, demoErr }) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const ok = async () => {
    try { await form.validateFields(); message.success(data ? "Đã cập nhật nhà cung cấp" : "Đã thêm NCC-0006"); onClose(); } catch { /* lỗi hiện tại trường */ }
  };
  const taxRule = { validator: (_, v) => (v && SUPPLIERS.some((s) => s.taxCode === v && s.code !== data?.code)
    ? Promise.reject(new Error(`Mã số thuế này đã có trong danh sách (${SUPPLIERS.find((s) => s.taxCode === v).name})`)) : Promise.resolve()) };
  return (
    <Modal open={open} onCancel={onClose} onOk={ok} width={640} title={data ? `Cập nhật ${data.code}` : "Thêm nhà cung cấp"} okText="Lưu" cancelText="Hủy bỏ" destroyOnClose
      afterOpenChange={(o) => o && demoErr && form.validateFields(["taxCode"]).catch(() => {})}>
      <Form form={form} layout="vertical" requiredMark style={{ marginTop: 16 }}
        initialValues={data || (demoErr ? { name: "Công ty TNHH Dệt Phú Thịnh", taxCode: "0301234567" } : {})}>
        <Row gutter={16}>
          <Col span={12}><Form.Item label="Mã NCC"><Input disabled value={data?.code ?? "NCC-0006 (tự động)"} /></Form.Item></Col>
          <Col span={12}><Form.Item label="Mã số thuế" name="taxCode" rules={[{ pattern: /^\d{10}(\d{3})?$/, message: "Mã số thuế gồm 10 hoặc 13 chữ số" }, taxRule]}><Input /></Form.Item></Col>
          <Col span={24}><Form.Item label="Tên nhà cung cấp" name="name" rules={[{ required: true, message: "Nhập tên nhà cung cấp" }]}><Input /></Form.Item></Col>
          <Col span={24}><Form.Item label="Địa chỉ" name="address"><Input /></Form.Item></Col>
          <Col span={12}><Form.Item label="Người liên hệ" name="contact"><Input /></Form.Item></Col>
          <Col span={12}><Form.Item label="Điện thoại" name="phone"><Input /></Form.Item></Col>
          <Col span={24}><Form.Item label="Email" name="email" rules={[{ type: "email", message: "Email không hợp lệ" }]} style={{ marginBottom: 0 }}><Input /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

/* MH-07 · Danh sách nhà cung cấp (UC-05) */
export function SupplierList() {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get("add") === "1");
  const [f, setF] = useState({});
  const [form] = Form.useForm();
  const data = SUPPLIERS.filter((s) => (!f.q || (s.code + s.name).toLowerCase().includes(f.q.toLowerCase()))
    && (!f.tax || s.taxCode.includes(f.tax)) && (!f.status || s.status === f.status));
  return (
    <div className="page-stack">
      <PageHead title="Nhà cung cấp" crumbs={["NCC và báo giá", "Nhà cung cấp"]}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>Thêm NCC</Button>} />
      <Card>
        <Form form={form} layout="vertical" onFinish={setF}>
          <Row gutter={16} align="bottom">
            <Col span={7}><Form.Item label="Mã / tên NCC" name="q"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Mã số thuế" name="tax"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={["Đang hoạt động", "Ngừng hoạt động"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={() => { form.resetFields(); setF({}); }}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} NCC` }}
          columns={[
            { title: "Mã NCC", dataIndex: "code", render: (v) => <Link to={`/suppliers/${v}`}>{v}</Link> },
            { title: "Tên nhà cung cấp", dataIndex: "name" },
            { title: "Mã số thuế", dataIndex: "taxCode" },
            { title: "Người liên hệ", dataIndex: "contact" },
            { title: "Điện thoại", dataIndex: "phone" },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, r) => <Link to={`/suppliers/${r.code}`}>Xem</Link> },
          ]} />
      </Card>
      <SupplierModal open={open} onClose={() => setOpen(false)} demoErr={params.get("demo") === "error"} />
    </div>
  );
}

/* MH-07b · Chi tiết nhà cung cấp (UC-05) */
export function SupplierDetail() {
  const { code } = useParams();
  const s = getSup(code) || SUPPLIERS[0];
  const { modal, message } = App.useApp();
  const [edit, setEdit] = useState(false);
  const active = s.status === "Đang hoạt động";
  const rfqs = RFQS.filter((r) => r.status !== "Nháp" && r.suppliers.includes(s.code));
  const quotes = QUOTES.filter((q) => q.supplier === s.code);
  const toggle = () => modal.confirm({
    title: active ? `Ngừng hoạt động ${s.name}?` : `Kích hoạt lại ${s.name}?`,
    content: active ? "Nhà cung cấp sẽ không còn được chọn khi gửi yêu cầu báo giá mới. Các chứng từ cũ vẫn được giữ nguyên." : "Nhà cung cấp sẽ được chọn lại được khi gửi yêu cầu báo giá.",
    okText: "Xác nhận", cancelText: "Quay lại", okButtonProps: { danger: active },
    onOk: () => message.success("Đã cập nhật trạng thái nhà cung cấp"),
  });
  return (
    <div className="page-stack">
      <PageHead title={s.name} status={s.status} crumbs={[{ t: "Nhà cung cấp", to: "/suppliers" }, s.code]}
        extra={<>
          <Button icon={active ? <StopOutlined /> : <CheckOutlined />} danger={active} onClick={toggle}>{active ? "Ngừng hoạt động" : "Kích hoạt lại"}</Button>
          <Button type="primary" icon={<EditOutlined />} onClick={() => setEdit(true)}>Cập nhật</Button>
        </>} />
      {!active && <Alert type="warning" showIcon message="Nhà cung cấp đang ngừng hoạt động nên không được chọn khi gửi yêu cầu báo giá mới." />}
      <Card title="Thông tin nhà cung cấp">
        <Info column={5} items={[["Mã NCC", s.code], ["Mã số thuế", s.taxCode], ["Người liên hệ", s.contact], ["Điện thoại", s.phone], ["Email", s.email], ["Địa chỉ", s.address, 5]]} />
      </Card>
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs items={[
          { key: "rfq", label: `RFQ đã nhận (${rfqs.length})`, children: (
            <Table size="small" rowKey="code" pagination={false} dataSource={rfqs}
              columns={[
                { title: "Mã RFQ", dataIndex: "code", render: (v) => <Link to={`/rfq/${v}`}>{v}</Link> },
                { title: "Ngày gửi", dataIndex: "createdAt" }, { title: "Hạn phản hồi", dataIndex: "deadline" },
                { title: "Báo giá", render: (_, r) => { const q = quotes.find((x) => x.rfq === r.code); return q ? `Đã nhận (${q.code})` : "Chưa nhận"; } },
                { title: "Trạng thái RFQ", dataIndex: "status", render: (x) => <StatusTag s={x} /> },
              ]} />) },
          { key: "q", label: `Báo giá (${quotes.length})`, children: (
            <Table size="small" rowKey="code" pagination={false} dataSource={quotes}
              columns={[
                { title: "Mã báo giá", dataIndex: "code" }, { title: "RFQ", dataIndex: "rfq" }, { title: "Ngày nhận", dataIndex: "receivedAt" },
                { title: "Thời gian giao", dataIndex: "leadDays", render: (d) => `${d} ngày` },
                { title: "Lựa chọn", dataIndex: "selected", render: (v) => <StatusTag s={v ? "Được chọn" : "Chưa chọn"} /> },
              ]} />) },
        ]} />
      </Card>
      <SupplierModal open={edit} onClose={() => setEdit(false)} data={s} />
    </div>
  );
}

export const supplierOptions = (onlyActive = true) =>
  SUPPLIERS.filter((s) => !onlyActive || s.status === "Đang hoạt động").map((s) => ({ value: s.code, label: s.name }));
export { fmt };
