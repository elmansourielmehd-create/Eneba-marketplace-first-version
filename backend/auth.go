package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

type ctxKey string

const userIDKey ctxKey = "userID"

type User struct {
	ID    int    `json:"id"`
	Email string `json:"email"`
	Name  string `json:"name"`
}

type authBody struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Name     string `json:"name"`
}

func writeError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": msg})
}

func jwtSecret() []byte { return []byte(os.Getenv("JWT_SECRET")) }

// creates a signed "pass" for this user, valid for 7 days
func makeToken(userID int) (string, error) {
	claims := jwt.MapClaims{
		"sub": userID,
		"exp": time.Now().Add(7 * 24 * time.Hour).Unix(),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(jwtSecret())
}

// wraps a handler so it only runs for signed-in users
func requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		tokenStr := strings.TrimPrefix(header, "Bearer ")
		if tokenStr == "" || tokenStr == header {
			writeError(w, 401, "Please sign in")
			return
		}
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (any, error) {
			return jwtSecret(), nil
		}, jwt.WithValidMethods([]string{"HS256"}))
		if err != nil || !token.Valid {
			writeError(w, 401, "Session expired, please sign in again")
			return
		}
		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			writeError(w, 401, "Invalid session")
			return
		}
		sub, ok := claims["sub"].(float64)
		if !ok {
			writeError(w, 401, "Invalid session")
			return
		}
		ctx := context.WithValue(r.Context(), userIDKey, int(sub))
		next(w, r.WithContext(ctx))
	}
}

// POST /api/auth/register  {name, email, password}
func registerHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var b authBody
		if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
			writeError(w, 400, "Invalid request")
			return
		}
		b.Email = strings.ToLower(strings.TrimSpace(b.Email))
		b.Name = strings.TrimSpace(b.Name)
		if b.Name == "" || !strings.Contains(b.Email, "@") || len(b.Password) < 6 {
			writeError(w, 400, "Enter your name, a valid email and a password of at least 6 characters")
			return
		}

		hash, err := bcrypt.GenerateFromPassword([]byte(b.Password), bcrypt.DefaultCost)
		if err != nil {
			writeError(w, 500, "Server error")
			return
		}

		var u User
		err = db.QueryRow(r.Context(),
			`INSERT INTO users(email, name, password_hash) VALUES($1, $2, $3) RETURNING id, email, name`,
			b.Email, b.Name, string(hash)).Scan(&u.ID, &u.Email, &u.Name)
		if err != nil {
			log.Println(err)
			writeError(w, 409, "This email is already registered")
			return
		}

		token, err := makeToken(u.ID)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		writeJSON(w, map[string]any{"token": token, "user": u})
	}
}

// POST /api/auth/login  {email, password}
func loginHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var b authBody
		if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
			writeError(w, 400, "Invalid request")
			return
		}
		email := strings.ToLower(strings.TrimSpace(b.Email))

		var u User
		var hash string
		err := db.QueryRow(r.Context(),
			`SELECT id, email, name, password_hash FROM users WHERE email = $1`, email).
			Scan(&u.ID, &u.Email, &u.Name, &hash)
		if err != nil || bcrypt.CompareHashAndPassword([]byte(hash), []byte(b.Password)) != nil {
			writeError(w, 401, "Wrong email or password")
			return
		}

		token, err := makeToken(u.ID)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		writeJSON(w, map[string]any{"token": token, "user": u})
	}
}

// GET /api/auth/me  -> who am I? (needs a valid pass)
func meHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, _ := r.Context().Value(userIDKey).(int)
		var u User
		err := db.QueryRow(r.Context(),
			`SELECT id, email, name FROM users WHERE id = $1`, id).Scan(&u.ID, &u.Email, &u.Name)
		if err != nil {
			writeError(w, 401, "User not found")
			return
		}
		writeJSON(w, u)
	}
}