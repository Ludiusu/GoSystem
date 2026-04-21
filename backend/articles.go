package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
)

func (a *app) uploadArticle(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		methodNotAllowed(w)
		return
	}

	const maxFileSize = 2 << 20
	if strings.Contains(strings.ToLower(r.Header.Get("Content-Type")), "application/json") {
		a.createArticleFromJSON(w, r, maxFileSize)
		return
	}
	a.createArticleFromFile(w, r, maxFileSize)
}

func (a *app) createArticleFromJSON(w http.ResponseWriter, r *http.Request, maxSize int64) {
	var req publishRequest
	if err := json.NewDecoder(io.LimitReader(r.Body, maxSize+1024)).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid json")
		return
	}

	title := strings.TrimSpace(req.Title)
	content := strings.TrimSpace(req.Content)
	filename := strings.TrimSpace(req.Filename)
	if title == "" || content == "" {
		writeError(w, http.StatusBadRequest, "title and content are required")
		return
	}
	if int64(len(content)) > maxSize {
		writeError(w, http.StatusBadRequest, "content too large (max 2MB)")
		return
	}
	if filename == "" {
		filename = "manual.md"
	}
	ext := strings.ToLower(filepath.Ext(filename))
	if ext == "" {
		filename += ".md"
		ext = ".md"
	}
	if ext != ".txt" && ext != ".md" {
		writeError(w, http.StatusBadRequest, "filename must end with .txt or .md")
		return
	}

	id, err := a.insertArticle(getUserID(r.Context()), title, filename, content)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to store article")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "message": "uploaded"})
}

func (a *app) createArticleFromFile(w http.ResponseWriter, r *http.Request, maxFileSize int64) {
	if err := r.ParseMultipartForm(maxFileSize + (1 << 20)); err != nil {
		writeError(w, http.StatusBadRequest, "invalid multipart form")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "file is required")
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	if ext != ".txt" && ext != ".md" {
		writeError(w, http.StatusBadRequest, "only .txt and .md are supported")
		return
	}

	contentBytes, err := io.ReadAll(io.LimitReader(file, maxFileSize+1))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to read file")
		return
	}
	if int64(len(contentBytes)) > maxFileSize {
		writeError(w, http.StatusBadRequest, "file too large (max 2MB)")
		return
	}

	title := strings.TrimSpace(r.FormValue("title"))
	if title == "" {
		title = strings.TrimSuffix(header.Filename, ext)
	}

	id, err := a.insertArticle(getUserID(r.Context()), title, header.Filename, string(contentBytes))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to store article")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "message": "uploaded"})
}

func (a *app) insertArticle(userID int64, title, filename, content string) (int64, error) {
	res, err := a.db.Exec(
		`INSERT INTO articles (title, filename, content, author_id) VALUES (?, ?, ?, ?)`,
		title,
		filename,
		content,
		userID,
	)
	if err != nil {
		return 0, err
	}
	id, _ := res.LastInsertId()
	return id, nil
}

