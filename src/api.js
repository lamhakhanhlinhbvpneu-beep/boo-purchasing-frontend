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

export const setToken = (t) => {
  token = t;
  try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
};
export const hasToken = () => !!token;
export const onSessionExpired = (fn) => { onExpired = fn; };

export async function api(method, path, body) {
  let res;
  try {
    res = await fetch(API_URL + "/api" + path, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại");
  }
  const fresh = res.headers.get("x-new-token");
  if (fresh) setToken(fresh);
  let data = null;
  try { data = await res.json(); } catch { /* không có nội dung */ }
  if (res.status === 401 && path !== "/auth/login") { setToken(null); onExpired(data?.error); }
  if (!res.ok) throw new Error(data?.error || "Hệ thống đang gặp sự cố, vui lòng thử lại sau");
  return data;
}

// Hook đọc dữ liệu: { data, loading, error, reload }
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: !!path, error: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api("GET", path)
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e) => alive && setState({ data: null, loading: false, error: e.message }));
    return () => { alive = false; };
  }, [path, n]);
  const reload = useCallback(() => setN((x) => x + 1), []);
  return { ...state, reload };
}

// Chuyển giá trị ngày của DatePicker sang "YYYY-MM-DD" gửi lên API
export const isoDate = (d) => (d ? d.format("YYYY-MM-DD") : null);
