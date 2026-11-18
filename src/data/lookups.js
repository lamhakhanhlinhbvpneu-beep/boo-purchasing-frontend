// Danh mục dùng chung (mặt hàng, NCC, bộ phận, kho) tải một lần sau khi đăng nhập.
import { api } from "../api";

let L = { items: [], suppliers: [], departments: [], warehouses: [] };

export async function loadLookups() { L = await api("GET", "/lookups"); return L; }
export const items = () => L.items;
export const suppliers = () => L.suppliers;
export const departments = () => L.departments;
export const warehouses = () => L.warehouses;
export const item = (code) => L.items.find((i) => i.code === code) || { code, name: code, unit: "" };
export const itemLabel = (code) => `${code} · ${item(code).name}`;
export const supplier = (code) => L.suppliers.find((s) => s.code === code) || { code, name: code };
export const itemOptions = () => L.items.map((i) => ({ value: i.code, label: itemLabel(i.code) }));
export const supplierOptions = (onlyActive = true) =>
  L.suppliers.filter((s) => !onlyActive || s.status === "Đang hoạt động").map((s) => ({ value: s.code, label: s.name }));
