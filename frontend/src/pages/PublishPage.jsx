import React, { useState } from "react";
import { apiRequest } from "../lib/api";

function PublishPage({ token }) {
  const [mode, setMode] = useState("file");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [manual, setManual] = useState({ title: "", filename: "manual.md", content: "" });
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitFile = async (event) => {
    event.preventDefault();
    if (!uploadFile) return setNotice("请选择文件");
    setSubmitting(true); setNotice("");
    try {
      const form = new FormData();
      form.append("title", uploadTitle);
      form.append("file", uploadFile);
      await apiRequest("/articles/upload", { method: "POST", token, body: form, isFormData: true });
      setNotice("文章发表成功");
      setUploadTitle(""); setUploadFile(null); event.target.reset();
    } catch (err) { setNotice(err.message || "发表失败"); } finally { setSubmitting(false); }
  };

  const submitManual = async (event) => {
    event.preventDefault();
    setSubmitting(true); setNotice("");
    try {
      await apiRequest("/articles/upload", { method: "POST", token, body: manual });
      setNotice("文章发表成功");
      setManual({ title: "", filename: "manual.md", content: "" });
    } catch (err) { setNotice(err.message || "发表失败"); } finally { setSubmitting(false); }
  };

  return (
    <section className="page panel">
      <div className="page-head"><div><h1>发表文章</h1><p className="page-sub">支持本地文件上传，也支持直接在编辑器中创作发布。</p></div></div>
      <div className="switch-row">
        <button type="button" className={mode === "file" ? "nav-btn active" : "nav-btn"} onClick={() => setMode("file")}>本地文件上传</button>
        <button type="button" className={mode === "manual" ? "nav-btn active" : "nav-btn"} onClick={() => setMode("manual")}>手动编辑发表</button>
      </div>

      {mode === "file" ? (
        <form className="publish-form" onSubmit={submitFile}>
          <label>标题（可选）<input type="text" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} /></label>
          <label>文件（.txt / .md）<input type="file" accept=".txt,.md" required onChange={(e) => setUploadFile(e.target.files?.[0] || null)} /></label>
          <button type="submit" className="primary-btn" disabled={submitting}>{submitting ? "发表中..." : "发表"}</button>
        </form>
      ) : (
        <form className="publish-form" onSubmit={submitManual}>
          <label>标题<input type="text" value={manual.title} onChange={(e) => setManual((p) => ({ ...p, title: e.target.value }))} required /></label>
          <label>文件名（需 .txt 或 .md）<input type="text" value={manual.filename} onChange={(e) => setManual((p) => ({ ...p, filename: e.target.value }))} required /></label>
          <label>正文<textarea rows={12} value={manual.content} onChange={(e) => setManual((p) => ({ ...p, content: e.target.value }))} required /></label>
          <button type="submit" className="primary-btn" disabled={submitting}>{submitting ? "发表中..." : "发表"}</button>
        </form>
      )}

      {notice ? <p className="tip-text">{notice}</p> : null}
    </section>
  );
}

export default PublishPage;
