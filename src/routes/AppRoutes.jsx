import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/auth/login";
import Dashboard from "../pages/dashboard/Dashboard";
import StockIn from "../pages/StockIn/StockIn";
import StockOut from "../pages/StockOut/StockOut";
import Inventory from "../pages/Inventory/Inventory";
import Suppliers from "../pages/Supplier/Suppliers";
import Customers from "../pages/Customers/Customers";
import Expenses from "../pages/Expenses/Expenses";
import ProfitLoss from "../pages/ProfitLoss/ProfitLoss";
import Reports from "../pages/Reports/Reports";
import Users from "../pages/Users/Users";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/stock-in" element={<StockIn />} />
     <Route path="/stock-out" element={<StockOut />} />
     <Route path="/inventory" element={<Inventory />} />
     <Route path="/suppliers" element={<Suppliers />} />
     <Route path="/customers" element={<Customers />} />
     <Route path="/expenses" element={<Expenses />} />
     <Route path="/profit-loss" element={<ProfitLoss />} />
     <Route path="/reports" element={<Reports />} />
     <Route path="/settings" element={<Users />} />

      <Route path="/stockin" element={<Navigate to="/stock-in" replace />} />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default AppRoutes;