# Advanced Contact Manager

A small full-stack contact manager: a single-file `index.html` frontend talking over a
REST API to a Node/Express service backed by PostgreSQL. The whole stack runs with one
Docker Compose command.

## Quick start

```bash
cp .env.example .env          # optional — defaults work out of the box
docker compose up --build     # app at http://localhost:3000
```

Open <http://localhost:3000>. Stop with `docker compose down` (contact data persists in
the `db_data` volume; `docker compose down -v` also wipes the data).

Override `API_PORT` or the `POSTGRES_*` credentials in `.env` if the defaults clash.

## How it works

- **Frontend** — `index.html`: a contact list view with add / edit / delete, vanilla
  HTML/CSS/JS, calling the API via `fetch()`. No build step.
- **API** — `server/` (Express): REST endpoints plus same-origin serving of `index.html`
  (so there's no CORS to configure).
- **Database** — PostgreSQL in a container; the schema is created on startup.

## REST API

A contact is `{ name, email }`; email is unique.

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/api/contacts` | List all contacts (sorted by name) |
| `POST` | `/api/contacts` | Create — `201`, or `400` / `409` (duplicate email) |
| `PUT` | `/api/contacts/:id` | Update — `200`, or `400` / `404` / `409` |
| `DELETE` | `/api/contacts/:id` | Delete — `204`, or `404` |

## Project layout

```
index.html            Frontend (single file)
server/               Express API + Dockerfile + pg pool
docker-compose.yml    db (postgres:16-alpine) + api services
.env.example          Config template
specifications/       Design specs (see SPEC-001)
```

See [`CLAUDE.md`](CLAUDE.md) for the working agreement and contribution rules.
