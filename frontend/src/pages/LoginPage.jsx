import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/api";
import Modal from "../components/Modal";

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest("/login", { method: "POST", body: form });
      onLogin(data.token, data.username || form.username);
      navigate("/home", { replace: true });
    } catch {
      setErrorOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-card panel">
        <p className="auth-kicker">Article Hub</p>
        <h1>欢迎登录文章社区</h1>
        <p className="auth-hint">登录后可浏览文章、查看收藏与发表内容。</p>
        <form className="auth-form" onSubmit={submit}>
          <label>账号<input type="text" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} required /></label>
          <label>密码<input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required /></label>
          <button type="submit" className="primary-btn" disabled={submitting}>{submitting ? "登录中..." : "登录"}</button>
        </form>
        <p className="auth-foot">还没有账号？ <Link to="/register">前往注册</Link></p>
      </section>

      {errorOpen ? (
        <Modal title="账号或密码错误" onClose={() => setErrorOpen(false)}>
          <p>请检查输入信息，或先创建账号再登录。</p>
          <div className="modal-actions">
            <button type="button" className="primary-btn" onClick={() => { setErrorOpen(false); navigate("/register"); }}>前往注册</button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export default LoginPage;
