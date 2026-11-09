# BASE-01 - Inventario base y compatibilidad

Fecha de relevamiento: 2026-11-09

Este documento es la fuente compartida de la línea base técnica. Debe mantenerse idéntico en `studio-scheduler-web/docs/planning/baseline.md` y `studio-scheduler-api/docs/planning/baseline.md`.

## Objetivo y límites

La línea base registra qué existe, qué versiones forman una combinación compatible y qué se reutiliza. No crea funcionalidad de negocio, no reorganiza los repositorios y no migra datos. La rama prevista por el ticket es `chore/base-01-inventariar-base-y-fijar-compatibilidad`.

## Inventario de repositorios

| Área | Repositorio / ubicación | Estado relevado | Decisión |
| --- | --- | --- | --- |
| Frontend | `studio-scheduler-web` / `NavarroEmiliano/studio-scheduler-web` | Repositorio Git independiente. Next.js App Router, React, TypeScript, Tailwind CSS y pnpm. La UI conserva todavía el contenido inicial de `create-next-app`. HEAD relevado: `aaa33ad43662d3df05bd0017f5e649e465b709f5`. | Reutilizar la estructura y configuración existentes; evolucionar la UI por tickets, sin recrear el repositorio. |
| Backend | `studio-scheduler-api` / `NavarroEmiliano/studio-scheduler-api` | Repositorio Git independiente. NestJS ESM, TypeORM, PostgreSQL, migraciones, módulos de usuarios/credenciales/autenticación y pruebas Jest. HEAD relevado: `652c7fc921b779df24ad55748a4b84183322ff39`. Al relevarlo había cambios locales de autenticación aún no confirmados. | Reutilizar módulos, configuración, migraciones y pruebas; mantener `synchronize: false` y no interferir con el trabajo local en curso. |
| Worker | No existe un repositorio, paquete o proceso worker. | No implementado. | No crearlo en BASE-01; definirlo sólo cuando una necesidad funcional lo requiera. |
| Infraestructura | `studio-scheduler-api/compose.yml` y plantillas `.env*.example`. | PostgreSQL de desarrollo persistente y PostgreSQL de pruebas efímero mediante perfiles de Docker Compose. No hay repositorio de infraestructura ni despliegue productivo versionado. | Reutilizar Compose para desarrollo/pruebas; tratar despliegue, secretos y observabilidad en tareas posteriores. |

Los dos repositorios contienen su propio directorio `.git` y sus remotos originales. Esta tarea agrega documentación dentro de cada uno: no mueve archivos entre historiales, no combina repositorios y no reescribe commits.

## Matriz de versiones y compatibilidad

Las versiones “actuales” son las resueltas por los lockfiles y paquetes instalados al momento del relevamiento. La columna “elegida” fija la combinación de referencia; no implica actualizar dependencias dentro de BASE-01.

| Componente | Estado actual | Versión elegida | Compatibilidad y decisión |
| --- | --- | --- | --- |
| Node.js | `24.15.0` en el entorno relevado; ninguno de los repositorios lo fija en un archivo de runtime. | `24.15.0` | Compatible: Next 16 exige `>=20.9.0`; Nest 12 puede ejecutarse desde Node 20.19 y sus schematics admiten la línea 24 desde 24.15; TypeORM 1.1.2 exige `^20.19.0`, `^22.13.0` o `>=24.11.0`. Usar la misma versión en desarrollo, CI y producción. |
| pnpm | Frontend declara `pnpm@12.8.1`; backend no declara package manager. El ejecutable local relevado informa `12.15.0`. Ambos lockfiles usan formato `9.0`. | `12.8.1` | Adoptar el pin ya versionado por frontend también en backend en una tarea de configuración. Hasta entonces, instalar con lockfile congelado y no regenerarlo con otra versión sin revisar el diff. |
| Next.js | `16.4.2`, exacto en `package.json` y lockfile. | `16.4.2` | Compatible con Node 24.15.0, React 19.3.0 y TypeScript 5.9.3. Reutilizar sin migración. |
| React / React DOM | `19.3.0`, exacto en frontend. | `19.3.0` | Está dentro del peer range de Next 16.4.2 (`^18.2.0` o `^19.0.0`). Reutilizar. |
| NestJS runtime | El HEAD relevado declara Nest 11; la copia de trabajo en migración resuelve `@nestjs/common`, `core` y `platform-express` en `12.3.3`. | `12.3.3` | Compatible con Node 24.15.0 y con los adaptadores Nest del mismo major. Completar la migración en su rama funcional, mantener todos los paquetes `@nestjs/*` compatibles con major 12 y luego convertir los rangos a versiones exactas. BASE-01 no incorpora esa migración. |
| Integración Nest / TypeORM | `@nestjs/typeorm` `12.0.2`, resuelto desde `^12.0.0`. | `12.0.2` | Acepta Nest 10/11/12 y TypeORM `^0.3.0` o `^1.0.0-dev`; la combinación actual satisface esos peers. Reutilizar. |
| TypeORM | `1.1.2`, resuelto desde `^1.1.2`. | `1.1.2` | Compatible con Node 24.15.0 y `pg` 8.23.1. Conservar la configuración centralizada, migraciones explícitas y `synchronize: false`. Convertir el rango del manifiesto a exacto antes de una futura regeneración del lockfile. |
| Driver PostgreSQL (`pg`) | `8.23.1`, resuelto desde `^8.23.1`. | `8.23.1` | TypeORM 1.1.2 admite `pg ^8.5.1`; la versión actual es compatible. Reutilizar y fijar el manifiesto en una tarea de configuración. |
| PostgreSQL servidor | Compose usa la etiqueta flotante `postgres:18`; por eso el patch efectivo depende de la fecha del pull. | `18.6` | PostgreSQL 18 está soportado y TypeORM usa el driver `postgres`. Cambiar Compose a `postgres:18.6` antes de recrear ambientes compartidos; revisar las notas de migración y respaldar datos antes de cambiar una instancia existente. |
| TypeScript frontend | `5.9.3`, resuelto desde `^5`. | `5.9.3` | Next 16 requiere TypeScript 5.1 o superior. Compatible; fijar el manifiesto cuando se normalicen los pins. |
| TypeScript backend | El HEAD relevado declara `^5.7.3`; la copia de trabajo que migra a Nest 12 resuelve `6.0.3`. | `6.0.3` | Es la línea requerida por Nest 12 y está dentro de los peers de las herramientas de test/lint resueltas. Confirmarla junto con la migración de Nest y fijar el manifiesto cuando se normalicen los pins. |

