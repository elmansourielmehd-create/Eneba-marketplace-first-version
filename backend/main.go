package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

// One product as we send it to the website
type Product struct {
	ID              int     `json:"id"`
	Name            string  `json:"name"`
	Slug            string  `json:"slug"`
	ImageURL        string  `json:"imageUrl"`
	Platform        string  `json:"platform"`
	Region          string  `json:"region"`
	DiscountPercent int     `json:"discountPercent"`
	Price           float64 `json:"price"` // cheapest offer
}

func main() {
	godotenv.Load() // reads the .env file (ignored if missing, e.g. on the server)

	db, err := pgxpool.New(context.Background(), os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal("cannot connect to database: ", err)
	}
	defer db.Close()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /api/products", productsHandler(db))
	mux.HandleFunc("GET /api/products/{slug}", productHandler(db))
	mux.HandleFunc("POST /api/auth/register", registerHandler(db))
    mux.HandleFunc("POST /api/auth/login", loginHandler(db))
    mux.HandleFunc("GET /api/auth/me", requireAuth(meHandler(db)))
	mux.HandleFunc("POST /api/checkout", requireAuth(checkoutHandler(db)))
    mux.HandleFunc("GET /api/orders", requireAuth(ordersHandler(db)))
	mux.HandleFunc("GET /api/home/banners", bannersHandler(db))
    mux.HandleFunc("GET /api/home/best-sellers", bestSellersHandler(db))
    mux.HandleFunc("GET /api/home/deals", dealsHandler(db))
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("Server running on http://localhost:" + port)
	log.Fatal(http.ListenAndServe(":"+port, cors(mux)))
}

// Lets the website (running on a different address) call this backend
func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		if r.Method == "OPTIONS" {
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, data any) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(data)
}

// GET /api/products?q=witcher&platform=Steam&region=Global&minPrice=5&maxPrice=30&sort=price_asc
func productsHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		where := "WHERE 1=1"
		args := []any{}

		// adds one filter condition; "?" is replaced by the right $number
		add := func(cond string, val any) {
			args = append(args, val)
			where += " AND " + strings.ReplaceAll(cond, "?", "$"+strconv.Itoa(len(args)))
		}

		if s := q.Get("q"); s != "" {
			// partial match OR similar spelling (handles typos)
			add("(name ILIKE '%' || ? || '%' OR similarity(name, ?) > 0.25)", s)
		}
		if v := q.Get("platform"); v != "" {
			add("platform = ?", v)
		}
		if v := q.Get("region"); v != "" {
			add("region = ?", v)
		}
		if v, err := strconv.ParseFloat(q.Get("minPrice"), 64); err == nil {
			add("price >= ?", v)
		}
		if v, err := strconv.ParseFloat(q.Get("maxPrice"), 64); err == nil {
			add("price <= ?", v)
		}

		// only allow these sort options (never put user text straight into SQL)
		orders := map[string]string{
			"price_asc":  "price ASC",
			"price_desc": "price DESC",
			"popular":    "sales_count DESC",
			"discount":   "discount_percent DESC",
			"name":       "name ASC",
		}
		order, ok := orders[q.Get("sort")]
		if !ok {
			order = "sales_count DESC"
		}

		sql := `
			SELECT id, name, slug, image_url, platform, region, discount_percent, price FROM (
				SELECT p.id, p.name, p.slug, p.image_url, p.discount_percent, p.sales_count,
				       pl.name AS platform, rg.name AS region,
				       (SELECT MIN(price) FROM offers WHERE product_id = p.id)::float8 AS price
				FROM products p
				JOIN platforms pl ON pl.id = p.platform_id
				JOIN regions rg ON rg.id = p.region_id
			) t ` + where + ` ORDER BY ` + order + ` LIMIT 50`

		rows, err := db.Query(r.Context(), sql, args...)
		if err != nil {
			log.Println(err)
			http.Error(w, "database error", 500)
			return
		}
		defer rows.Close()

		products := []Product{}
		for rows.Next() {
			var p Product
			if err := rows.Scan(&p.ID, &p.Name, &p.Slug, &p.ImageURL, &p.Platform, &p.Region, &p.DiscountPercent, &p.Price); err != nil {
				log.Println(err)
				http.Error(w, "database error", 500)
				return
			}
			products = append(products, p)
		}
		writeJSON(w, products)
	}
}
type Offer struct {
	ID     int     `json:"id"`
	Seller string  `json:"seller"`
	Rating float64 `json:"rating"`
	Price  float64 `json:"price"`
	Stock  int     `json:"stock"`
}

type ProductDetail struct {
	Product
	Description string  `json:"description"`
	Offers      []Offer `json:"offers"`
}

// GET /api/products/elden-ring  -> one product with all seller offers
func productHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		slug := r.PathValue("slug")

		var d ProductDetail
		err := db.QueryRow(r.Context(), `
			SELECT p.id, p.name, p.slug, p.image_url, pl.name, rg.name, p.discount_percent, p.description
			FROM products p
			JOIN platforms pl ON pl.id = p.platform_id
			JOIN regions rg ON rg.id = p.region_id
			WHERE p.slug = $1`, slug).
			Scan(&d.ID, &d.Name, &d.Slug, &d.ImageURL, &d.Platform, &d.Region, &d.DiscountPercent, &d.Description)
		if err != nil {
			http.Error(w, "product not found", 404)
			return
		}

		rows, err := db.Query(r.Context(), `
			SELECT o.id, s.name, s.rating::float8, o.price::float8,
			       (SELECT COUNT(*) FROM license_keys k WHERE k.offer_id = o.id AND NOT k.sold)
			FROM offers o JOIN sellers s ON s.id = o.seller_id
			WHERE o.product_id = $1
			ORDER BY o.price ASC`, d.ID)
		if err != nil {
			log.Println(err)
			http.Error(w, "database error", 500)
			return
		}
		defer rows.Close()

		d.Offers = []Offer{}
		for rows.Next() {
			var o Offer
			if err := rows.Scan(&o.ID, &o.Seller, &o.Rating, &o.Price, &o.Stock); err != nil {
				log.Println(err)
				http.Error(w, "database error", 500)
				return
			}
			d.Offers = append(d.Offers, o)
		}
		if len(d.Offers) > 0 {
			d.Price = d.Offers[0].Price // cheapest
		}
		writeJSON(w, d)
	}
}