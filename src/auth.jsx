import { createContext, useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { USERS } from "./data/mock";

const AuthCtx = createContext(null);
const KEY = "boo-user";

function readStored() {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
function writeStored(v) {
  try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
}

export function AuthProvider({ children }) {
  const [params] = useSearchParams();
  // ?as=<tên đăng nhập> chỉ dùng khi chụp ảnh giao diện cho báo cáo.
  const asUser = params.get("as");
  const [username, setUsername] = useState(() => asUser || readStored());
  useEffect(() => { if (asUser && asUser !== username) setUsername(asUser); }, [asUser]); // eslint-disable-line
  useEffect(() => writeStored(username), [username]);

  const user = USERS.find((u) => u.username === username) || null;
  const login = (name, password) => {
    const u = USERS.find((x) => x.username === name.trim());
    if (!u || password !== "123456") return false;
    setUsername(u.username);
    return true;
  };
  const logout = () => setUsername(null);
  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
