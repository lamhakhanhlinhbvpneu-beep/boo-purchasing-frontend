// Xuất báo cáo ra file Excel (.xlsx) ngay trên trình duyệt.
// Bước 1: dựng nội dung file (buildPOReport / buildSummary) -> dùng cho màn hình xem trước.
// Bước 2: ghi đúng nội dung đó ra .xlsx (downloadXlsx). Ô tổng cộng và tỷ trọng là công thức Excel,
// đồng thời lưu sẵn kết quả tính để file mở ở chế độ chỉ xem (Protected View, xem trước trên điện thoại,
// Google Drive…) vẫn hiện số. Thư viện exceljs chỉ tải khi bấm "Tải file Excel".
import dayjs from "dayjs";
import { supplier } from "./lookups";

export const NUM = "#,##0";
export const PCT = "0.0%";
const DEC = "0.0";
const GREEN = "FF157552";
const FONT = "Arial";

const colName = (n) => String.fromCharCode(64 + n);
const sum = (a) => a.reduce((s, v) => s + (Number(v) || 0), 0);
// Phần trăm từ máy chủ (vd. 99,8) -> tỉ lệ cho ô định dạng % (0,998)
const rate = (v) => (v == null ? null : Number((v / 100).toFixed(4)));
const period = (range) => `${range[0].format("DD/MM/YYYY")} – ${range[1].format("DD/MM/YYYY")}`;
const fileDate = (range) => `${range[0].format("DD-MM-YYYY")}_${range[1].format("DD-MM-YYYY")}`;
const stamp = (user) => `Xuất lúc ${dayjs().format("HH:mm DD/MM/YYYY")} bởi ${user.fullName}`;
// Ô công thức: f = công thức Excel, v = kết quả tính sẵn
const F = (f, v) => ({ f, v });
export const cellValue = (c) => (c && typeof c === "object" ? c.v : c);

// Mỗi trang tính: tiêu đề, các dòng tiêu chí, cột [tên, độ rộng, định dạng], dòng dữ liệu, dòng tổng (nếu có).
// Hàng tiêu đề cột nằm ở dòng 3 + số dòng tiêu chí; dữ liệu bắt đầu ngay sau.
const layout = (lines) => { const h = 3 + lines.length; return { h, first: h + 1 }; };

/* Báo cáo đơn mua hàng: số PO theo nhà cung cấp và trạng thái */
export function buildPOReport(data, { range, sup, st }, user) {
  const lines = [`Thời gian lập PO: ${period(range)}`, `Nhà cung cấp: ${sup ? supplier(sup).name : "Tất cả"} · Trạng thái PO: ${st || "Tất cả"}`,
    `${stamp(user)}. Tổng giá trị không tính PO đã hủy.`];
  const { first } = layout(lines);
  const last = first + data.length - 1; const tot = last + 1;
  const total = sum(data.map((r) => r.value));
  const rows = data.map((r, i) => {
    const n = first + i;
    const count = r.created + r.sent + r.partial + r.done + r.cancelled;
    return [r.sup, supplier(r.sup).name, r.created, r.sent, r.partial, r.done, r.cancelled,
      F(`SUM(C${n}:G${n})`, count), r.value, F(`IF($I$${tot}=0,0,I${n}/$I$${tot})`, total ? r.value / total : 0), r.pos.join(", ")];
  });
  const col = (c) => rows.map((r) => cellValue(r[c]));
  const totalRow = data.length ? ["", "Tổng cộng", ...[2, 3, 4, 5, 6, 7, 8].map((c) => F(`SUM(${colName(c + 1)}${first}:${colName(c + 1)}${last})`, sum(col(c)))),
    F(`SUM(J${first}:J${last})`, total ? 1 : 0), ""] : null;
  return {
    fileName: `Bao_cao_don_mua_hang_${fileDate(range)}.xlsx`,
    sheets: [{
      name: "Đơn mua hàng", title: "Báo cáo đơn mua hàng", lines,
      cols: [["Mã NCC", 11], ["Nhà cung cấp", 42], ["Đã tạo", 9, NUM], ["Đã gửi NCC", 11, NUM], ["Nhận một phần", 11, NUM], ["Hoàn tất", 10, NUM], ["Đã hủy", 9, NUM],
        ["Tổng số PO", 11, NUM], ["Tổng giá trị (đồng)", 18, NUM], ["Tỷ trọng", 10, PCT], ["Các PO", 60]],
      rows, total: totalRow,
    }],
  };
}

