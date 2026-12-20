package main

import (
	"context"
	"log"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Banner struct {
	ID        int    `json:"id"`
	Title     string `json:"title"`
	Subtitle  string `json:"subtitle"`
	CtaText   string `json:"ctaText"`
	LinkURL   string `json:"linkUrl"`
	ColorFrom string `json:"colorFrom"`
	ColorTo   string `json:"colorTo"`
	ImageURL  string `json:"imageUrl"`
}

// GET /api/home/banners
func bannersHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rows, err := db.Query(r.Context(), `
			SELECT id, title, subtitle, cta_text, link_url, color_from, color_to, image_url
			FROM banners WHERE active ORDER BY position`)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		defer rows.Close()

		banners := []Banner{}
		for rows.Next() {
			var b Banner
				if err := rows.Scan(&b.ID, &b.Title, &b.Subtitle, &b.CtaText, &b.LinkURL, &b.ColorFrom, &b.ColorTo, &b.ImageURL); err != nil {
				log.Println(err)
				writeError(w, 500, "Server error")
				return
			}
			banners = append(banners, b)
		}
		writeJSON(w, banners)
	}
}

// GET /api/home/best-sellers
func bestSellersHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		products, err := queryProducts(r.Context(), db, "TRUE", "p.sales_count DESC", 5)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		writeJSON(w, products)
	}
}

// GET /api/home/deals
func dealsHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		products, err := queryProducts(r.Context(), db, "p.discount_percent > 0", "p.discount_percent DESC", 5)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		writeJSON(w, products)
	}
}

// shared helper: a list of products with their cheapest offer price.
func queryProducts(ctx context.Context, db *pgxpool.Pool, where, order string, limit int) ([]Product, error) {
	rows, err := db.Query(ctx, `
		SELECT p.id, p.name, p.slug, p.image_url, pl.name, rg.name, p.discount_percent,
		       COALESCE((SELECT MIN(price) FROM offers WHERE product_id = p.id), 0)::float8
		FROM products p
		JOIN platforms pl ON pl.id = p.platform_id
		JOIN regions rg ON rg.id = p.region_id
		WHERE `+where+` ORDER BY `+order+` LIMIT $1`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	products := []Product{}
	for rows.Next() {
		var p Product
		if err := rows.Scan(&p.ID, &p.Name, &p.Slug, &p.ImageURL, &p.Platform, &p.Region, &p.DiscountPercent, &p.Price); err != nil {
			return nil, err
		}
		products = append(products, p)
	}
	return products, nil
}