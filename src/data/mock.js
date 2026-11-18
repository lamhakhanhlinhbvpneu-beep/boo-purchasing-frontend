// Dữ liệu mẫu cho bản giao diện. Khi nối Backend, thay các hàm trong src/data/api.js
// bằng lời gọi REST; cấu trúc đối tượng giữ nguyên theo schema Prisma.

export const ROLES = {
  BPYC: "Bộ phận yêu cầu",
  MUA: "Nhân viên Mua hàng",
  QL: "Quản lý",
  KHO: "Nhân viên Kho vận",
};

export const USERS = [
  { username: "tranthib", fullName: "Trần Thị B", email: "b.tran@boofashion.vn", department: "Thiết kế", role: ROLES.BPYC },
  { username: "nguyenvana", fullName: "Nguyễn Văn A", email: "a.nguyen@boofashion.vn", department: "Mua hàng & Cung ứng", role: ROLES.MUA },
  { username: "hoangvanq", fullName: "Hoàng Văn Q", email: "q.hoang@boofashion.vn", department: "Ban Giám đốc", role: ROLES.QL },
  { username: "lethih", fullName: "Lê Thị H", email: "h.le@boofashion.vn", department: "Kho vận", role: ROLES.KHO },
];

export const DEPARTMENTS = ["Thiết kế", "Sản xuất", "Kinh doanh"];
export const WAREHOUSES = ["Kho Tân Bình", "Kho Bình Dương"];
export const WAREHOUSE_ADDR = {
  "Kho Tân Bình": "Kho Tân Bình – 123 Đường Số 7, KCN Tân Bình, TP. Hồ Chí Minh",
  "Kho Bình Dương": "Kho Bình Dương – Lô B2, KCN VSIP, Thuận An, Bình Dương",
};

export const ITEMS = [
  { code: "VAI-001", name: "Vải cotton 100% trắng", spec: "khổ 1m6", unit: "Mét" },
  { code: "VAI-007", name: "Vải kaki be", spec: "khổ 1m5", unit: "Mét" },
  { code: "PHU-014", name: "Cúc nhựa 12mm", spec: "", unit: "Cái" },
  { code: "PHU-020", name: "Khóa kéo kim loại 18cm", spec: "", unit: "Cái" },
  { code: "CHI-003", name: "Chỉ may polyester đen", spec: "", unit: "Cuộn" },
];
export const item = (code) => ITEMS.find((i) => i.code === code);
export const itemLabel = (code) => `${code} · ${item(code)?.name ?? ""}`;

export const SUPPLIERS = [
  { code: "NCC-0001", name: "Công ty TNHH Vải Thành Công", taxCode: "0301234567", contact: "Lê Văn C", phone: "0901 234 567", email: "sales@vaithanhcong.vn", address: "45 Đường Lũy Bán Bích, Quận Tân Phú, TP. Hồ Chí Minh", status: "Đang hoạt động" },
  { code: "NCC-0002", name: "Công ty CP May Việt", taxCode: "0312345678", contact: "Phạm Thị D", phone: "0908 345 678", email: "kinhdoanh@mayviet.vn", address: "12 Đường Cộng Hòa, Quận Tân Bình, TP. Hồ Chí Minh", status: "Đang hoạt động" },
  { code: "NCC-0003", name: "Xưởng Phụ liệu Hoàng Gia", taxCode: "0315678901", contact: "Võ Văn E", phone: "0912 654 321", email: "hoanggia.pl@gmail.com", address: "88 Đường Tân Kỳ Tân Quý, Quận Bình Tân, TP. Hồ Chí Minh", status: "Đang hoạt động" },
  { code: "NCC-0004", name: "Xưởng Phụ liệu An Phát", taxCode: "0316789012", contact: "Đỗ Thị G", phone: "0937 112 233", email: "anphat.phulieu@gmail.com", address: "21 Đường Lê Văn Khương, Quận 12, TP. Hồ Chí Minh", status: "Đang hoạt động" },
  { code: "NCC-0005", name: "Công ty TNHH Bao bì Minh Tâm", taxCode: "0309876543", contact: "Ngô Văn M", phone: "0283 777 888", email: "info@baobiminhtam.vn", address: "5 Đường Kinh Dương Vương, Quận 6, TP. Hồ Chí Minh", status: "Ngừng hoạt động" },
];
export const supplier = (code) => SUPPLIERS.find((s) => s.code === code);

