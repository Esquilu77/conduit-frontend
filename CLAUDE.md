# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Conduit, a Medium-style blogging SPA (Angular 21), maintained by Bondar Academy as a practice target for UI and API test automation. There is no backend here: even the local dev server talks to the shared hosted API at `https://conduit-api.bondaracademy.com/api`, so anything created, edited or deleted while running locally changes real hosted data.

## Commands

Requires Node `^20.19.0 || ^22.12.0 || >=24.0.0`.

```bash
npm install
npm start          # dev server on http://localhost:4200
npm run build      # production build; app is in dist/angular-conduit/browser
npx prettier --check --end-of-line auto src   # formatting check that ignores CRLF checkouts

npx playwright install                        # once, downloads the browsers
npm run e2e        # Playwright tests in all browsers; starts the dev server if needed
npx playwright test e2e/smoke.spec.ts --project=chromium   # one file, one browser
npx tsc -p e2e     # type-check the tests; Playwright itself does not

docker build -t conduit-frontend .
docker run -p 8080:8080 conduit-frontend      # nginx on http://localhost:8080
```

State of the test and lint scripts:

- `npm test` (Karma + Jasmine) currently fails with `TS18003: No inputs were found`, because the repo has no `*.spec.ts` files. Once specs exist, run a single one with `npx ng test --watch=false --include=src/app/path/to/file.spec.ts`.
- `npm run lint` does not work: `angular.json` has no `lint` target and ESLint is not installed.
- E2E tests use Playwright (`playwright.config.ts`, specs in `e2e/`). They run against the shared hosted API, so prefer read-only tests or mocked responses, and clean up any data a test creates.

The Husky pre-commit hook runs lint-staged, which applies `prettier --write` to staged files.

## Architecture

Standalone components only (no NgModules), zone.js change detection, and RxJS services rather than a store. Code is split into `src/app/core` (auth, interceptors, layout), `src/app/features` (article, profile, settings) and `src/app/shared`.

**HTTP pipeline.** `app.config.ts` registers three functional interceptors, in this order:

1. `apiInterceptor` prefixes _every_ request URL with the hard-coded API base URL. Services therefore pass relative paths such as `/articles`, and an absolute URL or local asset cannot be fetched through `HttpClient`. There are no environment files; this interceptor is the only place to change the backend.
2. `tokenInterceptor` adds `Authorization: Token <jwt>` (not `Bearer`) when a token exists.
3. `errorInterceptor` rethrows only `err.error`, the response body. Subscribers never see an `HttpErrorResponse` or status code; they receive the API's `{ errors: { field: message } }` shape, which pages assign directly to `errors` and render with `<app-list-errors>`.

**Auth.** `UserService` holds the current user in a `BehaviorSubject` and exposes `currentUser` and `isAuthenticated`. The JWT is stored in `localStorage` under `jwtToken`. On startup an `APP_INITIALIZER` calls `GET /user` if a token is stored, so the session is restored before routing and guards run; any failure of that call clears the token. Route guards are inline functions in `app.routes.ts`: they return a boolean and do not redirect to `/login`.

**Routing.** Pages are lazy-loaded with `loadComponent` and no `.then(...)`, which requires the page component to be a `default` export. Reusable components use named exports. Pages read route params from `route.snapshot` in `ngOnInit`, so they do not react to param changes while the component is reused.

**Article lists.** `ArticleListComponent` is shared by the home page and both profile tabs, and does its own fetching and pagination. It re-queries only when its `config` input receives a new object reference, so replace the `ArticleListConfig` instead of mutating it. `type: "feed"` selects `/articles/feed`; any other value uses `/articles`.

**Subscriptions.** Components clean up with `takeUntilDestroyed(this.destroyRef)`.

## Gotchas

- `IfAuthenticatedDirective` exists twice, in `core/auth/` (used by the header and article page) and `shared/directives/` (used by the home page). They differ only in an import path, so apply changes to both.
- `SettingsComponent.ngOnInit` passes the Observable from `getCurrentUser()` straight to `patchValue`, so the settings form is never prefilled.
- `src/main.css` is a vendored Bootstrap 4 alpha theme. App-specific styles go in component styles or `src/styles.css`.
- The nginx root in `nginx.conf` is tied to the `outputPath` in `angular.json` (`dist/angular-conduit/browser`); change them together. SPA fallback routing is configured in both `nginx.conf` and `src/_redirects`.
