# Conduit — Test Automation Practice App by Bondar Academy

**Conduit** is a social blogging application (a Medium.com-style clone) built with Angular. It is maintained and hosted by [Bondar Academy](https://www.bondaracademy.com/) as a hands-on playground for students to learn and practice **test automation**: UI testing, API testing, and everything in between.

The app covers user authentication, full CRUD for articles and comments, tags, favorites, following other users, and paginated article feeds, so it gives you realistic scenarios to automate.

Explore the available training programs at **https://www.bondaracademy.com/**.

## Live environments

| What         | URL                                       |
| ------------ | ----------------------------------------- |
| Web app (UI) | https://conduit.bondaracademy.com         |
| REST API     | https://conduit-api.bondaracademy.com/api |

The frontend talks to the Bondar Academy API. The base URL is set in `src/app/core/interceptors/api.interceptor.ts`.

## What you can practice

- **UI test automation**: sign up and log in, create, edit and delete articles, post comments, favorite articles, follow users, filter by tags, paginate feeds.
- **API test automation**: every UI action is backed by a REST endpoint, so you can test full CRUD flows, authentication, request and response validation, status codes, and negative scenarios.
- **Hybrid testing**: set up test data through the API (for example, create an article), then verify it in the UI, or the other way around.
- **Network mocking and interception**: intercept or mock API responses in the browser to test UI behavior in isolation.

## API overview

All endpoints are relative to `https://conduit-api.bondaracademy.com/api`.

### Authentication

Log in (or register) to get a JWT token, then send it on protected requests in this header:

```
Authorization: Token <your-jwt-token>
```

The web app stores the token in the browser's `localStorage` under the `jwtToken` key.

### Endpoints

| Method   | Endpoint                       | Description                                                              | Auth     |
| -------- | ------------------------------ | ------------------------------------------------------------------------ | -------- |
| `POST`   | `/users`                       | Register a new user                                                      | No       |
| `POST`   | `/users/login`                 | Log in and get a token                                                   | No       |
| `GET`    | `/user`                        | Get the current user                                                     | Yes      |
| `PUT`    | `/user`                        | Update the current user                                                  | Yes      |
| `GET`    | `/profiles/:username`          | Get a user profile                                                       | Optional |
| `POST`   | `/profiles/:username/follow`   | Follow a user                                                            | Yes      |
| `DELETE` | `/profiles/:username/follow`   | Unfollow a user                                                          | Yes      |
| `GET`    | `/articles`                    | List articles (filters: `tag`, `author`, `favorited`, `limit`, `offset`) | Optional |
| `GET`    | `/articles/feed`               | Articles from followed users (`limit`, `offset`)                         | Yes      |
| `GET`    | `/articles/:slug`              | Get a single article                                                     | Optional |
| `POST`   | `/articles`                    | Create an article                                                        | Yes      |
| `PUT`    | `/articles/:slug`              | Update an article                                                        | Yes      |
| `DELETE` | `/articles/:slug`              | Delete an article                                                        | Yes      |
| `POST`   | `/articles/:slug/favorite`     | Favorite an article                                                      | Yes      |
| `DELETE` | `/articles/:slug/favorite`     | Unfavorite an article                                                    | Yes      |
| `GET`    | `/articles/:slug/comments`     | List comments on an article                                              | Optional |
| `POST`   | `/articles/:slug/comments`     | Add a comment                                                            | Yes      |
| `DELETE` | `/articles/:slug/comments/:id` | Delete a comment                                                         | Yes      |
| `GET`    | `/tags`                        | List popular tags                                                        | No       |

### Example: log in and create an article

```bash
# 1. Log in and grab the token from the response (user.token)
curl -X POST https://conduit-api.bondaracademy.com/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"user":{"email":"you@example.com","password":"your-password"}}'

# 2. Create an article with that token
curl -X POST https://conduit-api.bondaracademy.com/api/articles \
  -H "Content-Type: application/json" \
  -H "Authorization: Token <your-jwt-token>" \
  -d '{"article":{"title":"My article","description":"About","body":"Hello","tagList":["test"]}}'
```

## App pages

| Route                          | Page                                       |
| ------------------------------ | ------------------------------------------ |
| `/`                            | Home: global feed, your feed, popular tags |
| `/login`                       | Sign in                                    |
| `/register`                    | Sign up                                    |
| `/settings`                    | User settings (requires login)             |
| `/editor`                      | New article (requires login)               |
| `/editor/:slug`                | Edit article (requires login)              |
| `/article/:slug`               | Article details and comments               |
| `/profile/:username`           | User profile with their articles           |
| `/profile/:username/favorites` | Articles the user has favorited            |

## Running the app locally

Requires Node.js `^20.19.0 || ^22.12.0 || >=24.0.0`.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the dev server:

   ```bash
   npm start
   ```

3. Open http://localhost:4200/ in your browser. The app reloads automatically when you change source files.

The local app uses the hosted Bondar Academy API, so you don't need to run a backend.

## Scripts

| Command              | Description                                   |
| -------------------- | --------------------------------------------- |
| `npm start`          | Start the dev server on http://localhost:4200 |
| `npm run build`      | Build the app into the `dist/` directory      |
| `npm test`           | Run unit tests with Karma                     |
| `npm run lint`       | Lint the project                              |
| `npm run e2e`        | Run the Playwright end-to-end tests           |
| `npm run e2e:ui`     | Run the Playwright tests in UI mode           |
| `npm run e2e:report` | Open the last Playwright HTML report          |

## End-to-end tests

The Playwright tests live in `tests/`. Install the browser once, then run them:

```bash
npx playwright install chromium
npm run e2e
```

The dev server starts automatically if it isn't already running. To test another deployment, set the `BASE_URL` environment variable, for example to `https://conduit.bondaracademy.com`.

The tests register uniquely named users (`pw_...`) on the shared API. These accounts can't be deleted.

## Docker

The repository includes a `Dockerfile` that builds the app and serves it with nginx on port `8080`:

```bash
docker build -t conduit-frontend .
docker run -p 8080:8080 conduit-frontend
```

Then open http://localhost:8080/.

## Tech stack

- Angular 21 (standalone components, built-in control flow, lazy-loaded routes)
- RxJS and RxAngular
- `marked` for rendering article Markdown
- nginx for serving the production build

## License

MIT. See [LICENSE](LICENSE).
