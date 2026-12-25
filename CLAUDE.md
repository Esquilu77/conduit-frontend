# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Conduit is a Medium-style blogging app (RealWorld spec, Angular 21) that Bondar Academy maintains as a target for practicing UI, API and hybrid test automation. There is no backend here: even locally, the app talks to the shared hosted API at `https://conduit-api.bondaracademy.com/api`, so anything created while running it is real remote data. `README.md` has the endpoint table, page routes and auth example.

## Commands

```bash
npm install
npm start          # dev server on http://localhost:4200
npm run build      # production build to dist/angular-conduit/browser
npx prettier --write <files>   # formatting; also run on staged files by the husky pre-commit hook

# End-to-end tests (Playwright; starts the dev server if it is not running)
npx playwright install chromium   # once
npm run e2e
npx playwright test -g "wrong password"   # tests matching a title
npx tsc -p tests/tsconfig.json    # type-check the tests

# Unit tests (Karma + Jasmine)
npx ng test --watch=false --browsers=ChromeHeadless
npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/path/to/file.spec.ts   # single file
```

Current state of the scripts:

- `npm test` fails with TS18003 ("No inputs were found") because there are no `*.spec.ts` files under `src/` yet.
- `npm run lint` fails: `angular.json` has no lint target and ESLint isn't installed. Use `npm run build` for type and strict-template checking.

## Architecture

Standalone components only (no NgModules), bootstrapped in `src/main.ts` with zone.js change detection. `src/app` is split into `core/` (auth, interceptors, layout), `features/` (article, profile, settings) and `shared/`. State lives in RxJS services and component fields; there is no store.

**Routing.** Pages are lazy-loaded via `loadComponent: () => import(...)` without `.then(...)`, so a lazily loaded component must be the file's `export default`. Guards are inline functions in `app.routes.ts` based on `UserService.isAuthenticated`.

**HTTP pipeline.** Functional interceptors are registered in `app.config.ts` in this order:

1. `apiInterceptor` prepends the hardcoded API base URL to every request, so services pass relative paths such as `/articles`. An absolute URL through `HttpClient` would break. There are no Angular environment files; this is the only place to change the API.
2. `tokenInterceptor` adds `Authorization: Token <jwt>` (not `Bearer`).
3. `errorInterceptor` rethrows only `err.error`, the response body. Subscribers get the `Errors` shape (`{ errors: { field: message } }`), ready for `<app-list-errors>`, and have no access to the HTTP status.

**Auth.** `UserService` holds the current user in a `BehaviorSubject`; `JwtService` keeps the token in `localStorage` under `jwtToken`. On startup an `APP_INITIALIZER` calls `GET /user` if a token exists, before routing starts, so guards see the restored session. Seeding `jwtToken` before page load is therefore enough to start a test logged in.

**Article lists.** `ArticleListComponent` backs the home, profile and favorites lists. It is driven by an `ArticleListConfig` (`type: "feed"` uses `/articles/feed`, anything else `/articles`, plus filters). It re-queries when the `config` input receives a new object reference, so replace the config rather than mutating it.

**Conventions.** Services unwrap API envelopes (`{ article }`, `{ comments }`) with `map`, except `UserService`, which returns `{ user }`. Subscriptions use `takeUntilDestroyed(this.destroyRef)`.

## End-to-end tests

`tests/` holds the Playwright specs, page objects (`pages/`), user helpers (`helpers/user.ts`) and fixtures (`fixtures.ts`; import `test` and `expect` from there). `BASE_URL` runs them against another deployment.

- Users created by tests are permanent on the shared API. Use `sharedUser` (one per worker) for tests that only read, and `newUser` for tests that change the account.
- For logged-in tests, override `storageState` with `storageStateWithToken`.
- Known app bugs are marked with `test.fail()` right before the affected assertion. When a bug is fixed, the test reports "Expected to fail, but passed": remove the marker.

## Gotchas

- `IfAuthenticatedDirective` exists twice with the same logic: `core/auth/` (used by the header and article page) and `shared/directives/` (used by home). Change both or consolidate them.
- `SettingsComponent.ngOnInit` passes the `getCurrentUser()` Observable itself to `patchValue`, so the settings form is never prefilled.
- `HomeComponent` calls `setListTo("feed")` before it sets its own `isAuthenticated` field, so logged-in users start on Global Feed rather than Your Feed.
- `src/main.css` is a vendored Bootstrap 4 alpha theme.
- `nginx.conf` hardcodes the `dist/angular-conduit/browser` path, so changing `outputPath` in `angular.json` breaks the Docker image.
