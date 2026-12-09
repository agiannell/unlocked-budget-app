# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Unlocked is a personal budgeting app. Users set up a monthly budget of groups/categories, log
transactions against those categories, and see running totals. Stack: React 19 (Vite) + Redux Toolkit on the
frontend, Node/Express 5 on the backend running in Lambda, Aurora DSQL (Postgres-compatible) through a small
`pg` loader (`server/db.js`), sessions in signed cookies via `cookie-session`, file uploads to S3 via a
presigned URL from `@aws-sdk/s3-request-presigner`. Infra is a CDK app in `infra/` (see README "Hosting").

## Commands

- `yarn dev` — Vite dev server (frontend only, port 3000). Proxies `/api`, `/auth` and `/sign-s3` to
  `http://localhost:4242` (see `server.proxy` in `vite.config.mjs`).
- `yarn dev:server` — Express server with `node --watch`, loading `.env` if present.
- `yarn start` — Express server (production), loading `.env` if present.
- `yarn build` — production frontend build (output to `build/`, which `server/local.js` serves statically; in AWS, CloudFront serves it from S3).
- `yarn test` — Vitest, single run (`yarn test:watch` for watch mode). Frontend tests use jsdom + Testing
  Library; `server/*.test.js` and `infra/test/` opt into the Node environment with a `@vitest-environment`
  comment. The infra test bundles both Lambdas with esbuild.
- `yarn typecheck` — `tsc` over the CDK app. `yarn cdk <command>` runs the CDK CLI in `infra/`.
- `yarn lint` — ESLint flat config (`eslint.config.js`).
- Node 24 (`.nvmrc`, `engines`). No `dotenv`: env vars come from Node's `--env-file-if-exists`.
- Files containing JSX use the `.jsx` extension.

### Running the backend

`server/app.js` builds the Express app (`createApp({ db, sessionSecret, secureCookies })`). Two entry points
run it: `server/local.js` for development (`yarn dev:server`), which also serves `build/`, and
`server/lambda.js` in AWS, which reads the session key from Secrets Manager and wraps the app with
`serverless-http`. Local env vars: `SERVER_PORT`, `SESSION_SECRET`, `S3_BUCKET`, and either
`CONNECTION_STRING` (any Postgres) or `DSQL_ENDPOINT` (IAM auth from the AWS profile). AWS credentials for
S3 come from the profile locally and the Lambda's role in AWS. `req.app.get('db')` is how every controller
accesses the database.

### Database

- Schema: `db/migrations/NNNN_name.sql`, one statement per file (DSQL allows one DDL statement per
  transaction) and no foreign keys (DSQL doesn't support them). `server/migrate.js` applies them on deploy
  from a CDK trigger Lambda (`server/migrationLambda.js`), then provisions the API's `unlocked_app` role.
  Migrations must be idempotent (`if not exists`). `db/seed.sql` is old seed data, not used.
- Queries: `server/db.js` loads every `.sql` file under `db/<folder>/` (except `migrations/`) as
  `db.<folder>.<file>(...params)`, resolving to the rows of the file's last statement, the same shape
  massive-js had. E.g. `db/users/check_user.sql` → `db.users.check_user(email)`. A file with several
  statements runs them in one transaction; each statement gets the parameters up to the highest `$n` it
  uses. To add or change a query, edit the `.sql` file; there is no query-builder layer.
- No foreign keys means deletes must clean up dependent rows themselves (see `delete_category.sql`).
- DSQL uses optimistic concurrency: `withRetry` in `server/db.js` reruns a query or transaction on a
  conflict, so every query file must be safe to repeat.

## Architecture

### Backend request flow

`server/app.js` wires up all routes directly (no router modules) and delegates to four controllers under
`server/controllers/`: `authController`, `userController`, `budgetController`, `transactionController`.
Route groups:
- `/auth/*` — register/login/logout/get current user (bcryptjs for password hashing, session-based auth
  via a signed `cookie-session` cookie; the session stores the full user row minus password).
- `/sign-s3`, `/api/user-info/:user_id`, `/api/user-pic/:user_id` — user profile + S3 signed URL for
  profile picture uploads.
- `/api/group*`, `/api/category*` — budget structure (groups contain categories; categories accumulate an
  `amount` running total).
- `/api/transaction*` — transactions belong to a category and a user; creating/updating/deleting a
  transaction is expected to also adjust its category's running total (see `budgetController`/
  `transactionController` for the pairing logic).

Every controller method follows the same shape: pull `db = req.app.get('db')`, call the matching query
query method, respond with the row(s) or an HTTP error status. There's no ORM model layer or validation
middleware — request handling, auth checks, and persistence all happen inline in the controller functions.

### Data model

`users (1) → (many) groups → (many) categories → (many) transactions`. All primary keys are `uuid`.
Transactions carry a `type` field (tracked/untracked income vs. expense) that the various
"get transactions" queries (`get_tracked_transactions.sql`, `get_untracked_transactions.sql`, etc.) filter on.

### Frontend

- Entry: `index.html` → `src/index.jsx` → `App.jsx` → `src/routes.jsx` (React Router 8 `Routes`/`Route
  element`, imported from `react-router`; navigation via `useNavigate`), routing to top-level page components
  in `src/Components/`: `Landing`, `SignIn`, `Dash`, `Profile`, `Welcome`. `HashRouter` in dev,
  `BrowserRouter` in production builds.
  `Welcome` (first-run budget setup, mounted at `/welcome/*`) has its own nested `<Routes>` in
  `welcomeRoutes.jsx` with relative paths, and a `welcomeComponents/` subfolder.
  `Dash`, `Profile`, `SignIn`, and `Landing` each pair with a `*Header` component directory.
- State: Redux (`src/ducks/`), one duck per concern. `store.js` uses RTK `configureStore` with only
  `userReducer` (current session user); `welcomeReducer` exists but is not registered. Components use
  `connect` from `react-redux`. Most other UI state is local component state.
- Components call the Express API directly with `axios` (no API client/service abstraction) — see
  `EditTransaction`, `Groups`, and the `welcomeComponents/` for examples of the request shape expected by
  each corresponding controller endpoint.
- `chart.js` / `react-chartjs-2` are installed but currently unused (the Dash doughnut is commented out).
- Styling: components import precompiled `.css` files that sit next to their `.scss` sources; the build
  does not compile Sass, so recompile the `.css` after editing `.scss`.
