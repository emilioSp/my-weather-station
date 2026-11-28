# Collector

## Purpose

This workspace reads BLE advertisements from SwitchBot indoor and outdoor meters and stores complete measurements in PostgreSQL.

## Workspace ownership

This workspace owns:

- `Dockerfile` and `Dockerfile.dockerignore`
- `seeds/local-measurement.ts` for development data
- BLE, meter, database, and collector configuration code

`packages/shared` owns stored-row types and shared utilities. Do not duplicate them here.

## Architecture

`index.ts` is the startup and presentation layer. It reads validated configuration, creates each meter strategy, calls `read()`, and prints stored measurements. Do not
put meter protocol or BLE logic in `index.ts`.

```text
index.ts
  -> meters/meter.factory.ts
  -> MeterInterface strategy
     -> IndoorMeter.ts or OutdoorMeter.ts
        -> api/sensor.api.ts
           -> @stoprocent/noble
        -> repository/measurement.repository.ts
           -> @wx/shared/db.ts -> PostgreSQL
```

## Meter strategies

- `IndoorMeter.ts` and `OutdoorMeter.ts` extend `Meter.ts` and implement `MeterInterface`.
- `MeterInterface` exposes `getMeter()` and `read()`.
- `meter.factory.ts` selects a strategy from `meter.type`.
- Each strategy owns its protocol decoding.
- `Meter.ts` reads advertisements, creates derived values, stores complete measurements, and returns the stored row.
- Keep meter-specific state and decoding methods non-public.

## Boundaries

- `api/sensor.api.ts` is the BLE boundary. It manages Noble scanning, finds peripherals, and converts BLE data into `Advertisement` values. It does not decode meter data.
- `@wx/shared/db.ts` owns the PostgreSQL pool and type parsers.
- `repository/measurement.repository.ts` stores complete readings and returns the shared `Measurement` with its database field names.
- `errors/` contains domain errors. `NoCompleteReadingError` represents an incomplete reading after all scan attempts.

## Types, configuration, and utilities

- Put BLE types, collector configuration types, and private types in this workspace.
- Validate environment variables with Zod in `environment.ts` at startup.
- Use Node native type stripping and Node APIs in this workspace.
- Use `Temporal` for date and time values.
- Put shared meter calculations and formatting in `meters/utils/`.

## Naming

- API modules use the `.api.ts` suffix.
- Strategy classes use PascalCase names.
- Factories use the `.factory.ts` suffix.
- Repositories use the `.repository.ts` suffix.
- Domain errors use PascalCase names ending in `Error.ts`.
- Utilities use the `.util.ts` suffix.

## Database tests

Tests use real PostgreSQL. Call `await setupDatabaseTest()` from `#tests/setup-db.ts` in each test that queries the database. It starts a transaction and registers an
automatic rollback with `onTestFinished`, including when the test fails. The helper closes the pool after the test file.

Do not truncate tables or delete existing data for cleanup. Do not assume the database is empty. Tests run sequentially with a single pool connection in test mode; the
production pool is unchanged.

## Database migrations

`@wx/shared` owns the database migrations. Apply them with `npm run migrate:local -w @wx/shared`. Keep `seeds/local-measurement.ts` in sync with the `measures` schema.

## Docker and Supabase local

- Supabase CLI starts the local PostgreSQL instance. The collector writes directly to PostgreSQL.
- In local development, `store-measure` loads device and BLE settings from `packages/collector/.env` and PostgreSQL settings from `packages/shared/.env`.
- The Docker build context is the repository root because it contains the lockfile and `packages/shared`.
- `docker-build-and-push` passes `../..` as the build context.
- Keep the Docker ignore file named `Dockerfile.dockerignore`. A plain `.dockerignore` in this workspace does not apply to the root build context.
- [Collector deployment instructions](../../docs/deployment.md) are in `docs/deployment.md`.
