import React, { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import { toSettingsChineseError } from "../lib/messages";

function SettingsPage({ token, user, onProfileUpdated }) {
  const [nickname, setNickname] = useState(user.nickname || user.username || "");
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user.avatarDataURL || "");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setNickname(user.nickname || user.username || "");
    setAvatarPreview(user.avatarDataURL || "");
  }, [user.nickname, user.username, user.avatarDataURL]);

  const submitNickname = async (event) => {
    event.preventDefault(); setSubmitting(true); setNotice("");
    try { await apiRequest("/settings/profile", { method: "POST", token, body: { nickname } }); await onProfileUpdated(); setNotice("昵称已更新"); }
    catch (err) { setNotice(toSettingsChineseError(err.message)); }
    finally { setSubmitting(false); }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return setNotice("两次输入的新密码不一致");
    setSubmitting(true); setNotice("");
    try {
      await apiRequest("/settings/password", { method: "POST", token, body: { current_password: passwordForm.currentPassword, new_password: passwordForm.newPassword } });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setNotice("密码已更新");
    } catch (err) { setNotice(toSettingsChineseError(err.message)); }
    finally { setSubmitting(false); }
  };

  const submitAvatar = async (event) => {
    event.preventDefault();
    if (!avatarFile) return setNotice("请选择头像图片");
    setSubmitting(true); setNotice("");
    try {
      const form = new FormData(); form.append("avatar", avatarFile);
      await apiRequest("/settings/avatar", { method: "POST", token, body: form, isFormData: true });
      await onProfileUpdated(); setAvatarFile(null); setNotice("头像已更新");
    } catch (err) { setNotice(toSettingsChineseError(err.message)); }
    finally { setSubmitting(false); }
  };

  return (
    <section className="page panel">
      <div className="page-head"><div><h1>设置</h1><p className="page-sub">在这里修改昵称、账号密码和头像。</p></div></div>
      <div className="settings-grid">
        <article className="settings-card">
          <h3>修改昵称</h3>
          <form className="publish-form" onSubmit={submitNickname}>
            <label>新昵称<input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} required maxLength={32} /></label>
            <button type="submit" className="primary-btn" disabled={submitting}>保存昵称</button>
          </form>
        </article>

        <article className="settings-card">
          <h3>修改密码</h3>
          <form className="publish-form" onSubmit={submitPassword}>
            <label>当前密码<input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))} required /></label>
            <label>新密码<input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))} required /></label>
            <label>确认新密码<input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))} required /></label>
            <button type="submit" className="primary-btn" disabled={submitting}>更新密码</button>
          </form>
        </article>

        <article className="settings-card">
          <h3>修改头像</h3>
          <div className="avatar-preview">{avatarPreview ? <img src={avatarPreview} alt="头像预览" /> : <div className="avatar-fallback">暂无头像</div>}</div>
          <form className="publish-form" onSubmit={submitAvatar}>
            <label>
              头像图片
              <input type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/bmp,image/avif,.jpg,.jpeg,.png,.gif,.webp,.bmp,.avif" onChange={(e) => {
                const file = e.target.files?.[0] || null; setAvatarFile(file);
                if (file) { const reader = new FileReader(); reader.onload = () => setAvatarPreview(String(reader.result || "")); reader.readAsDataURL(file); }
              }} required />
            </label>
            <button type="submit" className="primary-btn" disabled={submitting}>上传头像</button>
          </form>
          <p className="tip-text">支持：JPG、JPEG、PNG、GIF、WEBP、BMP、AVIF（最大 4MB）</p>
        </article>
      </div>
      {notice ? <p className="tip-text">{notice}</p> : null}
    </section>
  );
}

export default SettingsPage;
