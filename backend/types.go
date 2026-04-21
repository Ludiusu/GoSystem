package main

import (
	"database/sql"

	"github.com/golang-jwt/jwt/v5"
)

type contextKey string

const userIDKey contextKey = "userID"
const articleIDKey contextKey = "articleID"

type app struct {
	db        *sql.DB
	jwtSecret []byte
}

type credentials struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type authClaims struct {
	UserID int64 `json:"user_id"`
	jwt.RegisteredClaims
}

type publishRequest struct {
	Title    string `json:"title"`
	Content  string `json:"content"`
	Filename string `json:"filename"`
}

type profileUpdateRequest struct {
	Nickname string `json:"nickname"`
}

type passwordUpdateRequest struct {
	CurrentPassword string `json:"current_password"`
	NewPassword     string `json:"new_password"`
}

type articleResponse struct {
	ID             int64  `json:"id"`
	Title          string `json:"title"`
	Filename       string `json:"filename"`
	Content        string `json:"content"`
	Author         string `json:"author"`
	CreatedAt      string `json:"created_at"`
	LikesCount     int64  `json:"likes_count"`
	FavoritesCount int64  `json:"favorites_count"`
	Liked          bool   `json:"liked"`
	Favorited      bool   `json:"favorited"`
}

type historyArticleResponse struct {
	articleResponse
	ViewedAt string `json:"viewed_at"`
}
