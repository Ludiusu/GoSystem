import React, { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import HomePage from "./pages/HomePage";
import HistoryPage from "./pages/HistoryPage";
import FavoritesPage from "./pages/FavoritesPage";
import PublishPage from "./pages/PublishPage";
import SettingsPage from "./pages/SettingsPage";
import { refreshProfile } from "./lib/api";
import { clearAuthStorage, safeStorageGet, safeStorageSet, writeProfileToStorage } from "./lib/storage";

function App() {
  const [auth, setAuth] = useState(() => ({
    token: safeStorageGet("token"),
    username: safeStorageGet("username"),
    nickname: safeStorageGet("nickname"),
    avatarDataURL: safeStorageGet("avatar_data_url"),
  }));

  useEffect(() => {
    if (!auth.token) return;
    refreshProfile(auth.token)
      .then((profile) => {
        writeProfileToStorage(profile);
        setAuth((prev) => ({ ...prev, ...profile }));
      })
      .catch(() => {
        clearAuthStorage();
        setAuth({ token: "", username: "", nickname: "", avatarDataURL: "" });
      });
  }, [auth.token]);

  const onLogin = (token, username) => {
    safeStorageSet("token", token);
    safeStorageSet("username", username);
    safeStorageSet("nickname", username);
    setAuth({ token, username, nickname: username, avatarDataURL: "" });
  };

  const onLogout = () => {
    clearAuthStorage();
    setAuth({ token: "", username: "", nickname: "", avatarDataURL: "" });
  };

  const reloadProfile = async () => {
    if (!auth.token) return;
    const profile = await refreshProfile(auth.token);
    writeProfileToStorage(profile);
    setAuth((prev) => ({ ...prev, ...profile }));
  };

  return (
    <Routes>
      <Route path="/" element={<Navigate to={auth.token ? "/home" : "/login"} replace />} />
      <Route path="/login" element={auth.token ? <Navigate to="/home" replace /> : <LoginPage onLogin={onLogin} />} />
      <Route path="/register" element={auth.token ? <Navigate to="/home" replace /> : <RegisterPage />} />

      <Route element={<ProtectedRoute token={auth.token} />}>
        <Route element={<DashboardLayout user={auth} onLogout={onLogout} />}>
          <Route path="/home" element={<HomePage token={auth.token} />} />
          <Route path="/history" element={<HistoryPage token={auth.token} />} />
          <Route path="/favorites" element={<FavoritesPage token={auth.token} />} />
          <Route path="/publish" element={<PublishPage token={auth.token} />} />
          <Route path="/settings" element={<SettingsPage token={auth.token} user={auth} onProfileUpdated={reloadProfile} />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
