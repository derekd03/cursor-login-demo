# cursor-login-demo

Minimal **Express** app with session-based login, static assets under `public/`, and in-memory demo users (`package.json` name: `express-basic-login`).

## How this project was set up

1. Initialize a Node project and install runtime deps (`express`, `express-session`, `bcryptjs`, `dotenv`) plus `nodemon` for reload during development (`package.json`).

2. Add `server.js` (routes, session middleware, bcrypt-backed login) and static files/CSS in `public/`.

3. Copy environment template: **`cp .env.example .env`** (or `.env.example` → `.env` on Windows), then set a long random **`SESSION_SECRET`** (required in production; development falls back to a weak default if unset).

Optional: open the folder in a **Dev Container** (`.devcontainer/` runs `npm install` on create and forwards port **3000**).

## How to run it

| Command        | Purpose                           |
|----------------|-----------------------------------|
| `npm install`  | Install dependencies (first run)  |
| `npm start`    | Run with `node server.js`         |
| `npm run dev`  | Run with `nodemon` (auto-restart) |

Default URL: **http://localhost:3000** (`PORT` in `.env` overrides this).

Demo sign-in is defined in `server.js` (username **`demo`** with the password set there). Change that password before exposing the app anywhere non-local.
