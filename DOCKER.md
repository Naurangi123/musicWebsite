# Running with Docker

Install Docker Desktop and start it, then run from this directory:

```sh
docker compose up --build -d
```

Open http://localhost:3000. The API and Django admin are at http://localhost:8000 and http://localhost:8000/admin/. Migrations run automatically at startup. Create an admin account with `docker compose exec web python manage.py createsuperuser`.

PostgreSQL data and uploaded media persist in named Docker volumes. `docker compose down` stops the services without deleting those volumes. To configure local values, copy `.env.example` to `.env` and edit it before starting. If the database volume already exists, changing its password in `.env` does not change the existing database password.

The defaults are for local development. For a hosted deployment, set a unique secret and database password, configure hosts and HTTPS, and update the client API URL and CORS settings for the public address. The client API URL is embedded at build time, so rebuild the client after changing it.
