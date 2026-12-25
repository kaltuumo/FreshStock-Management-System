import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "./ProtectedRoute";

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
import Sales from "../pages/Sales/Sales";
import Returns from "../pages/Returns/Returns";
import Notifications from "../pages/Notifications/Notifications";
import StockAdjustments from "../pages/StockAdjustments/StockAdjustments";
import Categories from "../pages/Categories/Categories";


const PROTECTED_ROUTES = [
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/stock-in", element: <StockIn /> },
  { path: "/stock-out", element: <StockOut /> },
  { path: "/inventory", element: <Inventory /> },
  { path: "/suppliers", element: <Suppliers /> },
  { path: "/customers", element: <Customers /> },
  { path: "/expenses", element: <Expenses /> },
  { path: "/profit-loss", element: <ProfitLoss /> },
  { path: "/reports", element: <Reports /> },
  { path: "/settings", element: <Users /> },
  { path: "/sales", element: <Sales /> },
  { path: "/returns", element: <Returns /> },
  { path: "/notifications", element: <Notifications /> },
  { path: "/stock-adjustments", element: <StockAdjustments /> },
    { path: "/categories", element: <Categories /> },

  




];

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />

      {PROTECTED_ROUTES.map(({ path, element }) => (
        <Route
          key={path}
          path={path}
          element={<ProtectedRoute>{element}</ProtectedRoute>}
        />
      ))}

      <Route path="/stockin" element={<Navigate to="/stock-in" replace />} />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default AppRoutes;