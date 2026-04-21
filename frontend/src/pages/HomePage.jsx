import React, { useDeferredValue, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import ArticleList from "../components/ArticleList";
import Modal from "../components/Modal";
import { formatDate } from "../lib/format";

function HomePage({ token }) {
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");

  const totalLikes = articles.reduce((sum, item) => sum + (item.likes_count || 0), 0);
  const totalFavorites = articles.reduce((sum, item) => sum + (item.favorites_count || 0), 0);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (deferredSearch.trim()) query.set("search", deferredSearch.trim());
        const data = await apiRequest(`/articles?${query.toString()}`, { token });
        setArticles(data.articles || []);
      } catch (err) {
        setNotice(err.message || "加载文章失败");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [deferredSearch, token]);

  const toggleAction = async (articleID, action) => {
    try {
      const data = await apiRequest(`/articles/${articleID}/${action}`, { method: "POST", token });
      setArticles((prev) => prev.map((article) => article.id !== articleID ? article : (action === "like" ? { ...article, liked: data.liked, likes_count: data.likes_count } : { ...article, favorited: data.favorited, favorites_count: data.favorites_count })));
    } catch (err) {
      setNotice(err.message || "操作失败");
    }
  };

  const viewArticle = async (article) => {
    setSelected(article);
    try { await apiRequest(`/articles/${article.id}/view`, { method: "POST", token }); } catch {}
  };

  return (
    <section className="page panel">
      <div className="page-head">
        <div>
          <h1>文章广场</h1>
          <p className="page-sub">发现社区内容，支持搜索、点赞、收藏与阅读全文。</p>
        </div>
        <label className="search-box">搜索<input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="输入标题或内容关键词" /></label>
      </div>

      {loading ? <p className="tip-text">加载中...</p> : null}
      {!loading && articles.length === 0 ? <p className="tip-text">暂无文章</p> : null}

      <div className="stats-grid">
        <article className="stat-card"><p>文章数量</p><strong>{articles.length}</strong></article>
        <article className="stat-card"><p>总点赞</p><strong>{totalLikes}</strong></article>
        <article className="stat-card"><p>总收藏</p><strong>{totalFavorites}</strong></article>
      </div>

      <ArticleList articles={articles} onLike={(id) => toggleAction(id, "like")} onFavorite={(id) => toggleAction(id, "favorite")} onView={viewArticle} />
      {notice ? <p className="tip-text">{notice}</p> : null}

      {selected ? (
        <Modal title={selected.title} onClose={() => setSelected(null)}>
          <p className="meta-text">作者：{selected.author} · 发布于 {formatDate(selected.created_at)}</p>
          <pre className="article-content">{selected.content}</pre>
        </Modal>
      ) : null}
    </section>
  );
}

export default HomePage;