## Dependencias aprovechables y migraciones pendientes

### Reutilizar sin reescritura

- El frontend App Router, su configuración de Next/Turbopack, TypeScript estricto, ESLint, Tailwind y los assets actuales.
- El bootstrap modular de NestJS, la configuración ESM/`nodenext`, los módulos existentes y la configuración compartida de TypeORM.
- Las migraciones versionadas y el flujo `migration:show/run/revert`; la aplicación no sincroniza el esquema automáticamente.
- Los servicios PostgreSQL de desarrollo y pruebas, sus healthchecks, perfiles y plantillas de variables de entorno.
- Los dos lockfiles `pnpm-lock.yaml`, que contienen las resoluciones exactas relevadas.
- Los historiales Git y remotos de ambos repositorios, que permanecen independientes.

### Corregir antes de una actualización de dependencias o despliegue compartido

1. Fijar Node `24.15.0` mediante el mecanismo elegido para desarrollo y CI (por ejemplo `.node-version`, Volta o la imagen de CI) y declarar un rango de `engines` coherente.
2. Declarar `packageManager: "pnpm@12.8.1"` en backend y asegurar que Corepack/CI respeten ese pin.
3. Sustituir los rangos `^` de las dependencias de plataforma por las versiones elegidas cuando se haga la tarea de normalización; regenerar y revisar ambos lockfiles por separado.
4. Cambiar la imagen de Compose de `postgres:18` a `postgres:18.6`. El pin es de infraestructura y no debe aplicarse a una base existente sin respaldo y revisión de notas de migración.
5. Alinear `@types/node` del frontend (actualmente línea 20) con la línea Node 24 para que el chequeo estático refleje el runtime elegido.
6. Definir CI y despliegue productivo; hoy no existen archivos versionados que demuestren esos ambientes.

Estas brechas no invalidan la combinación instalada: son riesgos de deriva al reinstalar o recrear ambientes. No se modifica código de negocio ni se ejecutan migraciones de datos como parte de BASE-01.

## Política de instalación y lockfiles

- Ejecutar instalaciones reproducibles con `pnpm install --frozen-lockfile` en CI.
- No borrar ni regenerar un lockfile para resolver conflictos; primero alinear Node, pnpm y los pins del manifiesto.
- Tratar cada lockfile dentro de su propio repositorio. No crear un workspace común ni mover los repositorios en esta etapa.
- Toda actualización futura debe incluir el manifiesto, el lockfile, build, lint y pruebas del repositorio afectado.

## Verificación de aceptación

- [x] Frontend, backend, worker e infraestructura están inventariados.
- [x] Node.js, Next.js, NestJS, TypeORM y PostgreSQL tienen versión actual, versión elegida y decisión.
- [x] Las compatibilidades se contrastaron contra restricciones de paquetes instalados y documentación oficial.
- [x] Las dependencias reutilizables y las brechas que requieren migración están identificadas.
- [x] Los lockfiles existentes y la política para conservarlos están documentados.
- [x] Los repositorios conservan historiales Git independientes; no hubo reescritura ni reorganización.
- [x] Este archivo existe con el mismo contenido en frontend y backend.

## Referencias

- [Next.js 16: requisitos de Node.js y TypeScript](https://nextjs.org/docs/app/guides/upgrading/version-16)
- [NestJS 12: guía de migración y requisitos de Node.js](https://docs.nestjs.com/migration-guide)
- [TypeORM: driver PostgreSQL](https://typeorm.io/docs/drivers/postgres/)
- [PostgreSQL 18: documentación y versiones soportadas](https://www.postgresql.org/docs/18/)
- Metadatos locales de `next@16.4.2`, `@nestjs/core@12.3.3`, `@nestjs/typeorm@12.0.2`, `typeorm@1.1.2` y `pg@8.23.1` (`engines` y `peerDependencies`).