func (a *app) listArticles(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		methodNotAllowed(w)
		return
	}

	searchTerm := strings.TrimSpace(r.URL.Query().Get("search"))
	userID := a.userIDIfPresent(r)

	var (
		rows *sql.Rows
		err  error
	)
	if searchTerm == "" {
		rows, err = a.db.Query(`
			SELECT
				a.id,
				a.title,
				a.filename,
				a.content,
				a.created_at,
				u.username,
				(SELECT COUNT(*) FROM likes l WHERE l.article_id = a.id) AS likes_count,
				(SELECT COUNT(*) FROM favorites f WHERE f.article_id = a.id) AS favorites_count,
				CASE WHEN ? > 0 THEN EXISTS(SELECT 1 FROM likes l2 WHERE l2.user_id = ? AND l2.article_id = a.id) ELSE 0 END AS liked,
				CASE WHEN ? > 0 THEN EXISTS(SELECT 1 FROM favorites f2 WHERE f2.user_id = ? AND f2.article_id = a.id) ELSE 0 END AS favorited
			FROM articles a
			JOIN users u ON u.id = a.author_id
			ORDER BY a.created_at DESC
			LIMIT 100
		`, userID, userID, userID, userID)
	} else {
		ftsQuery := buildBrowserLikeSearchQuery(searchTerm)
		titlePrefix := searchTerm + "%"
		contentLike := "%" + searchTerm + "%"
		rows, err = a.db.Query(`
			SELECT
				a.id,
				a.title,
				a.filename,
				a.content,
				a.created_at,
				u.username,
				(SELECT COUNT(*) FROM likes l WHERE l.article_id = a.id) AS likes_count,
				(SELECT COUNT(*) FROM favorites f WHERE f.article_id = a.id) AS favorites_count,
				CASE WHEN ? > 0 THEN EXISTS(SELECT 1 FROM likes l2 WHERE l2.user_id = ? AND l2.article_id = a.id) ELSE 0 END AS liked,
				CASE WHEN ? > 0 THEN EXISTS(SELECT 1 FROM favorites f2 WHERE f2.user_id = ? AND f2.article_id = a.id) ELSE 0 END AS favorited
			FROM articles a
			JOIN users u ON u.id = a.author_id
			JOIN articles_fts ON articles_fts.rowid = a.id
			WHERE articles_fts MATCH ?
			ORDER BY
				CASE
					WHEN lower(a.title) = lower(?) THEN 0
					WHEN lower(a.title) LIKE lower(?) THEN 1
					WHEN lower(a.content) LIKE lower(?) THEN 2
					ELSE 3
				END,
				bm25(articles_fts, 2.0, 1.0),
				a.created_at DESC
			LIMIT 100
		`, userID, userID, userID, userID, ftsQuery, searchTerm, titlePrefix, contentLike)
	}
	if err != nil {
		log.Printf("query articles failed: %v", err)
		writeError(w, http.StatusInternalServerError, "failed to query articles")
		return
	}
	defer rows.Close()

	articles, err := scanArticles(rows)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to parse rows")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"articles": articles})
}

func (a *app) listFavorites(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		methodNotAllowed(w)
		return
	}

	userID := getUserID(r.Context())
	rows, err := a.db.Query(`
		SELECT
			a.id,
			a.title,
			a.filename,
			a.content,
			a.created_at,
			u.username,
			(SELECT COUNT(*) FROM likes l WHERE l.article_id = a.id) AS likes_count,
			(SELECT COUNT(*) FROM favorites f WHERE f.article_id = a.id) AS favorites_count,
			EXISTS(SELECT 1 FROM likes l2 WHERE l2.user_id = ? AND l2.article_id = a.id) AS liked,
			1 AS favorited
		FROM favorites f
		JOIN articles a ON a.id = f.article_id
		JOIN users u ON u.id = a.author_id
		WHERE f.user_id = ?
		ORDER BY f.created_at DESC
	`, userID, userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to query favorites")
		return
	}
	defer rows.Close()

	articles, err := scanArticles(rows)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to parse favorites")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"articles": articles})
}

func (a *app) listHistory(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		methodNotAllowed(w)
		return
	}

	userID := getUserID(r.Context())
	rows, err := a.db.Query(`
		SELECT
			a.id,
			a.title,
			a.filename,
			a.content,
			a.created_at,
			u.username,
			(SELECT COUNT(*) FROM likes l WHERE l.article_id = a.id) AS likes_count,
			(SELECT COUNT(*) FROM favorites f WHERE f.article_id = a.id) AS favorites_count,
			EXISTS(SELECT 1 FROM likes l2 WHERE l2.user_id = ? AND l2.article_id = a.id) AS liked,
			EXISTS(SELECT 1 FROM favorites f2 WHERE f2.user_id = ? AND f2.article_id = a.id) AS favorited,
			vh.viewed_at
		FROM view_history vh
		JOIN articles a ON a.id = vh.article_id
		JOIN users u ON u.id = a.author_id
		WHERE vh.user_id = ?
		ORDER BY vh.viewed_at DESC
		LIMIT 100
	`, userID, userID, userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to query history")
		return
	}
	defer rows.Close()

	history := make([]historyArticleResponse, 0)
	for rows.Next() {
		var item historyArticleResponse
		var liked, favorited int
		if err := rows.Scan(
			&item.ID,
			&item.Title,
			&item.Filename,
			&item.Content,
			&item.CreatedAt,
			&item.Author,
			&item.LikesCount,
			&item.FavoritesCount,
			&liked,
			&favorited,
			&item.ViewedAt,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "failed to parse history rows")
			return
		}
		item.Liked = liked == 1
		item.Favorited = favorited == 1
		history = append(history, item)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "history rows error")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"articles": history})
}

