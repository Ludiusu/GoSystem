package main

import (
	"database/sql"
	"log"
	"net/http"

	_ "modernc.org/sqlite"
)

func main() {
	jwtSecret := []byte(getEnv("JWT_SECRET", "dev-secret-change-me"))
	dbPath := getEnv("DB_PATH", "app.db")
	port := getEnv("PORT", "8080")

	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		log.Fatalf("open db: %v", err)
	}
	defer db.Close()

	if err := initSchema(db); err != nil {
		log.Fatalf("init schema: %v", err)
	}

	a := &app{db: db, jwtSecret: jwtSecret}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/health", a.health)
	mux.HandleFunc("/api/register", a.register)
	mux.HandleFunc("/api/login", a.login)
	mux.HandleFunc("/api/me", a.requireAuth(a.me))
	mux.HandleFunc("/api/settings/profile", a.requireAuth(a.updateProfile))
	mux.HandleFunc("/api/settings/password", a.requireAuth(a.updatePassword))
	mux.HandleFunc("/api/settings/avatar", a.requireAuth(a.updateAvatar))
	mux.HandleFunc("/api/articles/upload", a.requireAuth(a.uploadArticle))
	mux.HandleFunc("/api/articles", a.listArticles)
	mux.HandleFunc("/api/favorites", a.requireAuth(a.listFavorites))
	mux.HandleFunc("/api/history", a.requireAuth(a.listHistory))
	mux.HandleFunc("/api/articles/", a.articleActions)

	handler := a.withCORS(mux)

	log.Printf("backend listening on http://localhost:%s", port)
	if err := http.ListenAndServe(":"+port, handler); err != nil {
		log.Fatalf("listen: %v", err)
	}
}
