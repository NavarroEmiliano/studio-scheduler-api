# Studio Scheduler API

Backend for a fitness business management application, initially developed for a Pilates studio.

Built with **NestJS**, **TypeScript**, **TypeORM**, and **PostgreSQL**.

## Requirements

- Node.js 26 (CI uses 26.13.0)
- pnpm 12.8.1
- Docker and Docker Compose

## Installation

```bash
pnpm install
```

Copy the environment templates, set your own local passwords, and configure a non-empty development JWT secret:

```bash
cp .env.example .env
cp .env.test.example .env.test
```

Only the example files are committed to Git. Do not commit `.env`, `.env.test`, or actual credentials.

## Environment variables

### Development - `.env`

```dotenv
NODE_ENV=development
PORT=3000

# PostgreSQL - Docker Compose
POSTGRES_USER=postgres_dev
POSTGRES_PASSWORD=change_me
POSTGRES_DB=studio_scheduler_dev_db

# Database connection - NestJS / TypeORM
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres_dev
DB_PASSWORD=change_me
DB_NAME=studio_scheduler_dev_db

JWT_ACCESS_SECRET=replace_with_development_secret
JWT_ISSUER=studio-scheduler-auth-dev
JWT_AUDIENCE=studio-scheduler-api-dev
```

### Testing - `.env.test`

```dotenv
NODE_ENV=test
PORT=3001

# PostgreSQL - Docker Compose
POSTGRES_USER=postgres_test
POSTGRES_PASSWORD=change_me
POSTGRES_DB=studio_scheduler_test_db

# Database connection - NestJS / TypeORM
DB_HOST=127.0.0.1
DB_PORT=5433
DB_USER=postgres_test
DB_PASSWORD=change_me
DB_NAME=studio_scheduler_test_db
DB_SCHEMA=public

# JWT
JWT_ACCESS_SECRET=test-only-secret-not-for-production
JWT_ISSUER=studio-scheduler-auth-test
JWT_AUDIENCE=studio-scheduler-api-test
```

Tests require the isolated PostgreSQL target `127.0.0.1:5433/studio_scheduler_test_db/public`. The test database runner validates this target before starting Docker or executing Jest. Never use development or production credentials for tests.

### Production - environment variables

Set these variables through your deployment platform's environment and secret management. The application does not load an env file in production.

```dotenv
NODE_ENV=production
PORT=3000

DB_HOST=production_host
DB_PORT=5432
DB_USER=production_user
DB_PASSWORD=replace_with_production_password
DB_NAME=studio_scheduler_prod_db
DB_SCHEMA=public

JWT_ACCESS_SECRET=replace_with_production_secret
JWT_ISSUER=studio-scheduler-auth
JWT_AUDIENCE=studio-scheduler-api
```

`POSTGRES_*` variables initialize Docker containers. `DB_*` variables configure the NestJS/TypeORM connection. For local databases, container and application credentials must match. Development loads `.env`, testing loads `.env.test`, and production uses process environment variables. Use distinct JWT secrets for each environment.

## Local PostgreSQL

Two independent PostgreSQL services are defined in Docker Compose:

| Environment | Service   | Host port | Database                   | Persistence          |
| ----------- | --------- | --------: | -------------------------- | -------------------- |
| Development | `db`      |    `5432` | `studio_scheduler_dev_db`  | Docker volume        |
| Testing     | `db_test` |    `5433` | `studio_scheduler_test_db` | Ephemeral volume     |

Start the development database:

```bash
docker compose up -d
```

The test database belongs to the `test` Compose profile, so a regular `docker compose up -d` does not start it. Integration and E2E commands validate the isolated test target, start PostgreSQL, run Jest, and remove the test container and its anonymous volume in cleanup. Unit tests do not start Docker.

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
docker compose --profile test rm --stop --force --volumes db_test
```

The equivalents are `pnpm test:db:up` and `pnpm test:db:down`. PostgreSQL creates an anonymous volume for the test database; the `--volumes` option removes it when the service is removed. Cleanup targets only `db_test`, preserving the named development volume. Production database storage must also be persistent.

Previously detached volumes are not removed by this command. Inspect old volumes with `docker volume ls --filter dangling=true` before deciding which ones are safe to remove. Avoid a project-wide volume cleanup.

## Run the backend

With PostgreSQL running:

```bash
pnpm start:dev
```

By default, the API listens at `http://localhost:3000`.

The application reads `.env` in development. Nest and the TypeORM CLI share the configuration from `src/config/typeorm.config.ts`. It uses `synchronize: false`, so schema changes are **not applied automatically** when the API starts.

## TypeORM migrations

Migration files are versioned in `src/db/migrations/`. TypeScript compilation produces JavaScript files in `dist/db/migrations/`. The TypeORM CLI uses the compiled DataSource at `dist/config/typeorm.datasource.js` (`-d` selects the DataSource, **not** the migrations directory).

The same migration files apply to development, testing, staging, and production databases; each database maintains its own migration history.

### Commands

| Command                                   | Purpose                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm migration:create <name>`             | Create a blank migration in `src/db/migrations/`                           |
| `pnpm migration:generate <name>`           | Generate a migration using the development database                       |
| `pnpm migration:show:{dev\|test\|prod}`   | List applied (`[X]`) and pending (`[ ]`) migrations                       |
| `pnpm migration:run:{dev\|test\|prod}`    | Apply pending migrations                                                  |
| `pnpm migration:revert:{dev\|test\|prod}` | Revert the most recently applied migration                                |

The environment-specific scripts build the project and use the compiled DataSource at `./dist/config/typeorm.datasource.js`. Development loads `.env`, testing loads `.env.test`, and production uses process environment variables. Test run/revert commands validate the database target. `migration:create` does not need the DataSource or a database connection.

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
pnpm lint:check
pnpm typecheck
pnpm build
pnpm test:unit
pnpm test:integration
pnpm test:e2e
```

- Unit tests do not require Docker.
- Integration tests use real PostgreSQL and TypeORM. Database-dependent suites apply migrations as needed.
- E2E tests use NestJS and Supertest with the isolated PostgreSQL test database.
- Integration and E2E suites run serially. Do not run the two commands simultaneously against the shared test container.
- The database runner starts the test service and removes its container and anonymous volume after execution, even if Jest fails.

For example, run one integration suite with verbose output:

```bash
pnpm test:integration --runTestsByPath src/identity/students/student-profile-constraints.integration.spec.ts --verbose
```
