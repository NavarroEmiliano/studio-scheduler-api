# Studio Scheduler API

Backend for the Pilates studio management application.

Built with **NestJS**, **TypeScript**, and **PostgreSQL**.

## Requirements

- Node.js
- pnpm
- Docker
- Docker Compose

## Installation

```bash
pnpm install
```

## Run the backend

```bash
pnpm run start:dev
```

By default:

```text
http://localhost:3000
```

## Local PostgreSQL

The project uses two separate PostgreSQL databases:

| Environment | Service | Port | Database |
|---|---|---:|---|
| Development | `db` | `5432` | `studio_scheduler_dev_db` |
| Testing | `db_test` | `5433` | `studio_scheduler_test_db` |

The development database uses a persistent Docker volume.

The test database is isolated from development.

## Environment variables

### `.env`

```env
PORT=3000

POSTGRES_USER=postgres_dev
POSTGRES_PASSWORD=postgres_dev
POSTGRES_DB=studio_scheduler_dev_db
```

### `.env.test`

```env
POSTGRES_USER=postgres_test
POSTGRES_PASSWORD=postgres_test
POSTGRES_DB=studio_scheduler_test_db
```

These files must not be committed to the repository.

## Docker

Start the databases:

```bash
docker compose up -d
```

Check container status:

```bash
docker compose ps
```

Both services should appear as `healthy`.

Development database logs:

```bash
docker compose logs -f db
```

Test database logs:

```bash
docker compose logs -f db_test
```

Restart the development database:

```bash
docker compose restart db
```

Stop the containers:

```bash
docker compose down
```

`docker compose down` preserves the development database volume.

> `docker compose down -v` also removes Docker volumes and deletes persisted data.

## Access PostgreSQL

### Development

```bash
docker compose exec db psql -U postgres_dev -d studio_scheduler_dev_db
```

### Testing

```bash
docker compose exec db_test psql -U postgres_test -d studio_scheduler_test_db
```

## Verify persistence

Create a test table:

```sql
CREATE TABLE persistence_test (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);
```

Insert a record:

```sql
INSERT INTO persistence_test (name)
VALUES ('persistence test');
```

Verify the record:

```sql
SELECT * FROM persistence_test;
```

Then restart the containers:

```bash
docker compose down
docker compose up -d
```

Check the data again:

```bash
docker compose exec db psql -U postgres_dev -d studio_scheduler_dev_db -c "SELECT * FROM persistence_test;"
```

If the record still exists, the development volume is working correctly.

## Project commands

```bash
pnpm run start:dev
pnpm run build
pnpm run lint
pnpm run test
```

The complete PostgreSQL integration testing setup will be implemented in a later ticket.