import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken, setToken } from "./api";
import { useApi } from "./useApi";
import Status from "../components/Status";

// Himoyalangan sahifalar: token server tomonidan tekshiriladi
export function RequireAuth() {
  const location = useLocation();
  const [token, setLocal] = useState(getToken);

  useEffect(() => {
    const logout = () => {
      setToken(null);
      setLocal(null);
    };
    window.addEventListener("blogify:logout", logout);
    return () => window.removeEventListener("blogify:logout", logout);
  }, []);

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Session />;
}

function Session() {
  const { data, loading, error, reload } = useApi("auth?action=me");
  if (loading || error) return <Status loading={loading} error={error} retry={reload} />;
  return <Outlet context={data.user} />;
}

// Kirgan foydalanuvchiga login/signup ko'rsatilmaydi
export function GuestOnly() {
  const [loggedIn] = useState(() => !!getToken());
  return loggedIn ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
