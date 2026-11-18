import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Result, Button, Spin } from "antd";
import { useAuth } from "./auth";
import { ROLES } from "./data/constants";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Account from "./pages/Account";
import { PRList, PRForm, PRDetail, Consolidate } from "./pages/PR";
import { SupplierList, SupplierDetail } from "./pages/Supplier";
import { RFQList, RFQForm, RFQDetail, QuoteForm, QuoteList, Compare } from "./pages/RFQ";
import { ProposalList, ProposalPick, ProposalForm, ProposalDetail } from "./pages/Proposal";
import { POList, POForm, PODetail } from "./pages/PO";
import { GRList, GRForm, GRInspect, Returns } from "./pages/GR";
import Reports from "./pages/Reports";
import { PrintRFQ, PrintPO } from "./pages/Print";

const { BPYC, MUA, QL, KHO } = ROLES;

function Guard({ roles, children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}><Spin size="large" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Forbidden />;
  return children;
}

// Về trang chủ ngay trong ứng dụng, không tải lại trang
function HomeButton() {
  const nav = useNavigate();
  return <Button type="primary" onClick={() => nav("/", { replace: true })}>Về trang chủ</Button>;
}

export function Forbidden() {
  return (
    <Result status="403" title="Không có quyền truy cập"
      subTitle="Tài khoản của bạn chưa được cấp quyền dùng chức năng này. Vui lòng liên hệ quản trị hệ thống nếu cần."
      extra={<HomeButton />} />
  );
}

const r = (path, roles, el) => <Route key={path} path={path} element={<Guard roles={roles}>{el}</Guard>} />;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {r("/rfq/:code/print", [MUA], <PrintRFQ />)}
      {r("/po/:code/print", [MUA], <PrintPO />)}
      <Route element={<Guard><AppLayout /></Guard>}>
        <Route index element={<Dashboard />} />
        {r("/account", null, <Account />)}
        {r("/pr", [BPYC, MUA], <PRList />)}
        {r("/pr/new", [BPYC], <PRForm />)}
        {r("/pr/:code/edit", [BPYC], <PRForm />)}
        {r("/pr/:code", [BPYC, MUA], <PRDetail />)}
        {r("/consolidate", [MUA], <Consolidate />)}
        {r("/suppliers", [MUA], <SupplierList />)}
        {r("/suppliers/:code", [MUA], <SupplierDetail />)}
        {r("/rfq", [MUA], <RFQList />)}
        {r("/rfq/new", [MUA], <RFQForm />)}
        {r("/rfq/:code/edit", [MUA], <RFQForm />)}
        {r("/rfq/:code/compare", [MUA], <Compare />)}
        {r("/rfq/:code", [MUA], <RFQDetail />)}
        {r("/quotes", [MUA], <QuoteList />)}
        {r("/quotes/new", [MUA], <QuoteForm />)}
        {r("/proposals", [MUA, QL], <ProposalList />)}
        {r("/proposals/new", [MUA], <ProposalPick />)}
        {r("/proposals/new/form", [MUA], <ProposalForm />)}
        {r("/proposals/:code/edit", [MUA], <ProposalForm />)}
        {r("/proposals/:code", [MUA, QL], <ProposalDetail />)}
        {r("/po", [MUA, KHO], <POList />)}
        {r("/po/new", [MUA], <POForm />)}
        {r("/po/:code/edit", [MUA], <POForm />)}
        {r("/po/:code", [MUA, KHO], <PODetail />)}
        {r("/gr", [KHO], <GRList />)}
        {r("/gr/new", [KHO], <GRForm />)}
        {r("/gr/:code/inspect", [KHO], <GRInspect />)}
        {r("/gr/:code", [KHO], <GRInspect readOnly />)}
        {r("/returns", [KHO], <Returns />)}
        {r("/reports", [MUA, QL], <Reports />)}
        <Route path="*" element={<Result status="404" title="Không tìm thấy trang" extra={<HomeButton />} />} />
      </Route>
    </Routes>
  );
}
