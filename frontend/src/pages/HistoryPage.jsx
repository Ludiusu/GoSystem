import React, { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import { formatDate } from "../lib/format";

function HistoryPage({ token }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest("/history", { token }).then((data) => setItems(data.articles || [])).finally(() => setLoading(false));
  }, [token]);

  return (
    <section className="page panel">
      <div className="page-head"><div><h1>浏览记录</h1><p className="page-sub">你查看过的文章会按时间自动归档在这里。</p></div></div>
      {loading ? <p className="tip-text">加载中...</p> : null}
      {!loading && items.length === 0 ? <p className="tip-text">还没有浏览记录</p> : null}
      <ul className="simple-list">
        {items.map((item) => (
          <li key={item.id} className="simple-card"><h3>{item.title}</h3><p>{item.author}</p><p>浏览时间：{formatDate(item.viewed_at)}</p></li>
        ))}
      </ul>
    </section>
  );
}

export default HistoryPage;
