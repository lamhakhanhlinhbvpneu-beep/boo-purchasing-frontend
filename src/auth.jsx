import { createContext, useContext, useEffect, useState } from "react";
import { App as AntApp } from "antd";
import { api, setToken, hasToken, onSessionExpired } from "./api";
import { loadLookups } from "./data/lookups";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const { message } = AntApp.useApp();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!hasToken());

  useEffect(() => {
    onSessionExpired((msg) => { setUser(null); message.warning(msg || "Phiên làm việc đã hết hạn, vui lòng đăng nhập lại"); });
    if (!hasToken()) return;
    // Mở lại trang khi còn phiên: lấy thông tin người dùng và danh mục
    api("GET", "/auth/me")
      .then(async (r) => { await loadLookups(); setUser(r.user); })
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []); // eslint-disable-line

  const login = async (username, password) => {
    const r = await api("POST", "/auth/login", { username, password });
    setToken(r.token);
    await loadLookups();
    setUser(r.user);
  };
  const logout = () => { setToken(null); setUser(null); };
  return <AuthCtx.Provider value={{ user, ready, login, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
