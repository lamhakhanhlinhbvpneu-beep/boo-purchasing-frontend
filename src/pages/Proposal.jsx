import { useState } from "react";
import { AutoComplete, Card, Form, Input, Select, DatePicker, Button, Table, InputNumber, Row, Col, Space, App, Alert, Radio, Modal, Tabs, Typography, Steps, Empty } from "antd";
import { PlusOutlined, SearchOutlined, SendOutlined, SaveOutlined, CheckOutlined, CloseOutlined, DeleteOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../auth";
import { api, useApi } from "../api";
import { ROLES } from "../data/constants";
import { item, itemLabel, supplier, supplierOptions } from "../data/lookups";
import { PageHead, StatusTag, Info, HistoryTable, Loading, CancelDialog, fmt, dash, searchable, matchOption, rangeParam, useListFilters } from "../components/ui";

const D = "DD/MM/YYYY";
const STATUSES = ["Nháp", "Chờ phê duyệt", "Cần điều chỉnh", "Được phê duyệt", "Đã tạo PO", "Đã hủy"];
const inRange = (s, r) => !r || (dayjs(s, D) >= r[0].startOf("day") && dayjs(s, D) <= r[1].endOf("day"));
const numFmt = { formatter: (v) => (v ? Number(v).toLocaleString("vi-VN") : ""), parser: (v) => v.replace(/\./g, "") };

/* MH-14 · Danh sách đề xuất mua hàng (UC-14) */
export function ProposalList() {
  const { user } = useAuth();
  const nav = useNavigate();
  const isQL = user.role === ROLES.QL;
  const q = useApi("/proposals");
  // Quản lý mở trang không kèm điều kiện -> mặc định xem đề xuất chờ phê duyệt
  const { form, f, setF, init, reset } = useListFilters((p) => ({
    status: p.get("status") || (isQL && !p.toString() ? "Chờ phê duyệt" : undefined),
    decision: p.get("decision"), decided: rangeParam(p.get("decided")),
  }));
  // Lọc theo quyết định GẦN NHẤT của Quản lý: đề xuất từng bị trả lại nhưng sau đó đã được duyệt chỉ tính là "Được phê duyệt"
  const decided = (p) => (!f.decision && !f.decided) || (p.lastDecision && (!f.decision || p.lastDecision.result === f.decision) && inRange(p.lastDecision.at, f.decided));
  const prOptions = [...new Set((q.data || []).flatMap((p) => p.sourcePRs))].sort().reverse().map((c) => ({ value: c, label: c }));
  const data = (q.data || []).filter((p) => (!f.status || p.status === f.status) && (!f.code || p.code.includes(f.code.trim().toUpperCase()))
    && (!f.sup || p.supplier === f.sup) && (!f.pr || p.sourcePRs.some((x) => x.includes(f.pr.trim().toUpperCase()))) && inRange(p.createdAt, f.date) && decided(p));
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
        <Form form={form} layout="vertical" onFinish={setF} initialValues={init}>
          <Row gutter={16} align="bottom">
            <Col span={4}><Form.Item label="Mã đề xuất" name="code"><Input allowClear /></Form.Item></Col>
            <Col span={5}><Form.Item label="Nhà cung cấp" name="sup"><Select allowClear placeholder="Tất cả" options={supplierOptions(false)} {...searchable} /></Form.Item></Col>
            <Col span={4}><Form.Item label="PR nguồn" name="pr"><AutoComplete allowClear placeholder="Gõ hoặc chọn mã PR" options={prOptions} filterOption={matchOption} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Trạng thái" name="status"><Select allowClear placeholder="Tất cả" options={STATUSES.filter((s) => !isQL || s !== "Nháp").map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Ngày lập" name="date"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} /></Form.Item></Col>
            <Col span={4}><Form.Item label="Kết quả duyệt gần nhất" name="decision"><Select allowClear placeholder="Tất cả" options={["Được phê duyệt", "Không phê duyệt"].map((s) => ({ value: s, label: s }))} /></Form.Item></Col>
            <Col span={6}><Form.Item label="Ngày duyệt gần nhất" name="decided"><DatePicker.RangePicker format={D} placeholder={["Từ", "Đến"]} style={{ width: "100%" }} /></Form.Item></Col>
            <Col flex="none"><Form.Item><Space><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button><Button onClick={reset}>Đặt lại</Button></Space></Form.Item></Col>
          </Row>
        </Form>
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <Table rowKey="code" dataSource={data} loading={q.loading} pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} đề xuất` }}
          columns={[
            { title: "Mã đề xuất", dataIndex: "code", render: (v) => <Link to={`/proposals/${v}`}>{v}</Link> },
            { title: "Nhà cung cấp", dataIndex: "supplier", className: "wrap", render: (s) => supplier(s).name },
            { title: "PR nguồn", dataIndex: "sourcePRs", className: "wrap", render: (a) => a.join(", ") },
            { title: "Tổng giá trị (đồng)", dataIndex: "total", align: "right", render: fmt },
            ...(isQL ? [{ title: "Người lập", dataIndex: "creator" }] : []),
            { title: "Ngày lập", dataIndex: "createdAt" },
            { title: "Lần trình", dataIndex: "submitCount", align: "right" },
            { title: "Trạng thái", dataIndex: "status", render: (s) => <StatusTag s={s} /> },
            { title: "Thao tác", render: (_, p) => action(p) },
          ]} />
      </Card>
    </div>
  );
}

/* MH-15a · Lập đề xuất – bước 1: chọn nhà cung cấp (UC-10) */
export function ProposalPick() {
  const nav = useNavigate();
  const q = useApi("/proposals/candidates");
  const [g, setG] = useState(null);
  if (!q.data) return <Loading q={q} />;
  const groups = q.data;
  const cur = g || groups[0]?.supplier;
  return (
    <div className="page-stack">
      <PageHead title="Lập đề xuất mua hàng" crumbs={[{ t: "Đề xuất mua hàng", to: "/proposals" }, "Lập đề xuất"]}
        extra={groups.length > 0 && <Button type="primary" onClick={() => nav(`/proposals/new/form?supplier=${cur}`)}>Tiếp tục</Button>} />
      <Card><Steps size="small" current={0} items={[{ title: "Chọn nhà cung cấp và mặt hàng" }, { title: "Hoàn thiện và trình phê duyệt" }]} /></Card>
      {!groups.length ? <Card><Empty description="Chưa có mặt hàng nào đã chọn nhà cung cấp. Hãy so sánh báo giá và chọn nhà cung cấp trước." /></Card> : (
        <Radio.Group value={cur} onChange={(e) => setG(e.target.value)} style={{ width: "100%" }}>
          <div className="page-stack">
            {groups.map((grp) => (
              <Card key={grp.supplier} title={<Radio value={grp.supplier}><b>{supplier(grp.supplier).name}</b> <span className="hint">({grp.lines.length} dòng · {grp.quotes.join(", ")})</span></Radio>}
                style={{ borderColor: cur === grp.supplier ? "#157552" : undefined }} styles={{ body: { paddingTop: 0 } }}>
                <Table size="middle" pagination={false} rowKey="selectionId" dataSource={grp.lines}
                  columns={[
                    { title: "PR nguồn", dataIndex: "pr" }, { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
                    { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt }, { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
                    { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) }, { title: "Báo giá / RFQ", render: (_, l) => `${l.quote} / ${l.rfq}` },
                  ]} />
              </Card>
            ))}
          </div>
        </Radio.Group>
      )}
      <Typography.Text className="hint">Mỗi đề xuất dành cho một nhà cung cấp. Danh sách gồm các mặt hàng đã chọn nhà cung cấp và chưa nằm trong đề xuất nào.</Typography.Text>
    </div>
  );
}

/* MH-15 · Lập (bước 2) / điều chỉnh đề xuất (UC-10, UC-11, UC-13, UC-15) */
export function ProposalForm() {
  const { code } = useParams();
  const ex = useApi(code ? `/proposals/${code}` : null);
  const cand = useApi("/proposals/candidates");
  if ((code && !ex.data) || !cand.data) return <Loading q={code && !ex.data ? ex : cand} />;
  return <ProposalFormInner existing={ex.data} candidates={cand.data} />;
}

function ProposalFormInner({ existing, candidates }) {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const [busy, setBusy] = useState(false);
  const supCode = existing?.supplier || params.get("supplier");
  const grp = candidates.find((x) => x.supplier === supCode) || { lines: [], quotes: [], reason: "", terms: "" };
  const p = existing || { supplier: supCode, quote: grp.quotes.join(", "), status: "Nháp", reason: grp.reason, deliveryTerms: grp.terms, note: "",
    lines: grp.lines.map((l) => ({ selectionId: l.selectionId, pr: l.pr, item: l.item, maxQty: l.qty, qty: l.qty, price: l.price })) };
  const [lines, setLines] = useState(p.lines.map((l) => ({ ...l, key: l.selectionId })));
  const [form] = Form.useForm();
  const total = lines.reduce((s, l) => s + (l.qty || 0) * l.price, 0);
  const adjust = existing?.status === "Cần điều chỉnh";
  const extra = grp.lines.filter((l) => !lines.some((x) => x.selectionId === l.selectionId));

  const save = async (submit) => {
    try { await form.validateFields(submit ? undefined : lines.map((l) => ["qty", l.key])); } catch { message.error("Vui lòng kiểm tra lại các ô được tô đỏ"); return; }
    const body = { submit, note: form.getFieldValue("note"), lines: lines.map((l) => ({ selectionId: l.selectionId, qty: l.qty })) };
    setBusy(true);
    try {
      const r = existing ? await api("PUT", `/proposals/${existing.code}`, body) : await api("POST", "/proposals", body);
      message.success(submit ? `Đã trình ${r.code} cho Quản lý phê duyệt` : `Đã lưu ${r.code}`);
      nav(`/proposals/${r.code}`);
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  const [cancelOpen, setCancelOpen] = useState(false);
  const doCancel = async (reason) => {
    try { await api("POST", `/proposals/${existing.code}/cancel`, { reason }); message.success("Đã hủy đề xuất"); nav("/proposals"); } catch (e) { message.error(e.message); }
  };

  if (!existing && !lines.length) return <Card><Empty description="Không còn mặt hàng nào của nhà cung cấp này để lập đề xuất." /></Card>;
  return (
    <div className="page-stack">
      <PageHead title={adjust ? `Điều chỉnh đề xuất ${existing.code}` : existing ? `Chỉnh sửa ${existing.code}` : "Lập đề xuất mua hàng"} status={p.status}
        crumbs={[{ t: "Đề xuất mua hàng", to: "/proposals" }, existing ? existing.code : "Lập đề xuất"]} />
      {!existing && <Card><Steps size="small" current={1} items={[{ title: "Chọn nhà cung cấp và mặt hàng" }, { title: "Hoàn thiện và trình phê duyệt" }]} /></Card>}
      {adjust && <Alert type="warning" showIcon message={<>Lý do không phê duyệt gần nhất: <b>“{p.rejectReason}”</b></>}
        description={`Người xử lý: ${p.rejectBy} (Quản lý) · ${p.rejectAt} · Số lần bị trả lại: ${p.rejectCount}`} />}
      <Form form={form} layout="vertical" requiredMark initialValues={{ note: p.note, reason: p.reason }}>
        <div className="page-stack">
          <Card title="Thông tin đề xuất">
            <Row gutter={16}>
              <Col span={5}><Form.Item label="Mã đề xuất"><Input disabled value={existing?.code ?? "Tự động tạo khi lưu"} /></Form.Item></Col>
              <Col span={7}><Form.Item label="Nhà cung cấp"><Input disabled value={supplier(p.supplier).name} /></Form.Item></Col>
              <Col span={5}><Form.Item label="Báo giá tham chiếu"><Input disabled value={p.quote} /></Form.Item></Col>
              <Col span={7}><Form.Item label="Thời gian giao · Thanh toán"><Input disabled value={p.deliveryTerms || "—"} /></Form.Item></Col>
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
                    <InputNumber style={{ width: "100%" }} {...numFmt} onChange={(v) => setLines(lines.map((x) => (x.key === l.key ? { ...x, qty: v } : x)))} /></Form.Item>) },
                { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
                { title: "Thành tiền", align: "right", render: (_, l) => fmt((l.qty || 0) * l.price) },
                { title: "", width: 50, render: (_, l) => <Button type="text" danger icon={<DeleteOutlined />} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))} /> },
              ]} />
            {extra.length > 0 && (
              <Select style={{ marginTop: 12, minWidth: 360 }} placeholder={<><PlusOutlined /> Thêm mặt hàng của cùng nhà cung cấp</>} value={null}
                options={extra.map((l) => ({ value: l.selectionId, label: `${itemLabel(l.item)} · ${l.pr} (${fmt(l.qty)} ${item(l.item).unit.toLowerCase()})` }))}
                onChange={(id) => { const l = extra.find((x) => x.selectionId === id); setLines([...lines, { selectionId: id, key: id, pr: l.pr, item: l.item, maxQty: l.qty, qty: l.qty, price: l.price }]); }} />)}
          </Card>
          <Typography.Text className="hint">Đơn giá lấy theo báo giá đã chọn. Số lượng đề xuất không vượt quá số lượng còn cần mua.</Typography.Text>
          <div className="actions-bar">
            <Button onClick={() => nav(-1)}>Hủy bỏ</Button>
            {existing && <Button danger onClick={() => setCancelOpen(true)}>Hủy đề xuất</Button>}
            <Button icon={<SaveOutlined />} loading={busy} onClick={() => save(false)}>Lưu</Button>
            <Button type="primary" icon={<SendOutlined />} loading={busy} onClick={() => save(true)}>{adjust ? "Trình duyệt lại" : "Trình phê duyệt"}</Button>
          </div>
        </div>
      </Form>
      {existing && <CancelDialog open={cancelOpen} title={`Hủy ${existing.code}?`} okText="Hủy đề xuất" onClose={() => setCancelOpen(false)} onConfirm={doCancel}
        warning="Đề xuất đã hủy không thể khôi phục." note="Các mặt hàng trong đề xuất sẽ được giải phóng để đưa vào đề xuất khác." />}
    </div>
  );
}

/* MH-16 · Chi tiết đề xuất và phê duyệt (UC-12, UC-14) */
export function ProposalDetail() {
  const { code } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const { message, modal } = App.useApp();
  const q = useApi(`/proposals/${code}`);
  const [reject, setReject] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  if (!q.data) return <Loading q={q} />;
  const p = q.data;
  const isQL = user.role === ROLES.QL;
  const canApprove = isQL && p.status === "Chờ phê duyệt" && p.creatorId !== user.id;
  const approve = () => modal.confirm({ title: `Phê duyệt ${p.code}?`, content: `Tổng giá trị ${fmt(p.total)} đồng. Sau khi duyệt, bộ phận Mua hàng có thể lập đơn mua hàng.`,
    okText: "Phê duyệt", cancelText: "Quay lại",
    onOk: async () => { try { await api("POST", `/proposals/${p.code}/approve`); message.success("Đã phê duyệt đề xuất"); q.reload(); } catch (e) { message.error(e.message); } } });
  const doReject = async () => {
    let v; try { v = await form.validateFields(); } catch { return; }
    setBusy(true);
    try { await api("POST", `/proposals/${p.code}/reject`, v); setReject(false); message.success("Đã trả đề xuất về người lập"); q.reload(); }
    catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  const canCancel = !isQL && ["Nháp", "Chờ phê duyệt", "Cần điều chỉnh", "Được phê duyệt"].includes(p.status);
  const doCancel = async (reason) => {
    try { await api("POST", `/proposals/${p.code}/cancel`, { reason }); setCancelOpen(false); message.success("Đã hủy đề xuất"); q.reload(); } catch (e) { message.error(e.message); }
  };
  const submit = () => modal.confirm({ title: `Trình ${p.code} cho Quản lý phê duyệt?`, okText: "Trình phê duyệt", cancelText: "Quay lại",
    onOk: async () => { try { await api("POST", `/proposals/${p.code}/submit`); message.success("Đã trình phê duyệt"); q.reload(); } catch (e) { message.error(e.message); } } });

  return (
    <div className="page-stack">
      <PageHead title={p.code} status={p.status} crumbs={[{ t: "Đề xuất mua hàng", to: "/proposals" }, p.code]}
        extra={<>
          {canApprove && <><Button danger icon={<CloseOutlined />} onClick={() => setReject(true)}>Không phê duyệt</Button><Button type="primary" icon={<CheckOutlined />} onClick={approve}>Phê duyệt</Button></>}
          {!isQL && p.status === "Nháp" && <><Button onClick={() => nav(`/proposals/${p.code}/edit`)}>Chỉnh sửa</Button><Button type="primary" icon={<SendOutlined />} onClick={submit}>Trình phê duyệt</Button></>}
          {!isQL && p.status === "Được phê duyệt" && <Button type="primary" icon={<ShoppingCartOutlined />} onClick={() => nav(`/po/new?proposal=${p.code}`)}>Tạo PO</Button>}
          {!isQL && p.status === "Cần điều chỉnh" && <Button type="primary" onClick={() => nav(`/proposals/${p.code}/edit`)}>Điều chỉnh</Button>}
          {!isQL && p.po && <Button onClick={() => nav(`/po/${p.po}`)}>Xem {p.po}</Button>}
          {canCancel && <Button danger onClick={() => setCancelOpen(true)}>Hủy đề xuất</Button>}
        </>} />
      {isQL && p.status === "Chờ phê duyệt" && p.creatorId === user.id && <Alert type="info" showIcon message="Đề xuất do bạn lập nên cần một quản lý khác phê duyệt." />}
      {p.status === "Cần điều chỉnh" && p.rejectReason && <Alert type="warning" showIcon message={<>Lý do không phê duyệt: <b>“{p.rejectReason}”</b></>} description={`${p.rejectBy} · ${p.rejectAt}`} />}
      <Card title="Thông tin đề xuất">
        <Info column={6} items={[["Nhà cung cấp", supplier(p.supplier).name], ["PR nguồn", p.sourcePRs.join(", ")], ["Báo giá", dash(p.quote)], ["Tổng giá trị (đồng)", fmt(p.total)],
          ["Người lập", p.creator], ["Lần trình / bị trả lại", `${p.submitCount} / ${p.rejectCount}`], ["Lý do chọn NCC", dash(p.reason), 2], ["Điều kiện mua", dash(p.deliveryTerms), 2], ["Ghi chú", dash(p.note), 2]]} />
      </Card>
      <Card title="Dòng hàng" styles={{ body: { paddingTop: 0 } }}>
        <Table size="middle" pagination={false} rowKey="id" dataSource={p.lines}
          summary={() => (<Table.Summary.Row><Table.Summary.Cell index={0} colSpan={5}>Tổng cộng</Table.Summary.Cell><Table.Summary.Cell index={5} align="right">{fmt(p.total)}</Table.Summary.Cell></Table.Summary.Row>)}
          columns={[
            { title: "PR nguồn", dataIndex: "pr" }, { title: "Mặt hàng", dataIndex: "item", render: itemLabel },
            { title: "Đơn vị tính", dataIndex: "item", render: (c) => item(c).unit },
            { title: "Số lượng", dataIndex: "qty", align: "right", render: fmt }, { title: "Đơn giá", dataIndex: "price", align: "right", render: fmt },
            { title: "Thành tiền", align: "right", render: (_, l) => fmt(l.qty * l.price) },
          ]} />
      </Card>
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs items={[
          { key: "h", label: "Lịch sử xử lý", children: <HistoryTable rows={p.history} /> },
          { key: "r", label: "Chứng từ liên quan", children: (
            <Space size="large" wrap>
              <span>PR nguồn: {p.sourcePRs.map((c) => (isQL ? <b key={c} style={{ marginRight: 8 }}>{c}</b> : <Link key={c} to={`/pr/${c}`} style={{ marginRight: 8 }}>{c}</Link>))}</span>
              {p.rfq && <span>Yêu cầu báo giá: {isQL ? <b>{p.rfq}</b> : <Link to={`/rfq/${p.rfq}`}>{p.rfq}</Link>}</span>}
              {p.quote && <span>Báo giá: <b>{p.quote}</b></span>}
              {p.po && <span>Đơn mua hàng: {isQL ? <b>{p.po}</b> : <Link to={`/po/${p.po}`}>{p.po}</Link>}</span>}
            </Space>) },
        ]} />
      </Card>
      <CancelDialog open={cancelOpen} title={`Hủy ${p.code}?`} okText="Hủy đề xuất" onClose={() => setCancelOpen(false)} onConfirm={doCancel}
        warning={p.status === "Chờ phê duyệt" ? "Đề xuất đang chờ Quản lý phê duyệt; hủy sẽ rút đề xuất lại." : "Đề xuất đã hủy không thể khôi phục."}
        note="Các mặt hàng trong đề xuất sẽ được giải phóng để đưa vào đề xuất khác." />
      <Modal open={reject} title={`Không phê duyệt đề xuất ${p.code}`} onCancel={() => setReject(false)} onOk={doReject} confirmLoading={busy}
        okText="Xác nhận không phê duyệt" okButtonProps={{ danger: true }} cancelText="Quay lại" destroyOnClose>
        <Form form={form} layout="vertical" requiredMark style={{ marginTop: 12 }} preserve={false}>
          <Form.Item name="reason" label="Lý do không phê duyệt" rules={[{ required: true, message: "Vui lòng nhập lý do để người lập biết cần điều chỉnh gì" }]}
            extra="Đề xuất sẽ được gửi lại cho người lập để chỉnh sửa.">
            <Input.TextArea autoSize={{ minRows: 3 }} maxLength={500} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
