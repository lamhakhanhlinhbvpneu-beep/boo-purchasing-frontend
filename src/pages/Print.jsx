import { Button, Space } from "antd";
import { ArrowLeftOutlined, PrinterOutlined } from "@ant-design/icons";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Select, Spin } from "antd";
import { useApi } from "../api";
import { item, supplier } from "../data/lookups";
import { fmt } from "../components/ui";

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
function read3(n, full) {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
  const out = [];
  if (full || h) out.push(`${DIGITS[h]} trăm`);
  if (t > 1) out.push(`${DIGITS[t]} mươi`);
  else if (t === 1) out.push("mười");
  else if ((full || h) && u) out.push("linh");
  if (u) out.push(t > 1 && u === 1 ? "mốt" : t >= 1 && u === 5 ? "lăm" : DIGITS[u]);
  return out.join(" ");
}
export function toWords(n) {
  if (!n) return "Không đồng";
  const units = ["", " nghìn", " triệu", " tỷ"];
  const groups = [];
  for (let k = 0; n > 0; k++) { groups.unshift([n % 1000, k]); n = Math.floor(n / 1000); }
  const t = groups.map(([v, k], idx) => (v ? read3(v, idx > 0) + units[k] : "")).filter(Boolean).join(" ");
  return t.charAt(0).toUpperCase() + t.slice(1) + " đồng";
}

const PRINT_ADDR = {
  "Kho tổng Hà Nội": "Kho tổng Hà Nội, Lô C3, Khu công nghiệp Sài Đồng B, quận Long Biên, Thành phố Hà Nội",
  "Kho TP. Hồ Chí Minh": "Kho TP. Hồ Chí Minh, đường số 9, Khu công nghiệp Tân Thuận, Quận 7, Thành phố Hồ Chí Minh",
};
const Wait = () => <div style={{ padding: 120, textAlign: "center" }}><Spin size="large" /></div>;
const longDate = (d) => { if (!d) return "…";  const [dd, mm, yy] = d.split("/"); return `ngày ${dd} tháng ${mm} năm ${yy}`; };

function Sheet({ children, back, tools }) {
  const nav = useNavigate();
  return (
    <div className="print-wrap">
      <div className="print-toolbar">
        <Button icon={<ArrowLeftOutlined />} onClick={() => nav(back)}>Quay lại</Button>
        <Space>{tools}<span style={{ color: "rgba(0,0,0,.45)" }}>Khổ A4 · Times New Roman</span>
          <Button type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>In / Lưu PDF</Button></Space>
      </div>
      <div className="a4">{children}</div>
    </div>
  );
}

function Header({ no, date }) {
  return (<>
    <div className="hdr">
      <div><div className="org">CÔNG TY BOO FASHION</div><div className="rule" /><div className="docno">Số: {no}</div></div>
      <div><div className="nation">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div className="motto">Độc lập - Tự do - Hạnh phúc</div><div className="rule wide" /></div>
    </div>
    <div className="hdr"><div /><div className="place">Hà Nội, {longDate(date)}</div></div>
  </>);
}

/* MH-25 · Mẫu in RFQ (UC-06) */
export function PrintRFQ() {
  const { code } = useParams();
  const [params, setParams] = useSearchParams();
  const q = useApi(`/rfqs/${code}`);
  if (!q.data) return q.error ? <p style={{ padding: 40 }}>{q.error}</p> : <Wait />;
  const r = q.data;
  const supCode = params.get("supplier") || r.suppliers[0];
  const s = supplier(supCode);
  const m = Object.fromEntries(r.items.map((x) => [x.item, x]));
  return (
    <Sheet back={`/rfq/${r.code}`} tools={r.suppliers.length > 1 && <Select style={{ width: 260 }} value={supCode} onChange={(v) => setParams({ supplier: v })}
      options={r.suppliers.map((c) => ({ value: c, label: `Gửi: ${supplier(c).name}` }))} />}>
      <Header no={r.code} date={r.createdAt} />
      <div className="doctitle">YÊU CẦU BÁO GIÁ</div>
      <div className="docsub">Về việc báo giá nguyên phụ liệu may mặc</div>
      <p style={{ textAlign: "center" }}>Kính gửi: {s.name}</p>
      <p className="indent">Công ty BOO Fashion có nhu cầu mua các mặt hàng dưới đây. Kính đề nghị Quý Công ty gửi báo giá theo các thông tin sau:</p>
      <table>
        <thead><tr><th style={{ width: "8%" }}>STT</th><th>Tên mặt hàng</th><th style={{ width: "14%" }}>Đơn vị tính</th><th style={{ width: "14%" }}>Số lượng</th><th style={{ width: "17%" }}>Ngày cần hàng</th></tr></thead>
        <tbody>{Object.values(m).map((l, i) => (
          <tr key={l.item}><td className="c">{i + 1}</td><td>{l.item} – {item(l.item).name}{item(l.item).spec ? `, ${item(l.item).spec}` : ""}</td>
            <td className="c">{item(l.item).unit}</td><td className="r">{fmt(l.qty)}</td><td className="c">{l.needed}</td></tr>))}</tbody>
      </table>
      <p className="indent">Báo giá xin ghi rõ: đơn giá chưa bao gồm thuế GTGT (đồng Việt Nam), thời gian giao hàng và điều kiện thanh toán.{r.note ? ` Lưu ý: ${r.note.charAt(0).toLowerCase() + r.note.slice(1)}.` : ""}</p>
      <p className="indent">Thời hạn gửi báo giá: trước {longDate(r.deadline)}, qua thư điện tử mua.hang@boofashion.vn hoặc gửi trực tiếp đến Bộ phận Mua hàng &amp; Cung ứng.</p>
      <p className="indent">Trân trọng cảm ơn sự hợp tác của Quý Công ty./.</p>
      <div className="sign">
        <div className="recv"><b>Nơi nhận:</b><div>- Như trên;</div><div>- Lưu: Bộ phận Mua hàng &amp; Cung ứng.</div></div>
        <div><div className="role">NHÂN VIÊN MUA HÀNG</div><div className="note">(Ký, ghi rõ họ tên)</div><div className="name">{r.creator}</div></div>
      </div>
    </Sheet>
  );
}

