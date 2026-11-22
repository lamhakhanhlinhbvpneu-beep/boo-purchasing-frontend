// Xuất báo cáo ra file Excel (.xlsx) ngay trên trình duyệt.
// Thư viện exceljs chỉ được tải khi người dùng bấm "Xuất Excel" để trang mở nhanh như cũ.
import dayjs from "dayjs";
import { supplier } from "./lookups";

const GREEN = "FF157552";
const FONT = "Arial";
const NUM = "#,##0";
const PCT = "0.0%";

async function newBook() {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "BOO ERP – Module Mua hàng";
  wb.created = new Date();
  return wb;
}

// Tiêu đề, dòng tiêu chí và hàng tiêu đề cột; trả về số dòng của hàng tiêu đề
function head(ws, title, lines, cols) {
  ws.columns = cols.map(([, w]) => ({ width: w }));
  ws.getCell("A1").value = title;
  ws.getCell("A1").font = { name: FONT, bold: true, size: 14, color: { argb: GREEN } };
  lines.forEach((t, i) => { const c = ws.getCell(2 + i, 1); c.value = t; c.font = { name: FONT, size: 10, color: { argb: "FF555555" } }; });
  const r = 3 + lines.length;
  const row = ws.getRow(r);
  cols.forEach(([h], i) => {
    const c = row.getCell(i + 1);
    c.value = h;
    c.font = { name: FONT, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GREEN } };
    c.alignment = { vertical: "middle", horizontal: i ? "center" : "left", wrapText: true };
  });
  row.height = 30;
  ws.views = [{ state: "frozen", ySplit: r }];
  return r;
}

function style(ws, from, to, ncol, fmts = {}) {
  for (let r = from; r <= to; r++) {
    for (let c = 1; c <= ncol; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: FONT, size: 10, ...(cell.font?.bold ? { bold: true } : {}) };
      cell.border = { bottom: { style: "thin", color: { argb: "FFE5E5E5" } } };
      if (fmts[c]) cell.numFmt = fmts[c];
    }
  }
}

const bold = (ws, r, ncol) => { for (let c = 1; c <= ncol; c++) ws.getCell(r, c).font = { name: FONT, size: 10, bold: true }; };
const col = (n) => String.fromCharCode(64 + n);
// Phần trăm từ máy chủ (vd. 99,8) -> tỉ lệ cho ô định dạng % (0,998)
const rate = (v) => (v == null ? null : Number((v / 100).toFixed(4)));

