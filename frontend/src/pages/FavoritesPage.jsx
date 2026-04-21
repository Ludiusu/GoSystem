import React, { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

function FavoritesPage({ token }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest("/favorites", { token }).then((data) => setItems(data.articles || [])).finally(() => setLoading(false));
  }, [token]);

  return (
    <section className="page panel">
      <div className="page-head"><div><h1>收藏夹</h1><p className="page-sub">保存感兴趣的文章，随时回看。</p></div></div>
      {loading ? <p className="tip-text">加载中...</p> : null}
      {!loading && items.length === 0 ? <p className="tip-text">你还没有收藏文章</p> : null}
      <ul className="simple-list">
        {items.map((item) => (
          <li key={item.id} className="simple-card"><h3>{item.title}</h3><p>{item.author}</p><p>{item.filename}</p></li>
        ))}
      </ul>
    </section>
  );
}

export default FavoritesPage;