export const PRS = [
  { code: "PR-2026-0103", department: "Thiết kế", creator: "Trần Thị B", createdAt: "16/11/2026", neededDate: "", reason: "Mẫu thử phụ kiện", status: "Nháp",
    lines: [{ item: "PHU-020", qty: 300, note: "" }] },
  { code: "PR-2026-0102", department: "Thiết kế", creator: "Trần Thị B", createdAt: "15/11/2026", neededDate: "30/11/2026", reason: "Chuẩn bị mẫu cho bộ sưu tập Xuân 2027", status: "Đã gửi",
    lines: [{ item: "VAI-001", qty: 200, note: "Khổ 1m6" }, { item: "PHU-014", qty: 1000, note: "" }, { item: "CHI-003", qty: 20, note: "" }, { item: "PHU-020", qty: 200, note: "Màu bạc" }] },
  { code: "PR-2026-0101", department: "Sản xuất", creator: "Đặng Văn P", createdAt: "14/11/2026", neededDate: "28/11/2026", reason: "Bổ sung nguyên liệu chuyền 2", status: "Đã tổng hợp",
    lines: [{ item: "VAI-007", qty: 600, note: "" }] },
  { code: "PR-2026-0099", department: "Sản xuất", creator: "Đặng Văn P", createdAt: "13/11/2026", neededDate: "02/12/2026", reason: "Đơn hàng xuất khẩu tháng 12", status: "Đã gửi",
    lines: [{ item: "VAI-001", qty: 300, note: "" }, { item: "CHI-003", qty: 40, note: "" }, { item: "PHU-014", qty: 500, note: "" }] },
  { code: "PR-2026-0098", department: "Kinh doanh", creator: "Bùi Thị L", createdAt: "12/11/2026", neededDate: "25/11/2026", reason: "Quà tặng khách hàng", status: "Đang xử lý mua hàng",
    lines: [{ item: "PHU-020", qty: 2000, note: "" }, { item: "VAI-007", qty: 100, note: "" }] },
  { code: "PR-2026-0097", department: "Kinh doanh", creator: "Bùi Thị L", createdAt: "11/11/2026", neededDate: "05/12/2026", reason: "Hàng trưng bày cửa hàng", status: "Đã gửi",
    lines: [{ item: "CHI-003", qty: 40, note: "" }] },
  { code: "PR-2026-0095", department: "Thiết kế", creator: "Trần Thị B", createdAt: "10/11/2026", neededDate: "20/11/2026", reason: "Mẫu áo sơ mi Thu Đông", status: "Đã hoàn tất",
    lines: [{ item: "VAI-001", qty: 150, note: "" }, { item: "PHU-014", qty: 600, note: "" }, { item: "CHI-003", qty: 30, note: "" }] },
];
export const pr = (code) => PRS.find((p) => p.code === code);

export const PR_HISTORY = {
  "PR-2026-0102": [
    { at: "15/11/2026 14:10", by: "Trần Thị B", from: "Nháp", to: "Đã gửi", note: "" },
    { at: "15/11/2026 09:30", by: "Trần Thị B", from: null, to: "Nháp", note: "Tạo mới" },
  ],
};

export const RFQS = [
  { code: "RFQ-2026-0042", createdAt: "16/11/2026", deadline: "22/11/2026", creator: "Nguyễn Văn A", sourcePRs: ["PR-2026-0101"], note: "", status: "Nháp",
    lines: [{ pr: "PR-2026-0101", item: "VAI-007", qty: 600, needed: "28/11/2026" }], suppliers: ["NCC-0001", "NCC-0002"] },
  { code: "RFQ-2026-0041", createdAt: "16/11/2026", deadline: "22/11/2026", creator: "Nguyễn Văn A", sourcePRs: ["PR-2026-0097"], note: "", status: "Nháp",
    lines: [{ pr: "PR-2026-0097", item: "CHI-003", qty: 40, needed: "05/12/2026" }], suppliers: ["NCC-0002", "NCC-0003"] },
  { code: "RFQ-2026-0040", createdAt: "15/11/2026", deadline: "20/11/2026", creator: "Nguyễn Văn A", sourcePRs: ["PR-2026-0102", "PR-2026-0099"], note: "Giao hàng tại kho Tân Bình", status: "Đã gửi",
    lines: [{ pr: "PR-2026-0102", item: "VAI-001", qty: 200, needed: "30/11/2026" }, { pr: "PR-2026-0099", item: "VAI-001", qty: 300, needed: "02/12/2026" }, { pr: "PR-2026-0102", item: "PHU-014", qty: 1000, needed: "30/11/2026" }],
    suppliers: ["NCC-0001", "NCC-0002", "NCC-0004"] },
  { code: "RFQ-2026-0035", createdAt: "05/11/2026", deadline: "10/11/2026", creator: "Nguyễn Văn A", sourcePRs: ["PR-2026-0098"], note: "", status: "Đã gửi",
    lines: [{ pr: "PR-2026-0098", item: "PHU-020", qty: 2000, needed: "25/11/2026" }, { pr: "PR-2026-0098", item: "VAI-007", qty: 100, needed: "25/11/2026" }], suppliers: ["NCC-0001", "NCC-0003", "NCC-0004"] },
  { code: "RFQ-2026-0030", createdAt: "01/11/2026", deadline: "05/11/2026", creator: "Nguyễn Văn A", sourcePRs: ["PR-2026-0095"], note: "", status: "Đã hủy",
    lines: [{ pr: "PR-2026-0095", item: "VAI-001", qty: 150, needed: "20/11/2026" }], suppliers: ["NCC-0001", "NCC-0002"] },
];
export const rfq = (code) => RFQS.find((r) => r.code === code);

