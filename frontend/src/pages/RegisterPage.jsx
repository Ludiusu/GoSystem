import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/api";
import { toRegisterChineseError } from "../lib/messages";

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await apiRequest("/register", { method: "POST", body: form });
      navigate("/login", { replace: true });
    } catch (err) {
      setError(toRegisterChineseError(err.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-card panel">
        <p className="auth-kicker">Article Hub</p>
        <h1>创建账号</h1>
        <p className="auth-hint">用户名至少 3 位，密码至少 6 位。</p>
        <form className="auth-form" onSubmit={submit}>
          <label>用户名<input type="text" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} required /></label>
          <label>密码<input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required /></label>
          <button type="submit" className="primary-btn" disabled={submitting}>{submitting ? "提交中..." : "注册"}</button>
        </form>
        {error ? <p className="error-text">{error}</p> : null}
        <p className="auth-foot">已有账号？ <Link to="/login">返回登录</Link></p>
      </section>
    </div>
  );
}

export default RegisterPage;
