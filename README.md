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
cp .env.development.example .env.development
cp .env.test.example .env.test
cp .env.example .env
```

The example files are committed to Git; `.env.development`, `.env.test`, and `.env` must **not** be committed.

## Environment variables

### Development — `.env.development`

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
NODE_ENV=test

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

### Production — `.env`

```dotenv
NODE_ENV=production
PORT=3000

DB_HOST=production_host
DB_PORT=5432
DB_USER=production_user
DB_PASSWORD=change_me
DB_NAME=studio_scheduler_prod_db
```

`POSTGRES_*` variables initialize the Docker containers. `DB_*` variables configure the NestJS/TypeORM connection. Each database's `POSTGRES_PASSWORD` and `DB_PASSWORD` must match. The TypeORM configuration loads `.env.development` in development, `.env.test` in test, and `.env` in production.

## Local PostgreSQL

Two independent PostgreSQL services are defined in Docker Compose:

| Environment | Service   | Host port | Database                   | Persistence          |
| ----------- | --------- | --------: | -------------------------- | -------------------- |
| Development | `db`      |    `5432` | `studio_scheduler_dev_db`  | Docker volume        |
| Testing     | `db_test` |    `5433` | `studio_scheduler_test_db` | No persistent volume |

Start the development database:

```bash
docker compose up -d
```

The test database belongs to the `test` Compose profile. The `pretest` and `posttest` scripts start and remove it when running `pnpm test`. It is not started by the regular `docker compose up -d` command.

Check container health:

```bash
docker compose ps
```

The development service should report `healthy` once initialized.

View logs:

```bash
docker compose logs -f db
```

Restart development PostgreSQL:

```bash
docker compose restart db
```

Stop the development container:

```bash
docker compose down
```

`docker compose down` preserves the development database's named volume. **Warning:** `docker compose down -v` removes Compose-managed volumes, including persisted database data.

To work with the test database manually (for example, while checking migrations), start and remove it explicitly:

```bash
docker compose --profile test up -d --wait db_test
docker compose --profile test rm --stop --force db_test
```

## Run the backend

With PostgreSQL running:

```bash
pnpm start:dev
```

By default, the API listens at `http://localhost:3000`.

The application reads `.env.development` in development. Nest and the TypeORM CLI share the configuration from `src/config/typeorm.config.ts`. It uses `synchronize: false`, so schema changes are **not applied automatically** when the API starts.

## TypeORM migrations

Migration files are versioned in `src/migrations/`. TypeScript compilation produces JavaScript files in `dist/migrations/`. The TypeORM CLI uses the compiled DataSource at `dist/config/typeorm.config.js` (`-d` selects the DataSource, **not** the migrations directory).

The same migration files apply to development, testing, staging, and production databases; each database maintains its own migration history.

### Commands

| Command                                   | Purpose                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm migration:create`                   | Create a blank migration (`src/migrations/SchemaUpdate` with a timestamp) |
| `pnpm migration:generate`                 | Generate a migration using the development database                       |
| `pnpm migration:show:{dev\|test\|prod}`   | List applied (`[X]`) and pending (`[ ]`) migrations                       |
| `pnpm migration:run:{dev\|test\|prod}`    | Apply pending migrations                                                  |
| `pnpm migration:revert:{dev\|test\|prod}` | Revert the most recently applied migration                                |

The environment-specific scripts build the project and invoke TypeORM with `-d ./dist/config/typeorm.config.js`. `dev` loads `.env.development`, `test` loads `.env.test`, and `prod` loads `.env`. `migration:create` does not need the DataSource or a database connection.

`migration:generate` compares the entities with the development database. If there are no schema differences, it may generate no file. Use `migration:create` to author a migration manually.

### Select an environment

The environment is part of each command, so the syntax is the same in PowerShell, Git Bash, and other terminals:

```bash
# Development
pnpm migration:show:dev

# Test
pnpm migration:show:test

# Production
pnpm migration:show:prod
```

Before `migration:run` or `migration:revert`, verify that the selected environment points to the correct database.

### Apply migrations to a fresh database

1. Start development PostgreSQL with `docker compose up -d`, or test PostgreSQL with `docker compose --profile test up -d --wait db_test`.
2. Choose the intended environment and verify its connection settings.
3. Run `pnpm migration:show:test` to inspect pending migrations (use the `:dev` or `:prod` suffix for another environment).
4. Run `pnpm migration:run:test` to apply pending migrations.
5. Run `pnpm migration:show:test` again to verify the result.

Re-running `migration:run` does not reapply migrations already recorded in the selected database's migration history.

### Manual migration behavior

A migration's `up()` applies a schema change; `down()` reverses it. Use `migration:revert` only when rollback is safe for the data involved. Migrations are executed explicitly, not on application startup.

**Deployment note:** keep `.env` outside Git and use the deployment platform's secret management when the project is deployed.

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