/* Thống kê tổng hợp: chỉ số, hoạt động theo tháng, cơ cấu theo nhóm hàng */
export function buildSummary(data, { range }, user) {
  const k = data.kpi;
  const lines = [`Khoảng thời gian: ${period(range)}`, `${stamp(user)}. Số liệu PO và nhóm hàng tính theo ngày gửi PO cho nhà cung cấp, không gồm PO đã hủy.`];
  const { first } = layout(lines);

  const kpi = {
    name: "Chỉ số", title: "Thống kê tổng hợp mua hàng – chỉ số", lines,
    cols: [["Chỉ số", 36], ["Giá trị", 18], ["Ghi chú", 56]],
    rows: [
      ["Giá trị PO đã phát hành (đồng)", k.poValue, `${k.poSent} PO gửi nhà cung cấp`],
      ["Thời gian xử lý trung bình (ngày)", k.leadDays, `Từ khi gửi PR đến khi gửi PO · ${k.leadCount} PR`],
      ["Tỷ lệ giao đúng hạn", rate(k.onTimeRate), `Lần giao đầu đúng hạn · ${k.doneCount} PO`],
      ["Tỷ lệ hàng đạt khi kiểm tra", rate(k.acceptRate), "Tính trên số lượng đã giao"],
      ["Tỷ lệ đề xuất bị trả lại", rate(k.returnRate), "Trên số lượt trình duyệt"],
    ],
    rowFormats: [NUM, DEC, PCT, PCT, PCT], // định dạng riêng cho cột "Giá trị" của từng dòng
    total: null,
  };

  const M = data.months;
  const mLast = first + M.length - 1;
  const mKeys = ["prSent", "rfqSent", "quotes", "submitted", "approved", "returned", "poSent", "poValue", "grs"];
  const months = {
    name: "Theo tháng", title: "Hoạt động mua hàng theo tháng", lines,
    cols: [["Tháng", 10], ["PR đã gửi", 10, NUM], ["RFQ đã gửi", 10, NUM], ["Báo giá nhận", 11, NUM], ["Lượt trình đề xuất", 12, NUM], ["Được duyệt", 10, NUM],
      ["Bị trả lại", 10, NUM], ["PO đã gửi NCC", 11, NUM], ["Giá trị PO (đồng)", 18, NUM], ["Lượt nhận hàng", 11, NUM], ["Tỷ lệ hàng đạt", 11, PCT]],
    rows: M.map((r) => [r.month, ...mKeys.map((x) => r[x]), rate(r.acceptRate)]),
    // Tỷ lệ đạt cả kỳ tính theo số lượng nên không cộng được từ các tháng: lấy chỉ số của cả kỳ
    total: M.length ? ["Tổng cộng", ...mKeys.map((x, i) => F(`SUM(${colName(i + 2)}${first}:${colName(i + 2)}${mLast})`, sum(M.map((r) => r[x])))), rate(k.acceptRate)] : null,
  };

  const G = data.groups;
  const gLast = first + G.length - 1; const gTot = gLast + 1;
  const gTotal = sum(G.map((g) => g.value));
  const groups = {
    name: "Theo nhóm hàng", title: "Cơ cấu giá trị mua theo nhóm hàng", lines,
    cols: [["Nhóm hàng", 32], ["Số dòng PO", 12, NUM], ["Giá trị (đồng)", 18, NUM], ["Tỷ trọng", 10, PCT]],
    rows: G.map((g, i) => [g.group, g.lines, g.value, F(`IF($C$${gTot}=0,0,C${first + i}/$C$${gTot})`, gTotal ? g.value / gTotal : 0)]),
    total: G.length ? ["Tổng cộng", F(`SUM(B${first}:B${gLast})`, sum(G.map((g) => g.lines))), F(`SUM(C${first}:C${gLast})`, gTotal),
      F(`SUM(D${first}:D${gLast})`, gTotal ? 1 : 0)] : null,
  };

  return { fileName: `Thong_ke_tong_hop_mua_hang_${fileDate(range)}.xlsx`, sheets: [kpi, months, groups] };
}

/* Ghi nội dung đã dựng ra file .xlsx và tải về */
export async function downloadXlsx(spec) {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "BOO ERP – Module Mua hàng";
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true; // Excel tính lại mọi công thức khi mở

  for (const s of spec.sheets) {
    const ws = wb.addWorksheet(s.name);
    ws.columns = s.cols.map(([, w]) => ({ width: w }));
    const t = ws.getCell("A1"); t.value = s.title; t.font = { name: FONT, bold: true, size: 14, color: { argb: GREEN } };
    s.lines.forEach((x, i) => { const c = ws.getCell(2 + i, 1); c.value = x; c.font = { name: FONT, size: 10, color: { argb: "FF555555" } }; });
    const { h, first } = layout(s.lines);
    const head = ws.getRow(h);
    s.cols.forEach(([name], i) => {
      const c = head.getCell(i + 1);
      c.value = name;
      c.font = { name: FONT, bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GREEN } };
      c.alignment = { vertical: "middle", horizontal: i ? "center" : "left", wrapText: true };
    });
    head.height = 30;
    ws.views = [{ state: "frozen", ySplit: h }];

    const all = s.total ? [...s.rows, s.total] : s.rows;
    all.forEach((row, ri) => {
      const r = first + ri;
      const isTotal = s.total && ri === all.length - 1;
      row.forEach((v, ci) => {
        const c = ws.getCell(r, ci + 1);
        c.value = v && typeof v === "object" ? { formula: v.f, result: v.v } : v ?? null;
        c.font = { name: FONT, size: 10, bold: !!isTotal };
        c.border = isTotal ? { top: { style: "thin", color: { argb: "FF999999" } } } : { bottom: { style: "thin", color: { argb: "FFE5E5E5" } } };
        const fmt = s.rowFormats && ci === 1 ? s.rowFormats[ri] : s.cols[ci][2];
        if (fmt) c.numFmt = fmt;
        if (s.cols[ci][1] >= 40) c.alignment = { wrapText: true, vertical: "top" };
      });
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url; a.download = spec.fileName; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
