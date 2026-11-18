// Gọi API backend.
// - Khi chạy trên máy (npm run dev): gọi thẳng http://localhost:4000
// - Khi triển khai: gọi "/api/..." trên chính tên miền của frontend; Vercel chuyển tiếp ngầm
//   sang backend theo vercel.json, nên người dùng không thấy địa chỉ backend.
// - Có thể ghi đè bằng biến môi trường VITE_API_URL.
import { useCallback, useEffect, useState } from "react";

const fallback = import.meta.env.DEV ? "http://localhost:4000" : "";
export const API_URL = (import.meta.env.VITE_API_URL ?? fallback).replace(/\/$/, "");
const KEY = "boo-token";
let token = null;
try { token = sessionStorage.getItem(KEY); } catch { /* trình duyệt chặn lưu trữ */ }
let onExpired = () => {};

// Hạn dùng (giây) ghi trong mã phiên, để không bao giờ thay mã mới bằng một mã cũ hơn
const expOf = (t) => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp || 0; } catch { return 0; } };

export const setToken = (t) => {
  if (!t) cache.clear();
  token = t;
  try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
};
export const hasToken = () => !!token;
export const onSessionExpired = (fn) => { onExpired = fn; };

export async function api(method, path, body) {
  // Ghi nhớ mã phiên dùng cho yêu cầu này: nếu trong lúc chờ người dùng đã đăng nhập lại hoặc đăng xuất,
  // phản hồi của yêu cầu cũ không được ghi đè hay xóa phiên mới.
  const sentWith = token;
  let res;
  try {
    res = await fetch(API_URL + "/api" + path, {
      method,
      cache: "no-store",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại");
  }
  const current = token === sentWith;
  const fresh = res.headers.get("x-new-token");
  if (fresh && current && token && expOf(fresh) >= expOf(token)) setToken(fresh);
  let data = null;
  try { data = await res.json(); } catch { /* không có nội dung */ }
  if (res.status === 401 && path !== "/auth/login" && current) { setToken(null); onExpired(data?.error); }
  if (!res.ok) throw new Error(data?.error || "Hệ thống đang gặp sự cố, vui lòng thử lại sau");
  return data;
}

// Bộ nhớ tạm cho các trang danh sách: quay lại trang đã xem thì hiện ngay dữ liệu lần trước,
// đồng thời tải bản mới ở nền rồi thay vào. Trang chi tiết và biểu mẫu luôn tải mới.
const CACHEABLE = /^\/(dashboard|prs|rfqs|quotations|proposals|pos|grs|rejected-items|suppliers)$/;
const cache = new Map();
export const clearCache = () => cache.clear();

// Hook đọc dữ liệu: { data, loading, error, reload }
export function useApi(path) {
  const cached = path && CACHEABLE.test(path) ? cache.get(path) : undefined;
  const [state, setState] = useState({ data: cached ?? null, loading: !!path && cached === undefined, error: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    let alive = true;
    const hit = CACHEABLE.test(path) ? cache.get(path) : undefined;
    setState((s) => (hit !== undefined ? { data: hit, loading: false, error: null } : { ...s, loading: true, error: null }));
    api("GET", path)
      .then((data) => { if (CACHEABLE.test(path)) cache.set(path, data); if (alive) setState({ data, loading: false, error: null }); })
      .catch((e) => alive && setState({ data: null, loading: false, error: e.message }));
    return () => { alive = false; };
  }, [path, n]);
  const reload = useCallback(() => setN((x) => x + 1), []);
  return { ...state, reload };
}

// Chuyển giá trị ngày của DatePicker sang "YYYY-MM-DD" gửi lên API
export const isoDate = (d) => (d ? d.format("YYYY-MM-DD") : null);