export const QUOTES = [
  { code: "BG-2026-0051", rfq: "RFQ-2026-0040", supplier: "NCC-0001", receivedAt: "17/11/2026", supplierRef: "TC-BG-1711", leadDays: 10, payment: "Chuyển khoản 30 ngày",
    prices: { "VAI-001": 45000, "PHU-014": 51 }, selected: true },
  { code: "BG-2026-0052", rfq: "RFQ-2026-0040", supplier: "NCC-0002", receivedAt: "17/11/2026", supplierRef: "MV-0417", leadDays: 7, payment: "Chuyển khoản 15 ngày",
    prices: { "VAI-001": 46000, "PHU-014": 53 }, selected: false },
  { code: "BG-2026-0053", rfq: "RFQ-2026-0040", supplier: "NCC-0004", receivedAt: "18/11/2026", supplierRef: "BG-AP/1125", leadDays: 7, payment: "Chuyển khoản 30 ngày",
    prices: { "VAI-001": 48000 }, selected: false },
  { code: "BG-2026-0047", rfq: "RFQ-2026-0035", supplier: "NCC-0003", receivedAt: "07/11/2026", supplierRef: "HG-0711", leadDays: 5, payment: "Chuyển khoản 15 ngày",
    prices: { "PHU-020": 4200, "VAI-007": 41200 }, selected: true },
];

export const PROPOSALS = [
  { code: "DX-2026-0012", supplier: "NCC-0001", quote: "BG-2026-0051", sourcePRs: ["PR-2026-0102", "PR-2026-0099"], createdAt: "17/11/2026", creator: "Nguyễn Văn A",
    submitCount: 2, rejectCount: 1, status: "Cần điều chỉnh", reason: "Giá thấp nhất cả hai dòng, đối tác ổn định", note: "Đã giảm số lượng theo yêu cầu",
    rejectReason: "Số lượng vải vượt nhu cầu tháng 12, giảm còn 400 mét", rejectBy: "Hoàng Văn Q", rejectAt: "18/11/2026 09:15",
    lines: [{ pr: "PR-2026-0102", item: "VAI-001", maxQty: 200, qty: 200, price: 45000 }, { pr: "PR-2026-0099", item: "VAI-001", maxQty: 300, qty: 200, price: 45000 }] },
  { code: "DX-2026-0011", supplier: "NCC-0002", quote: "BG-2026-0048", sourcePRs: ["PR-2026-0098"], createdAt: "14/11/2026", creator: "Nguyễn Văn A",
    submitCount: 1, rejectCount: 0, status: "Chờ phê duyệt", reason: "Duy nhất đáp ứng thời gian giao 5 ngày", deliveryTerms: "Giao 5 ngày · Chuyển khoản 15 ngày",
    lines: [{ pr: "PR-2026-0098", item: "VAI-007", maxQty: 100, qty: 100, price: 412000 }] },
  { code: "DX-2026-0010", supplier: "NCC-0003", quote: "BG-2026-0047", sourcePRs: ["PR-2026-0098"], createdAt: "10/11/2026", creator: "Nguyễn Văn A",
    submitCount: 1, rejectCount: 0, status: "Đã tạo PO", reason: "Giá tốt, giao nhanh",
    lines: [{ pr: "PR-2026-0098", item: "PHU-020", maxQty: 2000, qty: 2000, price: 4200 }] },
  { code: "DX-2026-0009", supplier: "NCC-0002", quote: "BG-2026-0044", sourcePRs: ["PR-2026-0092"], createdAt: "08/11/2026", creator: "Nguyễn Văn A",
    submitCount: 1, rejectCount: 0, status: "Được phê duyệt", reason: "Giá thấp nhất", payment: "Chuyển khoản 15 ngày",
    lines: [{ pr: "PR-2026-0092", item: "CHI-003", maxQty: 400, qty: 400, price: 30000 }] },
  { code: "DX-2026-0008", supplier: "NCC-0001", quote: "BG-2026-0040", sourcePRs: ["PR-2026-0088"], createdAt: "05/11/2026", creator: "Nguyễn Văn A",
    submitCount: 0, rejectCount: 0, status: "Đã hủy", reason: "",
    lines: [{ pr: "PR-2026-0088", item: "VAI-001", maxQty: 122, qty: 122, price: 45000 }] },
];
export const proposal = (code) => PROPOSALS.find((p) => p.code === code);
export const proposalTotal = (p) => p.lines.reduce((s, l) => s + l.qty * l.price, 0);