func scanArticles(rows *sql.Rows) ([]articleResponse, error) {
	articles := make([]articleResponse, 0)
	for rows.Next() {
		var item articleResponse
		var liked, favorited int
		if err := rows.Scan(
			&item.ID,
			&item.Title,
			&item.Filename,
			&item.Content,
			&item.CreatedAt,
			&item.Author,
			&item.LikesCount,
			&item.FavoritesCount,
			&liked,
			&favorited,
		); err != nil {
			return nil, err
		}
		item.Liked = liked == 1
		item.Favorited = favorited == 1
		articles = append(articles, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return articles, nil
}

func (a *app) articleActions(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/api/articles/")
	parts := strings.Split(path, "/")
	if len(parts) != 2 {
		http.NotFound(w, r)
		return
	}

	articleID, err := strconv.ParseInt(parts[0], 10, 64)
	if err != nil || articleID <= 0 {
		writeError(w, http.StatusBadRequest, "invalid article id")
		return
	}
	action := parts[1]

	switch action {
	case "like":
		a.requireAuth(a.toggleLike)(w, r.WithContext(context.WithValue(r.Context(), articleIDKey, articleID)))
	case "favorite":
		a.requireAuth(a.toggleFavorite)(w, r.WithContext(context.WithValue(r.Context(), articleIDKey, articleID)))
	case "view":
		a.requireAuth(a.markViewed)(w, r.WithContext(context.WithValue(r.Context(), articleIDKey, articleID)))
	default:
		http.NotFound(w, r)
	}
}

func (a *app) toggleLike(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		methodNotAllowed(w)
		return
	}

	articleID := getArticleID(r.Context())
	userID := getUserID(r.Context())
	active, count, err := a.toggleRelation("likes", userID, articleID)
	if err != nil {
		status := http.StatusInternalServerError
		if strings.Contains(err.Error(), "article not found") {
			status = http.StatusNotFound
		}
		writeError(w, status, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"liked": active, "likes_count": count})
}

func (a *app) toggleFavorite(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		methodNotAllowed(w)
		return
	}

	articleID := getArticleID(r.Context())
	userID := getUserID(r.Context())
	active, count, err := a.toggleRelation("favorites", userID, articleID)
	if err != nil {
		status := http.StatusInternalServerError
		if strings.Contains(err.Error(), "article not found") {
			status = http.StatusNotFound
		}
		writeError(w, status, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"favorited": active, "favorites_count": count})
}

func (a *app) markViewed(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		methodNotAllowed(w)
		return
	}

	articleID := getArticleID(r.Context())
	userID := getUserID(r.Context())
	var exists int
	err := a.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM articles WHERE id = ?)`, articleID).Scan(&exists)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to validate article")
		return
	}
	if exists == 0 {
		writeError(w, http.StatusNotFound, "article not found")
		return
	}

	_, err = a.db.Exec(`
		INSERT INTO view_history (user_id, article_id, viewed_at)
		VALUES (?, ?, datetime('now'))
		ON CONFLICT(user_id, article_id) DO UPDATE SET viewed_at = datetime('now')
	`, userID, articleID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to save history")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "viewed"})
}

func (a *app) toggleRelation(table string, userID, articleID int64) (bool, int64, error) {
	var exists int
	err := a.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM articles WHERE id = ?)`, articleID).Scan(&exists)
	if err != nil {
		return false, 0, err
	}
	if exists == 0 {
		return false, 0, errors.New("article not found")
	}

	err = a.db.QueryRow(fmt.Sprintf(`SELECT EXISTS(SELECT 1 FROM %s WHERE user_id = ? AND article_id = ?)`, table), userID, articleID).Scan(&exists)
	if err != nil {
		return false, 0, err
	}

	active := false
	if exists == 1 {
		_, err = a.db.Exec(fmt.Sprintf(`DELETE FROM %s WHERE user_id = ? AND article_id = ?`, table), userID, articleID)
		if err != nil {
			return false, 0, err
		}
	} else {
		_, err = a.db.Exec(fmt.Sprintf(`INSERT INTO %s (user_id, article_id) VALUES (?, ?)`, table), userID, articleID)
		if err != nil {
			return false, 0, err
		}
		active = true
	}

	var count int64
	err = a.db.QueryRow(fmt.Sprintf(`SELECT COUNT(*) FROM %s WHERE article_id = ?`, table), articleID).Scan(&count)
	if err != nil {
		return false, 0, err
	}
	return active, count, nil
}
