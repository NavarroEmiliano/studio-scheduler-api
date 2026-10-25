# Studio Scheduler API

Backend de la aplicación de gestión para estudio de Pilates.

Construido con **NestJS**, **TypeScript** y **PostgreSQL**.

## Requisitos

- Node.js
- pnpm
- Docker
- Docker Compose

## Instalación

```bash
pnpm install
```

## Ejecutar backend

```bash
pnpm run start:dev
```

Por defecto:

```text
http://localhost:3000
```

## PostgreSQL local

El proyecto utiliza dos bases PostgreSQL separadas:

| Entorno | Servicio | Puerto | Base |
|---|---|---:|---|
| Desarrollo | `db` | `5432` | `studio_scheduler_dev_db` |
| Testing | `db_test` | `5433` | `studio_scheduler_test_db` |

La base de desarrollo utiliza un volumen persistente.

La base de testing está aislada de desarrollo.

## Variables de entorno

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

Estos archivos no deben subirse al repositorio.

## Docker

Levantar las bases:

```bash
docker compose up -d
```

Verificar estado:

```bash
docker compose ps
```

Ambos servicios deben aparecer como `healthy`.

Ver logs de desarrollo:

```bash
docker compose logs -f db
```

Ver logs de testing:

```bash
docker compose logs -f db_test
```

Reiniciar desarrollo:

```bash
docker compose restart db
```

Detener los contenedores:

```bash
docker compose down
```

`docker compose down` conserva los datos de desarrollo.

> `docker compose down -v` también elimina los volúmenes y borra los datos persistidos.

## Acceder a PostgreSQL

### Desarrollo

```bash
docker compose exec db psql -U postgres_dev -d studio_scheduler_dev_db
```

### Testing

```bash
docker compose exec db_test psql -U postgres_test -d studio_scheduler_test_db
```

## Verificar persistencia

Crear una tabla de prueba:

```sql
CREATE TABLE persistence_test (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);
```

Insertar un dato:

```sql
INSERT INTO persistence_test (name)
VALUES ('prueba persistencia');
```

Verificar:

```sql
SELECT * FROM persistence_test;
```

Después:

```bash
docker compose down
docker compose up -d
```

Volver a consultar:

```bash
docker compose exec db psql -U postgres_dev -d studio_scheduler_dev_db -c "SELECT * FROM persistence_test;"
```

Si el registro continúa existiendo, el volumen de desarrollo está funcionando correctamente.

## Comandos del proyecto

```bash
pnpm run start:dev
pnpm run build
pnpm run lint
pnpm run test
```

La configuración completa de tests de integración con PostgreSQL se realizará en un ticket posterior.