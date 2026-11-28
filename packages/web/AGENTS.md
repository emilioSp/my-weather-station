# Web app

## Architecture

```text
main.tsx
  -> view
     -> API module
        -> external service
```

- Keep external service access in dedicated API modules.
- An API module returns application domain data.
- Keep application configuration in a dedicated module.
- Validate configuration at startup when it comes from external input.

## React components

- Use functional components and hooks.
- Put each component in a file named after the component.
- Export components with `export const Component = () => {}`.
- Define a `<ComponentName>Props` type above a component when it has props.
- Access built-in hooks through the `React` namespace, such as `React.useState()`.
- Use `useMemo` and `useCallback` only when React Compiler does not optimize the case and the benefit exceeds the maintenance cost.
- Do not use nested ternaries in JSX. Use guard clauses or single-level conditions.

## Tests

- Import Playwright's coverage-enabled `test` from `#tests/utils/test.ts`.
- Do not use XPath locators. Use `data-testid` attributes instead.
- Assert user-visible results, not loading indicators alone.
- Do not use fixed waits. Wait for an expected UI value or state.

### Visual

- Live in `tests/visual/`, with reference screenshots beside the spec.
- Compare screenshots to verify appearance and layout across viewports and browsers.
- Use fixed, mocked HTTP responses to keep screenshots stable. These are not full-stack E2E tests.
- Run with `npm run test:visual -w @wx/web` in the Linux Docker environment. Update snapshots only after intentional UI changes and review the image diffs.
- Do not duplicate layout checks in UI or E2E tests when visual snapshots already cover them.

### UI

- Live in `tests/ui/` and exercise the application in a real browser with mocked HTTP responses.
- Use mocks when the scenario needs controlled failures, pending requests, or response timing. These tests verify UI behavior, not the Node.js API integration.
- Use real E2E tests for normal data loading, refresh, and interactions that do not need HTTP mocks.
- Run in the `mocked-http-chromium` and `mocked-http-webkit` projects against the Vite server on port `4173`, which also serves visual tests.

### E2E

- Live in `tests/e2e/` and exercise the full browser → local Node.js API → PostgreSQL flow. Do not mock HTTP responses, the API module, or the database.
- Require local Supabase to be running with the shared database migrations applied.
- Run in the `chromium` and `webkit` projects sequentially against a separate Vite server on port `4174`, configured with a unique device name per run. Playwright starts
  the local API on port `4175`.
- Seed committed measurements with unique IDs and recent timestamps. Insert newer measurements before testing refresh behavior.
- Use fixture teardown with `try/finally` to delete only the inserted IDs, including on failures. Never truncate tables or assume the local database is empty.
- Do not use transaction rollback for isolation: The API reads through separate connections and cannot see uncommitted test data.
- Browser clock control is allowed, but it does not change PostgreSQL's clock. Keep measurement timestamps inside the requested range and out of the database's future.
- `npm run test:e2e -w @wx/web` currently runs both UI and E2E tests, excluding visual tests. Select `--project=chromium --project=webkit` to run only real E2E tests.

## Styling and responsive layout

- This workspace uses Tailwind CSS.
- Use these target resolutions:
  - Desktop: 1280 × 700
  - Tablet: 1024 × 714
  - Smartphone: 390 × 844
- As the viewport becomes smaller, elements may only stack or hide. Keep the same DOM structure for all resolutions and users.
- Use `react-icons` for icons.

## Folder structure

- Put pages in `views/` and feature components in `components/<feature>/`.
- Reserve `components/primitives/` for reusable UI components that do not depend on the weather domain.
- Keep feature-specific hooks and utilities with the feature. Use the workspace-level `hooks/` and `utils/` for code shared across features.
