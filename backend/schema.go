package main

import (
	"database/sql"
	"strings"
)

func initSchema(db *sql.DB) error {
	schema := `
	PRAGMA journal_mode = WAL;
	CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username TEXT NOT NULL UNIQUE,
		password_hash TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);

	CREATE TABLE IF NOT EXISTS articles (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		title TEXT NOT NULL,
		filename TEXT NOT NULL,
		content TEXT NOT NULL,
		author_id INTEGER NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		FOREIGN KEY(author_id) REFERENCES users(id)
	);

	CREATE TABLE IF NOT EXISTS likes (
		user_id INTEGER NOT NULL,
		article_id INTEGER NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY(user_id, article_id),
		FOREIGN KEY(user_id) REFERENCES users(id),
		FOREIGN KEY(article_id) REFERENCES articles(id)
	);

	CREATE TABLE IF NOT EXISTS favorites (
		user_id INTEGER NOT NULL,
		article_id INTEGER NOT NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY(user_id, article_id),
		FOREIGN KEY(user_id) REFERENCES users(id),
		FOREIGN KEY(article_id) REFERENCES articles(id)
	);

	CREATE TABLE IF NOT EXISTS view_history (
		user_id INTEGER NOT NULL,
		article_id INTEGER NOT NULL,
		viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY(user_id, article_id),
		FOREIGN KEY(user_id) REFERENCES users(id),
		FOREIGN KEY(article_id) REFERENCES articles(id)
	);

	CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(
		title,
		content,
		content='articles',
		content_rowid='id',
		tokenize='unicode61'
	);

	CREATE TRIGGER IF NOT EXISTS articles_ai AFTER INSERT ON articles BEGIN
		INSERT INTO articles_fts(rowid, title, content) VALUES (new.id, new.title, new.content);
	END;

	CREATE TRIGGER IF NOT EXISTS articles_ad AFTER DELETE ON articles BEGIN
		INSERT INTO articles_fts(articles_fts, rowid, title, content) VALUES('delete', old.id, old.title, old.content);
	END;

	CREATE TRIGGER IF NOT EXISTS articles_au AFTER UPDATE ON articles BEGIN
		INSERT INTO articles_fts(articles_fts, rowid, title, content) VALUES('delete', old.id, old.title, old.content);
		INSERT INTO articles_fts(rowid, title, content) VALUES (new.id, new.title, new.content);
	END;
	`
	if _, err := db.Exec(schema); err != nil {
		return err
	}

	if _, err := db.Exec(`ALTER TABLE users ADD COLUMN nickname TEXT NOT NULL DEFAULT ''`); err != nil && !strings.Contains(strings.ToLower(err.Error()), "duplicate column name") {
		return err
	}
	if _, err := db.Exec(`ALTER TABLE users ADD COLUMN avatar_data_url TEXT NOT NULL DEFAULT ''`); err != nil && !strings.Contains(strings.ToLower(err.Error()), "duplicate column name") {
		return err
	}
	if _, err := db.Exec(`INSERT INTO articles_fts(articles_fts) VALUES('rebuild')`); err != nil {
		return err
	}
	return nil
}
