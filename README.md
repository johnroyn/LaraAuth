# Full-Stack User Authentication System

![Laravel](https://img.shields.io/badge/Laravel-11.x-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.2%2B-777BB4?style=flat-square&logo=php&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Sanctum](https://img.shields.io/badge/Laravel_Sanctum-Token_Auth-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-Build_Tool-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-HTTP_Client-5A29E4?style=flat-square&logo=axios&logoColor=white)

A complete, decoupled full-stack user authentication system with a **Laravel** REST API backend (SQLite + Sanctum personal access tokens) and a **React** (Vite + Tailwind CSS) single-page frontend.

---

## Repository Structure

```text
/
├── README.md                 # Project documentation (this file)
├── .gitignore                # Root gitignore
├── backend/                  # Standalone Laravel API project
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/  # AuthController
│   │   │   ├── Middleware/   # ForceJsonResponse
│   │   │   ├── Requests/     # RegisterRequest, LoginRequest
│   │   │   └── Resources/    # UserResource
│   │   ├── Models/           # User (HasApiTokens)
│   │   └── Providers/
│   ├── bootstrap/
│   ├── config/               # cors.php, sanctum.php, database.php, auth.php
│   ├── database/migrations/  # users, personal_access_tokens, etc.
│   ├── routes/api.php        # API route definitions
│   ├── .env.example
│   └── composer.json
└── frontend/                 # Standalone React + Vite + Tailwind CSS SPA
    ├── src/
    │   ├── api/              # Axios instance with interceptors
    │   ├── context/          # AuthContext (global auth state)
    │   ├── components/       # ProtectedRoute, GuestRoute, LoadingSpinner
    │   └── pages/            # Login, Register, Dashboard
    ├── .env.example
    ├── package.json
    └── vite.config.js
```

---

## Tech Stack

| Layer      | Technology                                      |
|------------|--------------------------------------------------|
| Backend    | Laravel 11, PHP 8.2+, Laravel Sanctum            |
| Database   | SQLite                                           |
| Frontend   | React 18, Vite, Tailwind CSS 4, React Router DOM |
| HTTP Client| Axios (with request/response interceptors)        |
| Auth       | Stateless Bearer tokens (Sanctum Personal Access Tokens) |

---

## Prerequisites

- **Backend:** PHP >= 8.2, Composer, SQLite3 extension enabled
- **Frontend:** Node.js >= 18, npm

---

## Backend Setup (`/backend`)

### 1. Install dependencies

```bash
cd backend
composer install
```

### 2. Environment configuration

```bash
cp .env.example .env
```

The default `.env.example` is pre-configured for SQLite:

```env
DB_CONNECTION=sqlite
```

Ensure the SQLite database file exists (Composer post-install scripts may create it automatically):

```bash
# Linux/macOS
touch database/database.sqlite

# Windows (PowerShell)
New-Item -ItemType File -Path database/database.sqlite -Force
```

### 3. Generate application key

```bash
php artisan key:generate
```

### 4. Run database migrations

```bash
php artisan migrate
```

This creates the `users`, `password_reset_tokens`, `sessions`, and `personal_access_tokens` tables.

### 5. Start the development server

```bash
php artisan serve
```

The API will be available at **http://127.0.0.1:8000**.

> **CORS:** Configured in `config/cors.php` to allow requests from `http://localhost:5173` with methods `GET, POST, PUT, DELETE, OPTIONS` and headers `Content-Type, Authorization, Accept`.

---

## Frontend Setup (`/frontend`)

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Environment configuration

```bash
cp .env.example .env
```

Default `.env` value:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Update this if your Laravel backend runs on a different host or port.

### 3. Start the development server

```bash
npm run dev
```

The React app will be available at **http://localhost:5173**.

### 4. Build for production

```bash
npm run build
npm run preview
```

---

## API Endpoint Reference

**Base URL:** `http://127.0.0.1:8000`

All `/api/*` responses are JSON. Validation failures return `422 Unprocessable Entity` with an `errors` object. Unauthenticated access to protected routes returns `401 Unauthorized`.

| Method | Endpoint        | Auth Required | Request Payload                                                                 | Success Response |
|--------|-----------------|:-------------:|----------------------------------------------------------------------------------|------------------|
| POST   | `/api/register` | No            | `{ "name": "string (required, max:255)", "email": "string (required, email, unique)", "password": "string (required, min:8)", "password_confirmation": "string (required, must match password)" }` | `201 Created` — `{ "message": "Registration successful.", "user": { "id", "name", "email", "created_at", "updated_at" }, "token": "<sanctum_token>" }` |
| POST   | `/api/login`    | No            | `{ "email": "string (required, email)", "password": "string (required)" }`       | `200 OK` — `{ "message": "Login successful.", "user": { "id", "name", "email", "created_at", "updated_at" }, "token": "<sanctum_token>" }` |
| GET    | `/api/user`     | Yes (Bearer)  | —                                                                                | `200 OK` — `{ "user": { "id", "name", "email", "created_at", "updated_at" } }` |
| POST   | `/api/logout`   | Yes (Bearer)  | —                                                                                | `200 OK` — `{ "message": "Logged out successfully" }` |

### Error Responses

| Status | Scenario                  | Example Response |
|--------|---------------------------|------------------|
| 401    | Invalid login credentials | `{ "message": "Invalid credentials" }` |
| 401    | Missing/invalid token     | `{ "message": "Unauthenticated." }` |
| 422    | Validation failure        | `{ "message": "The email field is required. (and 1 more error)", "errors": { "email": ["Email address is required."] } }` |

### Authentication Header

For protected endpoints, include the Sanctum token in the `Authorization` header:

```http
Authorization: Bearer <your_token_here>
Accept: application/json
Content-Type: application/json
```

---

## Example API Usage (cURL)

### Register

```bash
curl -X POST http://127.0.0.1:8000/api/register \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "password123",
    "password_confirmation": "password123"
  }'
```

### Login

```bash
curl -X POST http://127.0.0.1:8000/api/login \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jane@example.com",
    "password": "password123"
  }'
```

### Get Authenticated User

```bash
curl -X GET http://127.0.0.1:8000/api/user \
  -H "Accept: application/json" \
  -H "Authorization: Bearer <your_token_here>"
```

### Logout

```bash
curl -X POST http://127.0.0.1:8000/api/logout \
  -H "Accept: application/json" \
  -H "Authorization: Bearer <your_token_here>"
```

---

## Frontend Features

- **Axios API client** with request interceptor (auto-attaches `Authorization: Bearer <token>`) and response interceptor (clears auth state and redirects to `/login` on `401`)
- **Global Auth Context** (`AuthContext`) managing `user`, `token`, `loading`, `login()`, `register()`, and `logout()`
- **Session hydration on mount:** if a token exists in `localStorage`, the app calls `GET /api/user` to verify and hydrate the session before rendering protected routes
- **Route guards:**
  - `ProtectedRoute` — blocks unauthenticated users (with loading spinner during verification) and redirects to `/login`
  - `GuestRoute` — redirects authenticated users away from `/login` and `/register` to `/dashboard`
- **Pages:**
  - `/register` — Full Name, Email, Password, Confirm Password with field-level Laravel validation error display
  - `/login` — Email, Password with error alert banner for invalid credentials and link to register
  - `/dashboard` — Navbar with logout, Account Information card (Name, Email, Account ID, Member Since), and "Verify Session / Refresh Profile" button for live protected API calls

---

## Publishing to GitHub

Initialize the repository and push to GitHub:

```bash
# From the repository root
git init
git add .
git commit -m "Initial commit: Laravel Sanctum API + React auth frontend"

# Add your GitHub remote (replace with your repository URL)
git remote add origin https://github.com/<your-username>/<your-repo-name>.git

# Push to the main branch
git branch -M main
git push -u origin main
```

> **Note:** The root `.gitignore` is configured to exclude sensitive and generated files such as `/backend/vendor`, `/backend/.env`, `/backend/database/database.sqlite`, and `/frontend/node_modules`.

---

## License

This project is open-sourced for educational and demonstration purposes.