async function save(wb, name) {
  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const period = (range) => `${range[0].format("DD/MM/YYYY")} – ${range[1].format("DD/MM/YYYY")}`;
const fileDate = (range) => `${range[0].format("DD-MM-YYYY")}_${range[1].format("DD-MM-YYYY")}`;
const stamp = (user) => `Xuất lúc ${dayjs().format("HH:mm DD/MM/YYYY")} bởi ${user.fullName}`;

/* Báo cáo đơn mua hàng: số PO theo nhà cung cấp và trạng thái */
export async function exportPOReport(rows, { range, sup, st }, user) {
  const wb = await newBook();
  const ws = wb.addWorksheet("Đơn mua hàng");
  const cols = [["Mã NCC", 11], ["Nhà cung cấp", 42], ["Đã tạo", 9], ["Đã gửi NCC", 11], ["Nhận một phần", 11], ["Hoàn tất", 10], ["Đã hủy", 9],
    ["Tổng số PO", 11], ["Tổng giá trị (đồng)", 18], ["Tỷ trọng", 10], ["Các PO", 60]];
  const crit = [`Thời gian lập PO: ${period(range)}`, `Nhà cung cấp: ${sup ? supplier(sup).name : "Tất cả"} · Trạng thái PO: ${st || "Tất cả"}`,
    `${stamp(user)}. Tổng giá trị không tính PO đã hủy.`];
  const h = head(ws, "Báo cáo đơn mua hàng", crit, cols);
  const first = h + 1; const last = h + rows.length; const tot = last + 1;
  rows.forEach((r, i) => {
    const n = first + i;
    ws.getRow(n).values = [r.sup, supplier(r.sup).name, r.created, r.sent, r.partial, r.done, r.cancelled,
      { formula: `SUM(C${n}:G${n})` }, r.value, { formula: `IF($I$${tot}=0,0,I${n}/$I$${tot})` }, r.pos.join(", ")];
    ws.getCell(n, 11).alignment = { wrapText: true, vertical: "top" };
  });
  const sumRow = ["", "Tổng cộng"];
  for (let c = 3; c <= 9; c++) sumRow.push(rows.length ? { formula: `SUM(${col(c)}${first}:${col(c)}${last})` } : 0);
  sumRow.push(rows.length ? { formula: `SUM(J${first}:J${last})` } : 0);
  ws.getRow(tot).values = sumRow;
  style(ws, first, tot, cols.length, { 3: NUM, 4: NUM, 5: NUM, 6: NUM, 7: NUM, 8: NUM, 9: NUM, 10: PCT });
  bold(ws, tot, cols.length);
  await save(wb, `Bao_cao_don_mua_hang_${fileDate(range)}.xlsx`);
}

/* Thống kê tổng hợp: chỉ số, hoạt động theo tháng, cơ cấu theo nhóm hàng */
export async function exportSummary(data, { range }, user) {
  const wb = await newBook();
  const k = data.kpi;
  const crit = [`Khoảng thời gian: ${period(range)}`, `${stamp(user)}. Số liệu PO và nhóm hàng tính theo ngày gửi PO cho nhà cung cấp, không gồm PO đã hủy.`];

  const s1 = wb.addWorksheet("Chỉ số");
  const h1 = head(s1, "Thống kê tổng hợp mua hàng – chỉ số", crit, [["Chỉ số", 36], ["Giá trị", 18], ["Ghi chú", 56]]);
  const kpi = [
    ["Giá trị PO đã phát hành (đồng)", k.poValue, NUM, `${k.poSent} PO gửi nhà cung cấp`],
    ["Thời gian xử lý trung bình (ngày)", k.leadDays, "0.0", `Từ khi gửi PR đến khi gửi PO · ${k.leadCount} PR`],
    ["Tỷ lệ giao đúng hạn", rate(k.onTimeRate), PCT, `Lần giao đầu đúng hạn · ${k.doneCount} PO`],
    ["Tỷ lệ hàng đạt khi kiểm tra", rate(k.acceptRate), PCT, "Tính trên số lượng đã giao"],
    ["Tỷ lệ đề xuất bị trả lại", rate(k.returnRate), PCT, "Trên số lượt trình duyệt"],
  ];
  kpi.forEach(([t, v, f, n], i) => { s1.getRow(h1 + 1 + i).values = [t, v ?? "–", n]; s1.getCell(h1 + 1 + i, 2).numFmt = f; });
  style(s1, h1 + 1, h1 + kpi.length, 3);
  kpi.forEach(([, , f], i) => { s1.getCell(h1 + 1 + i, 2).numFmt = f; });

  const s2 = wb.addWorksheet("Theo tháng");
  const mc = [["Tháng", 10], ["PR đã gửi", 10], ["RFQ đã gửi", 10], ["Báo giá nhận", 11], ["Lượt trình đề xuất", 12], ["Được duyệt", 10],
    ["Bị trả lại", 10], ["PO đã gửi NCC", 11], ["Giá trị PO (đồng)", 18], ["Lượt nhận hàng", 11], ["Tỷ lệ hàng đạt", 11]];
  const h2 = head(s2, "Hoạt động mua hàng theo tháng", crit, mc);
  const M = data.months;
  M.forEach((r, i) => {
    s2.getRow(h2 + 1 + i).values = [r.month, r.prSent, r.rfqSent, r.quotes, r.submitted, r.approved, r.returned, r.poSent, r.poValue, r.grs,
      rate(r.acceptRate)];
  });
  const t2 = h2 + M.length + 1;
  const sumRow = ["Tổng cộng"];
  for (let c = 2; c <= 10; c++) sumRow.push(M.length ? { formula: `SUM(${col(c)}${h2 + 1}:${col(c)}${t2 - 1})` } : 0);
  sumRow.push(rate(k.acceptRate));
  s2.getRow(t2).values = sumRow;
  const f2 = {}; for (let c = 2; c <= 10; c++) f2[c] = NUM; f2[11] = PCT;
  style(s2, h2 + 1, t2, mc.length, f2);
  bold(s2, t2, mc.length);

  const s3 = wb.addWorksheet("Theo nhóm hàng");
  const h3 = head(s3, "Cơ cấu giá trị mua theo nhóm hàng", crit, [["Nhóm hàng", 32], ["Số dòng PO", 12], ["Giá trị (đồng)", 18], ["Tỷ trọng", 10]]);
  const G = data.groups;
  const t3 = h3 + G.length + 1;
  G.forEach((g, i) => { const n = h3 + 1 + i; s3.getRow(n).values = [g.group, g.lines, g.value, { formula: `IF($C$${t3}=0,0,C${n}/$C$${t3})` }]; });
  s3.getRow(t3).values = ["Tổng cộng", G.length ? { formula: `SUM(B${h3 + 1}:B${t3 - 1})` } : 0, G.length ? { formula: `SUM(C${h3 + 1}:C${t3 - 1})` } : 0,
    G.length ? { formula: `SUM(D${h3 + 1}:D${t3 - 1})` } : 0];
  style(s3, h3 + 1, t3, 4, { 2: NUM, 3: NUM, 4: PCT });
  bold(s3, t3, 4);

  await save(wb, `Thong_ke_tong_hop_mua_hang_${fileDate(range)}.xlsx`);
}
