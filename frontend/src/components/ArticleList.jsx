import React from "react";
import { formatDate } from "../lib/format";

function ArticleList({ articles, onLike, onFavorite, onView }) {
  return (
    <ul className="article-list">
      {articles.map((article) => (
        <li key={article.id} className="article-card">
          <div>
            <h3>{article.title}</h3>
            <p className="meta-text">
              {article.author} · {formatDate(article.created_at)}
            </p>
            <p className="meta-text">{article.filename}</p>
            <p className="preview-text">{article.content.slice(0, 180)}...</p>
          </div>
          <div className="card-actions">
            <button type="button" className={article.liked ? "action-btn active" : "action-btn"} onClick={() => onLike(article.id)}>
              点赞 {article.likes_count}
            </button>
            <button type="button" className={article.favorited ? "action-btn active" : "action-btn"} onClick={() => onFavorite(article.id)}>
              收藏 {article.favorites_count}
            </button>
            <button type="button" className="action-btn" onClick={() => onView(article)}>
              查看全文
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default ArticleList;
