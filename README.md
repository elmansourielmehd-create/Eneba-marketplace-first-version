# Eneba-style Game Key Marketplace

A demo marketplace for digital game keys, built for the Eneba internship assignment. Visitors can browse a catalog, search, compare seller offers, add items to a cart, "pay" with a test card and receive a digital key.

- **Live app:** https://eneba-marketplace-first-version.vercel.app
- **Backend API:** https://eneba-backend-lxu8.onrender.com/api/products
- **Code:** https://github.com/elmansourielmehd-create/Eneba-marketplace-first-version

> The backend runs on Render's free plan and sleeps when nobody uses it. The first request can take about 50 seconds. Please wait and refresh once.

## How to try it

1. Open the live app and browse the homepage or the Store.
2. Open a game and compare the seller offers.
3. Sign up, add an offer to the cart and go to checkout.
4. Pay with the test card `4242 4242 4242 4242`. The card `4000 0000 0000 0002` shows a declined payment.
5. You receive a digital key, and it appears under "Orders".

## What is built

- **Store:** filters (platform, region, price), sorting, and search by name.
- **Search:** available in the header on every page. It handles partial names and typos using PostgreSQL `pg_trgm` similarity.
- **Homepage:** assembled from separate blocks. The banner, best sellers and deals each load from their own backend endpoint (`/api/home/banners`, `/api/home/best-sellers`, `/api/home/deals`). The frontend contains no hardcoded content. Banner text and pictures are stored in the database and can be changed without touching the code.
- **Product page:** product details plus offers from several sellers, sorted by price, with stock count.
- **Cart and checkout:** cart saved in the browser, simulated payment, keys assigned by the backend.
- **Authentication:** sign up and log in. Passwords are hashed with bcrypt and sessions use signed JWT tokens. Checkout and order history are only for signed-in users.
- **Eneba styling:** purple theme, header, cards and footer in the style of eneba.com.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React + TypeScript (Vite), deployed on Vercel |
| Backend | Go (REST API), deployed on Render |
| Database | PostgreSQL on Neon |

## Design decisions

- **Prices come from the database, never from the browser.** The checkout request only contains offer IDs and quantities. The backend looks up the real prices, so a visitor cannot change them.
- **Checkout is one database transaction.** Keys are marked as sold and the order is saved together, or nothing is saved. Keys are selected with `FOR UPDATE SKIP LOCKED`, so two buyers cannot receive the same key.
- **Sorting is allow-listed.** The visitor's sort choice is matched against a fixed list, and filter values are sent as query parameters, which protects against SQL injection.
- **A broken homepage block does not break the page.** Each block loads on its own and hides itself if its request fails.

## Scope and shortcuts

The brief says scope is open, so I chose depth in the core purchase flow over breadth. These are deliberate shortcuts:

- **Payment is simulated.** Only the two test cards above are recognised. No payment provider and no real money.
- **Seeded data.** 15 products, 4 sellers and generated keys were created with SQL. There is no seller dashboard or admin panel.
- **No email verification or password reset.**
- **Cart is stored in the browser** (localStorage), not in the database.
- **The login token is stored in localStorage.** This is simple, but an httpOnly cookie would be safer in production.
- **CORS allows all origins.** It should be limited to the frontend domain in production.
- **Not built:** search suggestions while typing, pagination in the store (the list is capped at 50), reviews, wishlist, multiple currencies.

## Images, logo and AI disclosure

- **Game covers** are the property of their respective owners and are used for demo purposes only.
- **Banner pictures** were generated with AI (Gemini).
- **The logo and design** are a stylized imitation made for this assignment. This project is not affiliated with Eneba.
- **AI use:** I had no previous experience with Go, PHP or deployment, so I built this step by step with Claude (chat) and Claude Code. including the Go backend, the React frontend and I wrote the SQL commands by the help of claude. I created and managed the Neon database, ran and verified every SQL change, deployed to Render and Vercel, tested each step, fixed setup problems, chose the scope, prepared the cover images and banners, and reset the database password after I accidentally exposed it. The AI conversation logs are included with my submission.
- **Security note:** during development I accidentally pasted a database connection string into the chat. I reset the database password right away, and the old one no longer works. Secrets are kept in a `.env` file that is not uploaded to GitHub.

## Run it locally

1. Create a PostgreSQL database and a `backend/.env` file:
   ```
   DATABASE_URL=your-postgres-connection-string
   PORT=8080
   JWT_SECRET=any-long-random-text
   ```
2. Backend: `cd backend`, then `go run .`
3. Frontend: `cd frontend`, then `npm install` and `npm run dev`
4. Open http://localhost:5173
