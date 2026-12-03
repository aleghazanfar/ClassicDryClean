import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";

import AppLayout from "./layouts/AppLayout";

import Dashboard from "./pages/Dashboard";
import LandingPage from "./pages/LandingPage";
import CreateOrder from "./pages/Orders/CreateOrder";
import LookupSetting from "./pages/Lookups/LookupSetting";
import ListOrders from "./pages/Orders/ListOrders";
import PrintInvoice from "./pages/Orders/PrintInvoice";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          element={
            <AppLayout>
              <Outlet />
            </AppLayout>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/createOrder" element={<CreateOrder />} />
          <Route path="/listOrder" element={<ListOrders />} />
          <Route path="/printInvoice" element={<PrintInvoice />} />

          <Route path="/lookup" element={<LookupSetting />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
