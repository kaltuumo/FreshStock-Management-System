import { Navigate, useLocation } from "react-router-dom";

const AUTH_KEYS = ["token", "authToken", "accessToken", "user"];

export function clearAuthSession() {
  AUTH_KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  localStorage.clear();
  sessionStorage.clear();
}

export function hasAuthSession() {
  return AUTH_KEYS.some((key) => {
    const val = localStorage.getItem(key) || sessionStorage.getItem(key);
    return val && val !== "undefined" && val !== "null" && val.trim() !== "";
  });
}

export function ProtectedRoute({ children }) {
  const location = useLocation();

  if (!hasAuthSession()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  if (hasAuthSession()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}