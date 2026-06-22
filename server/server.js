"use strict";

const path = require("path");
const express = require("express");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// --- Validation helpers -----------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns { name, email } trimmed, or an error message string.
function validateContact(body) {
  if (typeof body !== "object" || body === null) {
    return { error: "Request body must be a JSON object." };
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!name) return { error: "Name is required." };
  if (!email) return { error: "Email is required." };
  if (!EMAIL_RE.test(email)) return { error: "Email is not a valid address." };

  return { value: { name, email } };
}

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Postgres unique-violation error code.
function isUniqueViolation(err) {
  return err && err.code === "23505";
}

// --- REST API ----------------------------------------------------------------

const api = express.Router();

// List all contacts, sorted by name.
api.get("/contacts", async (_req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT id, name, email, created_at FROM contacts ORDER BY name ASC, id ASC"
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Create a contact.
api.post("/contacts", async (req, res, next) => {
  const { value, error } = validateContact(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const { rows } = await db.query(
      "INSERT INTO contacts (name, email) VALUES ($1, $2) RETURNING id, name, email, created_at",
      [value.name, value.email]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: "A contact with that email already exists." });
    }
    next(err);
  }
});

// Update a contact.
api.put("/contacts/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid contact id." });

  const { value, error } = validateContact(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const { rows } = await db.query(
      "UPDATE contacts SET name = $1, email = $2 WHERE id = $3 RETURNING id, name, email, created_at",
      [value.name, value.email, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Contact not found." });
    res.json(rows[0]);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: "A contact with that email already exists." });
    }
    next(err);
  }
});

// Delete a contact.
api.delete("/contacts/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid contact id." });
  try {
    const { rowCount } = await db.query("DELETE FROM contacts WHERE id = $1", [id]);
    if (rowCount === 0) return res.status(404).json({ error: "Contact not found." });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

app.use("/api", api);

// --- Static frontend (same origin, no CORS) ----------------------------------
// The frontend is a single index.html. We serve only that file (rather than a
// whole directory) so nothing else in the tree is exposed. Location is
// overridable via INDEX_HTML for the container, defaulting to the repo root.
const indexHtml = process.env.INDEX_HTML || path.join(__dirname, "..", "index.html");
app.get("/", (_req, res) => res.sendFile(indexHtml));

// --- Error handler -----------------------------------------------------------

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error." });
});

// --- Boot --------------------------------------------------------------------

db.init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Contact Manager API listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialise database:", err);
    process.exit(1);
  });
