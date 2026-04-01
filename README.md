# Finance Dashboard Backend

A RESTful backend API for a Finance Dashboard system built with **Node.js**, **Express**, and **MongoDB**.

---

## Tech Stack

| Layer        | Choice                                |
|--------------|---------------------------------------|
| Runtime      | Node.js 18+                           |
| Framework    | Express 4                             |
| Database     | MongoDB + Mongoose ODM                |
| Auth         | JWT (jsonwebtoken) + bcryptjs         |
| Validation   | express-validator                     |
| Security     | helmet, express-rate-limit            |
| Dev tooling  | nodemon, dotenv                       |

---

## Project Structure

```
finance-backend/
├── server.js                  # Entry point
├── .env.example               # Environment variable template
├── src/
│   ├── app.js                 # Express setup, middleware, routes
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   ├── User.js            # User schema (roles, password hashing)
│   │   └── Record.js          # Financial record schema (soft delete)
│   ├── controllers/
│   │   ├── authController.js      # Register, login, me
│   │   ├── userController.js      # User CRUD (admin)
│   │   ├── recordController.js    # Financial record CRUD
│   │   └── dashboardController.js # Aggregation / analytics
│   ├── middleware/
│   │   ├── authenticate.js    # JWT verification
│   │   ├── authorize.js       # Role-based access control
│   │   ├── validate.js        # express-validator error formatter
│   │   └── errorHandler.js    # Global error handler
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   └── utils/
│       ├── AppError.js        # Custom error class
│       └── seed.js            # DB seeder
```

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI and a strong JWT_SECRET
```

`.env` fields:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/finance_dashboard
JWT_SECRET=change_this_to_something_long_and_random
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

### 3. Seed demo data (optional)
```bash
npm run seed
```
Creates 3 demo users and 60 sample financial records:

| Role     | Email               | Password    |
|----------|---------------------|-------------|
| admin    | admin@demo.com      | admin123    |
| analyst  | analyst@demo.com    | analyst123  |
| viewer   | viewer@demo.com     | viewer123   |

To reset and re-seed: `node src/utils/seed.js --destroy`

### 4. Run the server
```bash
npm run dev     # development (nodemon)
npm start       # production
```

---

## Authentication

All protected routes require a `Bearer` token in the `Authorization` header.

```
Authorization: Bearer <your_jwt_token>
```

Tokens are returned on `/api/auth/register` and `/api/auth/login`.

---

## Role Permissions

| Action                        | viewer | analyst | admin |
|-------------------------------|--------|---------|-------|
| View financial records        | ✅     | ✅      | ✅    |
| Create / update / delete records | ❌  | ❌      | ✅    |
| View dashboard summary        | ✅     | ✅      | ✅    |
| View recent activity          | ✅     | ✅      | ✅    |
| Category totals & trends      | ❌     | ✅      | ✅    |
| Manage users                  | ❌     | ❌      | ✅    |

---

## API Reference

### Auth — `/api/auth`

#### `POST /api/auth/register`
Register a new user.
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123",
  "role": "viewer"        // optional: viewer | analyst | admin (default: viewer)
}
```
**Response 201:**
```json
{
  "success": true,
  "token": "<jwt>",
  "user": { "id": "...", "name": "...", "email": "...", "role": "viewer", "status": "active" }
}
```

---

#### `POST /api/auth/login`
```json
{ "email": "admin@demo.com", "password": "admin123" }
```

---

#### `GET /api/auth/me` 🔒
Returns the currently authenticated user's profile.

---

### Users — `/api/users` 🔒 Admin only

#### `GET /api/users`
List all users with optional filters.

Query params: `role`, `status`, `page`, `limit`

#### `GET /api/users/:id`
Get a specific user by ID.

#### `PATCH /api/users/:id`
Update a user's `name`, `role`, or `status`.
```json
{ "role": "analyst", "status": "inactive" }
```

#### `DELETE /api/users/:id`
Permanently delete a user. Admins cannot delete themselves.

---

### Financial Records — `/api/records` 🔒

#### `GET /api/records` — All roles
List records with pagination and filtering.

