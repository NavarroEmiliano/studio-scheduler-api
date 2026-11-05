# Studio Scheduler API

Backend for a fitness business management application, initially developed for a Pilates studio.

Built with **NestJS**, **TypeScript**, **TypeORM**, and **PostgreSQL**.

## Requirements

- Node.js (project currently developed with Node.js 24)
- pnpm
- Docker and Docker Compose

## Installation

```bash
pnpm install
```

Copy the environment templates and replace `change_me` with your own local passwords:

```bash
cp .env.example .env
cp .env.test.example .env.test
```

The example files are committed to Git; `.env` and `.env.test` must **not** be committed.

## Environment variables

### Development — `.env`

```dotenv
NODE_ENV=development
PORT=3000

# PostgreSQL container initialization (Docker Compose)
POSTGRES_USER=postgres_dev
POSTGRES_PASSWORD=change_me
POSTGRES_DB=studio_scheduler_dev_db

# TypeORM connection from the host machine
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres_dev
DB_PASSWORD=change_me
DB_NAME=studio_scheduler_dev_db
```

### Testing — `.env.test`

```dotenv
# PostgreSQL container initialization (Docker Compose)
POSTGRES_USER=postgres_test
POSTGRES_PASSWORD=change_me
POSTGRES_DB=studio_scheduler_test_db

# TypeORM connection from the host machine
DB_HOST=localhost
DB_PORT=5433
DB_USER=postgres_test
DB_PASSWORD=change_me
DB_NAME=studio_scheduler_test_db
```

`POSTGRES_*` variables initialize the Docker containers. `DB_*` variables configure the NestJS/TypeORM connection. Each database's `POSTGRES_PASSWORD` and `DB_PASSWORD` must match.

`NODE_ENV` must explicitly be `development`, `test`, or `production`. Development reads its database connection from `.env`, test reads it from `.env.test`, and production reads it only from the process environment. Local database variables are intentionally read from the selected file so inherited shell variables cannot mix DEV and TEST settings. The test scripts force `NODE_ENV=test`; migration commands require selecting the environment as shown below.

## Local PostgreSQL

Two independent PostgreSQL services are defined in Docker Compose:

| Environment | Service | Host port | Database | Persistence |
| --- | --- | ---: | --- | --- |
| Development | `db` | `5432` | `studio_scheduler_dev_db` | Docker volume |
| Testing | `db_test` | `5433` | `studio_scheduler_test_db` | No persistent volume |

Start both databases:

```bash
docker compose up -d
```

Check container health:

```bash
docker compose ps
```

Both services should report `healthy` once initialized.

View logs:

```bash
docker compose logs -f db
docker compose logs -f db_test
```

Restart development PostgreSQL:

```bash
docker compose restart db
```

Stop both containers:

```bash
docker compose down
```

`docker compose down` preserves the development database's named volume. **Warning:** `docker compose down -v` removes Compose-managed volumes, including persisted database data.

## Run the backend

With PostgreSQL running:

```bash
pnpm start:dev
```

By default, the API listens at `http://localhost:3000`.

The application reads `.env` in development. Its TypeORM integration uses `ConfigModule`/`ConfigService` with `synchronize: false` and `migrationsRun: false`: schema changes are **not applied automatically** when the API starts.

## TypeORM migrations

Migration files are versioned in `src/migrations/`. TypeScript compilation produces JavaScript files in `dist/migrations/`. The TypeORM CLI uses the compiled DataSource at `dist/config/data-source.js` (`-d` selects the DataSource, **not** the migrations directory).

The same migration files apply to development, testing, staging, and production databases; each database maintains its own migration history.

### Commands

| Command | Purpose |
| --- | --- |
| `pnpm migration:create` | Create a blank migration (`src/migrations/SchemaUpdate` with a timestamp) |
| `pnpm migration:generate` | Generate a migration from entity/schema differences |
| `pnpm migration:show` | List applied (`[X]`) and pending (`[ ]`) migrations |
| `pnpm migration:run` | Apply pending migrations |
| `pnpm migration:revert` | Revert the most recently applied migration |

The current `show`, `generate`, `run`, and `revert` scripts run `pnpm build` before invoking TypeORM with `-d ./dist/config/data-source.js`. `migration:create` does not need the DataSource or a database connection.

`migration:generate` needs entities registered in the DataSource. If there are no entity/schema differences, it may generate no file. Use `migration:create` to author a migration manually.

### Select development or test

These examples use **Git Bash**, which supports inline environment variables:

```bash
# Development
NODE_ENV=development pnpm migration:show

# Test
NODE_ENV=test pnpm migration:show
```

For PowerShell, use `$env:NODE_ENV = 'test'` before running the command (and reset it when finished).

**Safety:** Before `migration:run` or `migration:revert`, verify the selected database. TEST must target `localhost:5433` / `studio_scheduler_test_db`, and DEV must target `localhost:5432` / `studio_scheduler_dev_db`. Configuration fails if both local files identify the same host, port, and database.

### Apply migrations to a fresh database

1. Start PostgreSQL with `docker compose up -d`.
2. Choose the intended environment and verify its connection settings.
3. Run `NODE_ENV=test pnpm migration:show` to inspect pending migrations (substitute `development` as needed).
4. Run `NODE_ENV=test pnpm migration:run` to apply pending migrations.
5. Run `NODE_ENV=test pnpm migration:show` again to verify the result.

Re-running `migration:run` does not reapply migrations already recorded in the selected database's migration history.

### Manual migration behavior

A migration's `up()` applies a schema change; `down()` reverses it. Use `migration:revert` only when rollback is safe for the data involved. Migrations are executed explicitly, not on application startup.

**Deployment note:** production must obtain credentials from the deployment environment or a secrets manager; local `.env` files are not read when `NODE_ENV=production`. Execute reviewed, compiled migrations through a controlled deployment step.

## Access PostgreSQL

Development:

```bash
docker compose exec db psql -U postgres_dev -d studio_scheduler_dev_db
```

Testing:

```bash
docker compose exec db_test psql -U postgres_test -d studio_scheduler_test_db
```

To inspect whether the temporary migration test table exists, run the following **inside `psql`**:

```sql
SELECT to_regclass('public.migration_test');
```

A `NULL` result means the table does not exist in the connected database.

## Verify development data persistence

In the **development** database only, create a temporary test table:

```sql
CREATE TABLE persistence_test (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

INSERT INTO persistence_test (name) VALUES ('persistence test');
SELECT * FROM persistence_test;
```

Restart the containers:

```bash
docker compose down
docker compose up -d
```

Verify the record remains:

```bash
docker compose exec db psql -U postgres_dev -d studio_scheduler_dev_db -c "SELECT * FROM persistence_test;"
```

After verifying, remove the demonstration table from development if it is no longer needed.

## Quality checks

```bash
pnpm build
pnpm lint
pnpm test
```

End-to-end/integration test infrastructure with Jest and Supertest will be completed in a later ticket. The temporary reversible migration test is part of S0-03; the first business entity will be introduced in S0-04.
