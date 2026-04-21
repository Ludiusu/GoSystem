package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"unicode"
)

func getUserID(ctx context.Context) int64 {
	val, _ := ctx.Value(userIDKey).(int64)
	return val
}

func getArticleID(ctx context.Context) int64 {
	val, _ := ctx.Value(articleIDKey).(int64)
	return val
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(payload); err != nil {
		log.Printf("encode json: %v", err)
	}
}

func methodNotAllowed(w http.ResponseWriter) {
	writeError(w, http.StatusMethodNotAllowed, "method not allowed")
}

func getEnv(key, fallback string) string {
	if val := strings.TrimSpace(os.Getenv(key)); val != "" {
		return val
	}
	return fallback
}

func buildBrowserLikeSearchQuery(searchTerm string) string {
	tokens := tokenizeSearchTerms(searchTerm)
	if len(tokens) == 0 {
		return "\"\""
	}

	parts := make([]string, 0, len(tokens))
	for _, token := range tokens {
		if token == "" {
			continue
		}
		parts = append(parts, token+"*")
	}
	if len(parts) == 0 {
		return "\"\""
	}
	return strings.Join(parts, " AND ")
}

func tokenizeSearchTerms(q string) []string {
	out := make([]string, 0)
	var cur []rune
	flush := func() {
		if len(cur) == 0 {
			return
		}
		out = append(out, strings.ToLower(string(cur)))
		cur = cur[:0]
	}

	for _, r := range q {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			cur = append(cur, r)
			continue
		}
		flush()
	}
	flush()
	return out
}