Query params:
| Param       | Type   | Description                          |
|-------------|--------|--------------------------------------|
| type        | string | `income` or `expense`                |
| category    | string | e.g. `food`, `salary`                |
| startDate   | date   | ISO 8601 date                        |
| endDate     | date   | ISO 8601 date                        |
| minAmount   | number | Minimum amount                       |
| maxAmount   | number | Maximum amount                       |
| search      | string | Search within notes                  |
| page        | int    | Page number (default: 1)             |
| limit       | int    | Records per page (default: 20, max: 100) |
| sortBy      | string | `date`, `amount`, `createdAt`        |
| sortOrder   | string | `asc` or `desc`                      |

#### `GET /api/records/:id` — All roles
Get a single record by ID.

#### `POST /api/records` 🔒 Admin only
Create a new financial record.
```json
{
  "amount": 5000,
  "type": "income",
  "category": "salary",
  "date": "2024-03-01",
  "notes": "March salary"
}
```

Valid categories: `salary`, `freelance`, `investment`, `rent`, `utilities`, `food`, `transport`, `healthcare`, `entertainment`, `education`, `shopping`, `other`

#### `PATCH /api/records/:id` 🔒 Admin only
Update any field of a record. Only provided fields are updated.

#### `DELETE /api/records/:id` 🔒 Admin only
Soft-deletes the record (sets `isDeleted: true`). The record is excluded from all subsequent queries.

---

### Dashboard — `/api/dashboard` 🔒

#### `GET /api/dashboard/summary` — All roles
Returns totals and net balance.
```json
{
  "success": true,
  "data": {
    "totalIncome": 45000,
    "totalExpenses": 18200,
    "netBalance": 26800,
    "incomeCount": 12,
    "expenseCount": 35,
    "totalTransactions": 47
  }
}
```

#### `GET /api/dashboard/recent?limit=10` — All roles
Returns the most recent N records (max 50).

#### `GET /api/dashboard/category-totals?type=expense` — Analyst + Admin
Category-wise aggregated totals. Optionally filter by `type`.

#### `GET /api/dashboard/monthly-trends?year=2024` — Analyst + Admin
Monthly income, expenses, and net balance for a given year.

#### `GET /api/dashboard/weekly-trends` — Analyst + Admin
Week-by-week totals for the last 12 weeks.

---

## Error Response Format

All errors follow a consistent shape:

```json
{
  "success": false,
  "message": "Human-readable error description",
  "errors": [
    { "field": "email", "message": "Valid email is required" }
  ]
}
```

| Status | Meaning                              |
|--------|--------------------------------------|
| 400    | Bad request / invalid input          |
| 401    | Missing or invalid JWT               |
| 403    | Authenticated but insufficient role  |
| 404    | Resource not found                   |
| 409    | Conflict (e.g. duplicate email)      |
| 422    | Validation error                     |
| 429    | Rate limit exceeded                  |
| 500    | Internal server error                |

---

## Design Decisions & Assumptions

1. **Soft delete on records** — `isDeleted` flag is set to `true` instead of removing the document. A Mongoose pre-find middleware automatically filters these out. Hard deletes use the native collection driver to bypass the middleware.

2. **Role model** — Three roles with clear privilege escalation: `viewer < analyst < admin`. Role checks happen in Express middleware before reaching controllers.

3. **Password security** — Passwords are bcrypt-hashed (salt rounds: 10) before storage. The `password` field is excluded from all queries by default (`select: false`).

4. **Token-based auth** — JWT tokens are stateless (no server-side session store). Expiry is configurable via `JWT_EXPIRES_IN`.

5. **Input validation** — All inputs are validated using `express-validator` chains at the route level, keeping controllers focused on business logic.

6. **Pagination** — All list endpoints support `page` and `limit` query params and return `total`, `pages`, and `page` in the response.

7. **Rate limiting** — 100 requests per 15 minutes per IP on all `/api` routes.

8. **MongoDB indexes** — Compound indexes on `(type, category, date)` and `(createdBy, date)` cover the most common query patterns.

9. **Error handling** — A single global error handler normalises Mongoose `ValidationError`, `CastError`, and duplicate key errors into clean API responses.

10. **No email verification / password reset** — Out of scope for this assignment. The auth flow uses simple registration + login.