/* MH-27 · Mẫu in PO (UC-18) */
export function PrintPO() {
  const { code } = useParams();
  const q = useApi(`/pos/${code}`);
  if (!q.data) return q.error ? <p style={{ padding: 40 }}>{q.error}</p> : <Wait />;
  const p = q.data;
  const s = supplier(p.supplier);
  const total = p.lines.reduce((a, l) => a + l.qty * l.price, 0);
  return (
    <Sheet back={`/po/${p.code}`}>
      <Header no={p.code} date={p.createdAt} />
      <div className="doctitle">ĐƠN ĐẶT HÀNG</div>
      <div className="docsub">Theo đề xuất mua hàng số {p.proposal}</div>
      <p>Bên bán: {[s.name, s.taxCode && `mã số thuế: ${s.taxCode}`, s.address && `địa chỉ: ${s.address}`, s.contact && `người liên hệ: ${s.contact}${s.phone ? `, điện thoại ${s.phone}` : ""}`].filter(Boolean).join("; ")}.</p>
      <p>Bên mua: Công ty BOO Fashion; người liên hệ: {p.creator}, Bộ phận Mua hàng &amp; Cung ứng.</p>
      <p>Bên mua đặt mua các mặt hàng sau:</p>
      <table>
        <thead><tr><th style={{ width: "7%" }}>STT</th><th>Tên mặt hàng</th><th style={{ width: "11%" }}>Đơn vị tính</th><th style={{ width: "13%" }}>Số lượng</th><th style={{ width: "14%" }}>Đơn giá (đồng)</th><th style={{ width: "17%" }}>Thành tiền (đồng)</th></tr></thead>
        <tbody>
          {p.lines.map((l, i) => (<tr key={l.id}><td className="c">{i + 1}</td><td>{l.item} – {item(l.item).name}</td><td className="c">{item(l.item).unit}</td>
            <td className="r">{fmt(l.qty)}</td><td className="r">{fmt(l.price)}</td><td className="r">{fmt(l.qty * l.price)}</td></tr>))}
          <tr><td /><td colSpan={4}><b>Tổng cộng (chưa bao gồm thuế GTGT)</b></td><td className="r"><b>{fmt(total)}</b></td></tr>
        </tbody>
      </table>
      <p><i>Số tiền bằng chữ: {toWords(total)}.</i></p>
      <p>1. Thời gian giao hàng: {longDate(p.expectedDate)}.</p>
      <p>2. Địa điểm giao hàng: {PRINT_ADDR[p.location] || p.address}.</p>
      <p>3. Điều kiện thanh toán: {p.payment ? `${p.payment.charAt(0).toLowerCase() + p.payment.slice(1)} kể từ ngày nhận đủ hàng đạt yêu cầu` : "theo thỏa thuận giữa hai bên"}.</p>
      <p>4. Thuế GTGT: đơn giá và tổng cộng trên chưa bao gồm thuế GTGT; thuế được tính theo hóa đơn GTGT do bên bán xuất.</p>
      {p.additionalTerms && <p>5. Điều khoản bổ sung: {p.additionalTerms.charAt(0).toLowerCase() + p.additionalTerms.slice(1)}.</p>}
      <div className="sign">
        <div><div className="role">ĐẠI DIỆN BÊN BÁN</div><div className="note">(Ký, ghi rõ họ tên, đóng dấu)</div><div className="name">{s.contact || " "}</div></div>
        <div><div className="role">ĐẠI DIỆN BÊN MUA</div><div className="note">(Ký, ghi rõ họ tên)</div><div className="name">{p.creator}</div></div>
      </div>
    </Sheet>
  );
}
