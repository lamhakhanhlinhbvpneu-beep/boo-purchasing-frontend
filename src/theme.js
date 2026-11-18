// Token giao diện. Màu thương hiệu lấy từ logo BOO: đen + xanh bạc hà (#CAE8DD).
// primary là xanh lục đậm cùng sắc độ với màu bạc hà, tương phản 5,7:1 với chữ trắng (WCAG AA).
export const COLORS = {
  primary: "#157552",
  mint: "#CAE8DD",
  mintSoft: "#EAF6F1",
  info: "#1677FF",
  success: "#52C41A",
  warning: "#FAAD14",
  error: "#FF4D4F",
  text: "#1F1F1F",
  border: "#D9D9D9",
  bg: "#F5F5F5",
  menu: "#141414",
};

export const theme = {
  token: {
    colorPrimary: COLORS.primary,
    colorInfo: COLORS.info, // giữ xanh dương cho nhóm trạng thái "đang xử lý"
    colorLink: COLORS.primary,
    colorSuccess: COLORS.success,
    colorWarning: COLORS.warning,
    colorError: COLORS.error,
    colorTextBase: COLORS.text,
    colorBorder: COLORS.border,
    colorBgLayout: COLORS.bg,
    fontFamily: "Roboto, -apple-system, 'Segoe UI', Arial, sans-serif",
    fontSize: 14,
    borderRadius: 6,
  },
  components: {
    Layout: { siderBg: COLORS.menu, headerBg: "#FFFFFF", headerHeight: 56, headerPadding: "0 24px" },
    Menu: {
      darkItemBg: COLORS.menu, darkSubMenuItemBg: COLORS.menu, itemHeight: 38,
      darkItemColor: "rgba(255,255,255,0.72)", darkItemHoverColor: "#FFFFFF", darkItemHoverBg: "rgba(202,232,221,0.12)",
      darkItemSelectedBg: COLORS.mint, darkItemSelectedColor: "#141414", darkGroupTitleColor: "rgba(255,255,255,0.45)",
      itemSelectedBg: COLORS.mintSoft, itemSelectedColor: COLORS.primary, itemHoverBg: "#F5F5F5",
    },
    Table: { headerBg: "#FAFAFA", cellPaddingBlock: 10 },
    Card: { headerFontSize: 16 },
  },
};

// Nhãn trạng thái (NFR-USA-01): mỗi màu ứng với một nhóm ý nghĩa, chữ là giá trị ở Bảng 3.38.
const STATUS_GROUPS = {
  default: ["Nháp", "Đã tạo", "Chưa chọn"],
  processing: ["Đã gửi", "Đã tổng hợp", "Đang xử lý mua hàng", "Đã gửi NCC", "Nhận một phần"],
  gold: ["Chờ phê duyệt", "Chờ kiểm tra"],
  orange: ["Cần điều chỉnh"],
  success: ["Được phê duyệt", "Đã tạo PO", "Hoàn tất", "Đã hoàn tất", "Đã kiểm tra", "Đang hoạt động", "Được chọn", "Đã nhận"],
  error: ["Đã hủy", "Ngừng hoạt động"],
};
export const statusColor = (s) => {
  for (const [color, list] of Object.entries(STATUS_GROUPS)) if (list.includes(s)) return color;
  return "default";
};
