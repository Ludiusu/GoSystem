import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";

function DashboardLayout({ user, onLogout }) {
  const location = useLocation();
  const navItems = [
    { path: "/home", label: "文章广场", desc: "探索最新内容" },
    { path: "/history", label: "浏览记录", desc: "回看读过的文章" },
    { path: "/favorites", label: "收藏夹", desc: "管理收藏内容" },
    { path: "/publish", label: "发表文章", desc: "上传或手动创作" },
    { path: "/settings", label: "设置", desc: "修改昵称、密码与头像" },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar panel">
        <div className="brand-block">
          <p className="brand-kicker">Article Hub</p>
          <p className="brand-sub">Modern Reading Space</p>
        </div>

        <div className="avatar-wrap">
          {user.avatarDataURL ? (
            <img className="avatar-img" src={user.avatarDataURL} alt="用户头像" />
          ) : (
            <div className="avatar">{(user.nickname || user.username || "?").slice(0, 1).toUpperCase()}</div>
          )}
        </div>

        <div className="user-meta">
          <h2>{user.nickname || user.username || "未命名用户"}</h2>
          <p>@{user.username || "unknown"}</p>
        </div>

        <nav className="nav-list" aria-label="主导航">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} className={location.pathname === item.path ? "nav-btn active" : "nav-btn"}>
              <span>{item.label}</span>
              <small>{item.desc}</small>
            </Link>
          ))}
        </nav>

        <button type="button" className="logout-btn" onClick={onLogout}>
          退出登录
        </button>
      </aside>

      <main className="content-area">
        <Outlet />
      </main>
    </div>
  );
}

export default DashboardLayout;
