"use strict";

const { Pool } = require("pg");

// Single connection pool, configured from DATABASE_URL.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Ensure the schema exists. Safe to run on every boot; retries while the
// database container is still coming up (api may start before db is ready).
async function init({ retries = 10, delayMs = 1500 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS contacts (
          id         SERIAL PRIMARY KEY,
          name       TEXT        NOT NULL,
          email      TEXT        NOT NULL UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      return;
    } catch (err) {
      if (attempt === retries) throw err;
      console.warn(
        `db: schema init failed (attempt ${attempt}/${retries}): ${err.message}. Retrying in ${delayMs}ms...`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

function query(text, params) {
  return pool.query(text, params);
}

module.exports = { pool, query, init };
