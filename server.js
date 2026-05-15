// Load .env into process.env (PORT, SESSION_SECRET).
require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const PORT = Number(process.env.PORT) || 3000;
const sessionSecret = process.env.SESSION_SECRET;

// Signing cookies requires a stable secret; fail fast in production if missing.
if (!sessionSecret) {
  if (process.env.NODE_ENV === "production") {
    console.error("FATAL: SESSION_SECRET is required in production.");
    process.exit(1);
  }
  console.warn(
    "WARN: SESSION_SECRET is not set; using an insecure development default."
  );
}

const app = express();

// In-memory users only — data is lost when the process exits.
const users = new Map();
const demoPassword = "changeme";
users.set("demo", {
  passwordHash: bcrypt.hashSync(demoPassword, 10),
});

// Gate routes that expect an authenticated session.
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
}

// Minimal escaping for interpolated strings in HTML responses.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(title, innerHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  ${innerHtml}
</body>
</html>`;
}

app.use(express.static(path.join(__dirname, "public")));
// Parse POST bodies from login/logout forms.
app.use(express.urlencoded({ extended: false }));

// Session cookie binds the browser to server-side session state.
app.use(
  session({
    secret: sessionSecret || "dev-insecure-change-me",
    resave: false,
    saveUninitialized: false,
    name: "sid",
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  })
);

app.get("/", (req, res) => {
  if (req.session.userId) {
    return res.redirect("/dashboard");
  }
  return res.redirect("/login");
});

app.get("/login", (req, res) => {
  if (req.session.userId) {
    return res.redirect("/dashboard");
  }
  const queryError = req.query.error;
  const err =
    queryError === "1"
      ? '<p class="error" role="alert">Invalid credentials.</p>'
      : "";
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(
    layout(
      "Sign in",
      `<main class="card">
  <h1>Sign in</h1>
  ${err}
  <form method="post" action="/login" class="stack">
    <label>
      Username
      <input name="username" autocomplete="username" required />
    </label>
    <label>
      Password
      <input name="password" type="password" autocomplete="current-password" required />
    </label>
    <button type="submit">Sign in</button>
  </form>
  <p class="muted">Demo user: <code>demo</code> / <code>${escapeHtml(
    demoPassword
  )}</code></p>
</main>`
    )
  );
});

app.post("/login", (req, res) => {
  const username = (req.body.username || "").trim();
  const password = req.body.password || "";
  const user = users.get(username);

  const ok =
    user && typeof user.passwordHash === "string" && bcrypt.compareSync(password, user.passwordHash);

  if (!ok) {
    return res.redirect("/login?error=1");
  }

  req.session.userId = username;
  req.session.displayName = username;
  return res.redirect("/dashboard");
});

app.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("sid");
    res.redirect("/login");
  });
});

app.get("/dashboard", requireAuth, (req, res) => {
  const name = req.session.displayName || req.session.userId;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(
    layout(
      "Dashboard",
      `<main class="card">
  <h1>Dashboard</h1>
  <p>Signed in as <strong>${escapeHtml(name)}</strong>.</p>
  <form method="post" action="/logout">
    <button type="submit" class="secondary">Sign out</button>
  </form>
</main>`
    )
  );
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
});
