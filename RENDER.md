# Deploying to Render

Push this repository to GitHub, GitLab, or Bitbucket, then create a Render Blueprint from the repository using `render.yaml`. The Blueprint creates a paid Starter API service, a persistent disk, a paid Postgres database, and a static frontend. Review the resource plans and charges in Render before creating them. The disk keeps new uploads across deploys; the database starts empty and existing local data and uploads are not automatically imported.

During Blueprint setup, provide these values as HTTPS origins, with no trailing slash:

- `EXTRA_CORS_ORIGINS`: the frontend URL, for example `https://your-client.onrender.com`.
- `REACT_APP_API_URL`: the API URL, for example `https://your-api.onrender.com`.

Use the actual Render URLs assigned to your services. If they aren't known during initial setup, enter temporary valid HTTPS URLs, update both variables in the Render dashboard after the services are created, and redeploy the client and API. The frontend URL is embedded during the client build. For a custom API domain, add its hostname to `DJANGO_ALLOWED_HOSTS` and its HTTPS origin to `CSRF_TRUSTED_ORIGINS`; add any custom frontend origin to `EXTRA_CORS_ORIGINS`.

The API runs migrations on startup and uses `/health/` for health checks. Create an administrator using the API service's Render Shell: `python manage.py createsuperuser`.

Uploaded files are publicly accessible under `/media/`, as in the existing app. Django serves them from the persistent disk; this is suitable for a small deployment but is not optimized for high traffic or audio byte-range seeking. Use object storage and a CDN for larger workloads. A persistent disk prevents horizontal scaling and has Render-specific deploy limitations. Existing assets bundled under `static/` are collected at build time.

The database connection uses Render's private network without requiring SSL. The API and database should remain in the same Render region. Back up the database and media disk before making changes to them.
