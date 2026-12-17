package main

import (
	"encoding/json"
	"log"
	"math"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type checkoutItem struct {
	OfferID  int `json:"offerId"`
	Quantity int `json:"quantity"`
}

type checkoutBody struct {
	Items      []checkoutItem `json:"items"`
	CardNumber string         `json:"cardNumber"`
}

type OrderItem struct {
	ProductName string  `json:"productName"`
	Seller      string  `json:"seller"`
	Price       float64 `json:"price"`
	Key         string  `json:"key"`
}

type Order struct {
	ID        int         `json:"id"`
	Total     float64     `json:"total"`
	CreatedAt time.Time   `json:"createdAt"`
	Items     []OrderItem `json:"items"`
}

// POST /api/checkout  {items: [{offerId, quantity}], cardNumber}
func checkoutHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx := r.Context()
		userID, _ := ctx.Value(userIDKey).(int)

		var b checkoutBody
		if err := json.NewDecoder(r.Body).Decode(&b); err != nil || len(b.Items) == 0 {
			writeError(w, 400, "Your cart is empty")
			return
		}

		// simulated payment: only test cards are accepted
		card := strings.ReplaceAll(b.CardNumber, " ", "")
		switch card {
		case "4242424242424242":
			// payment OK
		case "4000000000000002":
			writeError(w, 402, "Payment declined (test card)")
			return
		default:
			writeError(w, 400, "Use the test card 4242 4242 4242 4242")
			return
		}

		// everything below happens in one transaction: all or nothing
		tx, err := db.Begin(ctx)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		defer tx.Rollback(ctx) // does nothing if we commit successfully

		order := Order{Items: []OrderItem{}}
		err = tx.QueryRow(ctx,
			`INSERT INTO orders(user_id, total) VALUES($1, 0) RETURNING id, created_at`, userID).
			Scan(&order.ID, &order.CreatedAt)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}

		total := 0.0
		for _, it := range b.Items {
			if it.Quantity < 1 || it.Quantity > 10 {
				writeError(w, 400, "Invalid quantity")
				return
			}

			// price comes from the database, never from the browser
			var name, seller string
			var price float64
			err := tx.QueryRow(ctx, `
				SELECT p.name, s.name, o.price::float8
				FROM offers o
				JOIN products p ON p.id = o.product_id
				JOIN sellers s ON s.id = o.seller_id
				WHERE o.id = $1`, it.OfferID).Scan(&name, &seller, &price)
			if err != nil {
				writeError(w, 400, "An item in your cart is no longer available")
				return
			}

			// grab unsold keys; FOR UPDATE SKIP LOCKED stops two buyers getting the same key
			rows, err := tx.Query(ctx, `
				SELECT id, key_value FROM license_keys
				WHERE offer_id = $1 AND NOT sold
				ORDER BY id LIMIT $2
				FOR UPDATE SKIP LOCKED`, it.OfferID, it.Quantity)
			if err != nil {
				log.Println(err)
				writeError(w, 500, "Server error")
				return
			}
			keyIDs := []int{}
			keyValues := []string{}
			for rows.Next() {
				var id int
				var val string
				if err := rows.Scan(&id, &val); err != nil {
					rows.Close()
					writeError(w, 500, "Server error")
					return
				}
				keyIDs = append(keyIDs, id)
				keyValues = append(keyValues, val)
			}
			rows.Close()

			if len(keyIDs) < it.Quantity {
				writeError(w, 409, "Not enough keys in stock for "+name)
				return
			}

			for i, keyID := range keyIDs {
				if _, err := tx.Exec(ctx, `UPDATE license_keys SET sold = TRUE WHERE id = $1`, keyID); err != nil {
					log.Println(err)
					writeError(w, 500, "Server error")
					return
				}
				if _, err := tx.Exec(ctx, `
					INSERT INTO order_items(order_id, offer_id, product_name, seller, price, key_value)
					VALUES($1, $2, $3, $4, $5, $6)`,
					order.ID, it.OfferID, name, seller, price, keyValues[i]); err != nil {
					log.Println(err)
					writeError(w, 500, "Server error")
					return
				}
				order.Items = append(order.Items, OrderItem{
					ProductName: name, Seller: seller, Price: price, Key: keyValues[i],
				})
				total += price
			}
		}

		order.Total = math.Round(total*100) / 100
		if _, err := tx.Exec(ctx, `UPDATE orders SET total = $1 WHERE id = $2`, order.Total, order.ID); err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		if err := tx.Commit(ctx); err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		writeJSON(w, order)
	}
}

// GET /api/orders -> all orders of the signed-in user, newest first
func ordersHandler(db *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		userID, _ := r.Context().Value(userIDKey).(int)

		rows, err := db.Query(r.Context(), `
			SELECT o.id, o.total::float8, o.created_at,
			       i.product_name, i.seller, i.price::float8, i.key_value
			FROM orders o
			JOIN order_items i ON i.order_id = o.id
			WHERE o.user_id = $1
			ORDER BY o.id DESC, i.id`, userID)
		if err != nil {
			log.Println(err)
			writeError(w, 500, "Server error")
			return
		}
		defer rows.Close()

		orders := []Order{}
		for rows.Next() {
			var id int
			var total float64
			var created time.Time
			var it OrderItem
			if err := rows.Scan(&id, &total, &created, &it.ProductName, &it.Seller, &it.Price, &it.Key); err != nil {
				log.Println(err)
				writeError(w, 500, "Server error")
				return
			}
			// rows come grouped by order, so start a new order when the id changes
			if len(orders) == 0 || orders[len(orders)-1].ID != id {
				orders = append(orders, Order{ID: id, Total: total, CreatedAt: created, Items: []OrderItem{}})
			}
			last := &orders[len(orders)-1]
			last.Items = append(last.Items, it)
		}
		writeJSON(w, orders)
	}
}