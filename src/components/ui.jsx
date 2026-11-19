import { createContext, useContext, useEffect, useState } from "react";
import { Tag, Descriptions, Table, Spin, Result, Button, Modal, Alert, Form, Input } from "antd";
import { statusColor } from "../theme";

export const fmt = (n) => (n === null || n === undefined || n === "" ? "—" : Number(n).toLocaleString("vi-VN"));

export function StatusTag({ s, style }) {
  if (!s) return <span>—</span>;
  return <Tag color={statusColor(s)} style={{ marginInlineEnd: 0, ...style }}>{s}</Tag>;
}

// Breadcrumb hiển thị trên thanh trên cùng; mỗi trang khai báo đường dẫn của mình.
export const CrumbCtx = createContext(() => {});
export function useCrumbs(items) {
  const set = useContext(CrumbCtx);
  const key = JSON.stringify(items);
  useEffect(() => { set(items); }, [key]); // eslint-disable-line
}

export function PageHead({ title, status, extra, crumbs }) {
  useCrumbs(crumbs || []);
  return (
    <div className="page-head">
      <div className="title">
        <h1>{title}</h1>
        {status && <StatusTag s={status} />}
      </div>
      {extra && <div style={{ display: "flex", gap: 8 }}>{extra}</div>}
    </div>
  );
}

export function Info({ items, column = 5 }) {
  return (
    <Descriptions layout="vertical" column={column} size="small" colon={false}
      items={items.map(([label, children, span]) => ({ label, children, span }))} />
  );
}

export function HistoryTable({ rows }) {
  return (
    <Table size="small" pagination={false} rowKey={(r, i) => i} dataSource={rows}
      columns={[
        { title: "Thời điểm", dataIndex: "at", width: 160 },
        { title: "Người thực hiện", dataIndex: "by", width: 170 },
        { title: "Trạng thái trước", dataIndex: "from", width: 170, render: (s) => (s ? <StatusTag s={s} /> : "—") },
        { title: "Trạng thái sau", dataIndex: "to", width: 170, render: (s) => <StatusTag s={s} /> },
        { title: "Ghi chú / lý do", dataIndex: "note", className: "wrap" },
      ]} />
  );
}

export const dash = (v) => (v === undefined || v === null || v === "" ? "—" : v);

// Trạng thái đang tải / lỗi khi đọc dữ liệu từ API
export function Loading({ q }) {
  if (q.error) return <Result status="warning" title="Không tải được dữ liệu" subTitle={q.error} extra={<Button onClick={q.reload}>Thử lại</Button>} />;
  return <div style={{ padding: 80, textAlign: "center" }}><Spin size="large" /></div>;
}

/* Hộp thoại hủy chứng từ: bắt buộc nhập lý do (UC-15, UC-20) */
export function CancelDialog({ open, title, okText, warning, note, onClose, onConfirm }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const ok = async () => {
    let v; try { v = await form.validateFields(); } catch { return; }
    setBusy(true);
    try { await onConfirm(v.reason.trim()); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title={title} onCancel={onClose} onOk={ok} confirmLoading={busy} okText={okText} okButtonProps={{ danger: true }} cancelText="Quay lại" destroyOnClose>
      <Alert type="warning" showIcon style={{ margin: "12px 0 16px" }} message={warning} description={note} />
      <Form form={form} layout="vertical" requiredMark preserve={false}>
        <Form.Item label="Lý do hủy" name="reason" style={{ marginBottom: 0 }} rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do hủy" }]}>
          <Input.TextArea rows={3} maxLength={500} placeholder="Ghi rõ lý do để người liên quan nắm được" /></Form.Item>
      </Form>
    </Modal>
  );
}