export const POS = [
  { code: "PO-2026-0031", proposal: "DX-2026-0010", supplier: "NCC-0003", sourcePRs: ["PR-2026-0098"], createdAt: "16/11/2026", expectedDate: "26/11/2026",
    location: "Kho Tân Bình", payment: "Chuyển khoản 30 ngày", additionalTerms: "Giao kèm phiếu giao hàng ghi rõ số đơn đặt hàng", note: "", status: "Đã tạo",
    lines: [{ item: "PHU-020", qty: 2000, price: 4200, received: 0 }] },
  { code: "PO-2026-0030", proposal: "DX-2026-0009", supplier: "NCC-0002", sourcePRs: ["PR-2026-0092"], createdAt: "12/11/2026", expectedDate: "20/11/2026",
    location: "Kho Tân Bình", payment: "Chuyển khoản 15 ngày", additionalTerms: "", note: "", status: "Nhận một phần", sentAt: "12/11/2026 15:20",
    lines: [{ item: "CHI-003", qty: 400, price: 30000, received: 180 }] },
  { code: "PO-2026-0028", proposal: "DX-2026-0007", supplier: "NCC-0003", sourcePRs: ["PR-2026-0090"], createdAt: "08/11/2026", expectedDate: "15/11/2026",
    location: "Kho Bình Dương", payment: "Chuyển khoản 15 ngày", additionalTerms: "", note: "", status: "Đã gửi NCC", sentAt: "08/11/2026 10:05",
    lines: [{ item: "PHU-014", qty: 3000, price: 2100, received: 0 }] },
  { code: "PO-2026-0025", proposal: "DX-2026-0005", supplier: "NCC-0002", sourcePRs: ["PR-2026-0085"], createdAt: "01/11/2026", expectedDate: "10/11/2026",
    location: "Kho Bình Dương", payment: "Chuyển khoản 30 ngày", additionalTerms: "", note: "", status: "Hoàn tất", sentAt: "01/11/2026 16:40",
    lines: [{ item: "VAI-007", qty: 350, price: 41000, received: 350 }, { item: "CHI-003", qty: 25, price: 56000, received: 25 }] },
];
export const po = (code) => POS.find((p) => p.code === code);
export const poTotal = (p) => p.lines.reduce((s, l) => s + l.qty * l.price, 0);

export const GRS = [
  { code: "GR-2026-0019", po: "PO-2026-0030", receivedAt: "18/11/2026", warehouse: "Kho Tân Bình", deliveryRef: "PGH-MV-0911", note: "", status: "Chờ kiểm tra",
    lines: [{ item: "CHI-003", ordered: 400, receivedBefore: 180, delivered: 60, passed: null, failed: null, reason: "" }] },
  { code: "GR-2026-0018", po: "PO-2026-0030", receivedAt: "15/11/2026", warehouse: "Kho Tân Bình", deliveryRef: "PGH-MV-0899", note: "", status: "Đã kiểm tra",
    lines: [{ item: "CHI-003", ordered: 400, receivedBefore: 0, delivered: 180, passed: 180, failed: 0, reason: "" }] },
  { code: "GR-2026-0016", po: "PO-2026-0025", receivedAt: "09/11/2026", warehouse: "Kho Bình Dương", deliveryRef: "PGH-MV-0870", note: "", status: "Đã kiểm tra",
    lines: [{ item: "VAI-007", ordered: 350, receivedBefore: 0, delivered: 350, passed: 330, failed: 20, reason: "Lỗi dệt" }, { item: "CHI-003", ordered: 25, receivedBefore: 0, delivered: 25, passed: 25, failed: 0, reason: "" }] },
];
export const gr = (code) => GRS.find((g) => g.code === code);

export const RECENT = [
  { code: "DX-2026-0012", type: "Đề xuất", target: "Công ty TNHH Vải Thành Công", at: "18/11/2026 09:15", status: "Cần điều chỉnh", to: "/proposals/DX-2026-0012/edit" },
  { code: "PO-2026-0031", type: "PO", target: "Xưởng Phụ liệu Hoàng Gia", at: "16/11/2026 09:05", status: "Đã tạo", to: "/po/PO-2026-0031" },
  { code: "RFQ-2026-0040", type: "RFQ", target: "3 nhà cung cấp", at: "15/11/2026 16:40", status: "Đã gửi", to: "/rfq/RFQ-2026-0040" },
  { code: "PR-2026-0102", type: "PR", target: "Phòng Thiết kế", at: "15/11/2026 14:10", status: "Đã gửi", to: "/pr/PR-2026-0102" },
];
