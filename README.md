# Inventory Management System (MERN)

A full-stack inventory management app built with:

- MongoDB
- Express.js + Node.js
- React (Vite)
- Custom responsive UI (no component library)

## Features

- Inventory CRUD (create, read, update, delete)
- Search, category filtering, low-stock filtering
- Sort by newest, quantity, price, or name
- Dashboard stats:
  - Total products
  - Low stock items
  - Total units
  - Total inventory value
- Reorder status auto-calculated from quantity and reorder level
- Responsive, polished UI with modal forms and gradient dashboard cards

## Project Structure

```txt
Inventory Management System/
  client/    # React frontend
  server/    # Express API + MongoDB models
```

## Setup

1. Install dependencies:

```bash
npm run install:all
```

2. Configure environment variables:

- Copy `server/.env.example` to `server/.env`
- Update `MONGO_URI` if needed

3. Run both frontend and backend:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`, backend at `http://localhost:5000`.

## API Endpoints

- `GET /api/items` - list items (supports filters via query)
- `GET /api/items/stats` - inventory summary stats
- `GET /api/items/:id` - fetch one item
- `POST /api/items` - create item
- `PUT /api/items/:id` - update item
- `DELETE /api/items/:id` - delete item
