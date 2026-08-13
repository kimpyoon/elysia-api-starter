# Elysia API Starter

Mobile/third-party API template with short-lived JWT access tokens, transactional refresh-token rotation, user scopes, API clients and hashed API keys, PostgreSQL, Drizzle, OpenAPI, and Docker.

## Local development

```sh
bun install
cp .env.example .env
# Set POSTGRES_PASSWORD and use the same value in DATABASE_URL.
# Fill JWT_SECRET with a random value of at least 32 characters.
docker compose up -d postgres
bun run dev
```

The local Bun process connects to the Compose PostgreSQL service at `localhost:5433`. To run the API in Compose as well, use `docker compose up --build`; Compose connects the API container to `postgres:5432` internally.

Startup applies committed Drizzle migrations before listening. The service is available on `http://localhost:3001`, OpenAPI on `/openapi`, liveness on `/api/v1/health`, and database readiness on `/api/v1/health/ready`.

## Initialize the administrator

There is no public registration or built-in account. Set the password without putting it in command history, then run:

```powershell
$env:BOOTSTRAP_ADMIN_PASSWORD = Read-Host -AsSecureString | ConvertFrom-SecureString -AsPlainText
bun run bootstrap-admin --email admin@example.com
Remove-Item Env:BOOTSTRAP_ADMIN_PASSWORD
```

The command is idempotent and grants `profile:read`, `clients:read`, `clients:write`, and `keys:manage`. It keeps an existing password unless `--reset-password` is supplied; resetting also revokes every refresh token for that user. Existing access JWTs remain valid until their short expiry.

## User JWT flow

Use `POST /api/v1/auth/login`, rotate with `POST /api/v1/auth/refresh`, and revoke with `POST /api/v1/auth/logout`. Send access tokens as `Authorization: Bearer <token>`. `/api/v1/profile` demonstrates `profile:read` enforcement.

## API clients and keys

With an administrator JWT, clients and keys are owned by the authenticated user and cannot be managed by another administrator:

1. `POST /api/v1/api-keys/clients` with `{ "name": "Partner", "scopes": ["client:read"] }`.
2. `POST /api/v1/api-keys` with the returned `clientId`.
3. Store the returned `apiKey` immediately; plaintext is returned once and PostgreSQL stores only its SHA-256 digest.
4. Authenticate using `Authorization: ApiKey <key>` against `/api/v1/api-keys/client-info`.
5. Revoke with `DELETE /api/v1/api-keys/:id?clientId=<clientId>` using an administrator JWT.

### Upgrade note

Migration `0007_worthless_zemo.sql` adds mandatory client ownership. Existing clients created before ownership existed cannot be assigned safely, so this migration deletes them and cascades to their API keys and scopes. Schedule the upgrade as a credential rotation: record affected integrations, apply the migration, recreate each client under its intended owner, and distribute new keys.

## Docker Compose

Set `POSTGRES_PASSWORD` and a random `JWT_SECRET` of at least 32 characters in `.env`, then run `docker compose up --build`. Compose constructs the container-internal database URL from `POSTGRES_PASSWORD`.

## Verification

```sh
bun test
bun run typecheck
bun run db:check
bun run test:integration
```

`test:integration` truncates test tables and therefore fails unless `ALLOW_DESTRUCTIVE_TEST_DB=1` is set and `DATABASE_URL` points to PostgreSQL on `localhost` or `127.0.0.1` with a database name ending in `_test`.
