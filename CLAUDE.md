# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Unlocked is a personal budgeting app. Users set up a monthly budget of groups/categories, log
transactions against those categories, and see running totals. Stack: React (CRA) + Redux on the
frontend, Node/Express on the backend, PostgreSQL accessed via `massive` (massive-js), sessions via
`express-session`, file uploads to S3 via `aws-sdk`.

## Commands

- `yarn start` — runs the CRA dev server (frontend only, port 3000). Proxies API requests to
  `http://localhost:4242` per the `proxy` field in `package.json`.
- `yarn build` — production frontend build (output to `build/`, which `server/index.js` serves statically).
- `yarn test` — runs CRA/Jest test runner (interactive watch mode). There is currently only the
  default `src/App.test.js`; no test scripts exist for the server code.
- Node version is pinned via `.nvmrc` (14).
- There is no separate lint/typecheck script; ESLint config is inherited from `react-app`/`react-app/jest`
  via CRA (runs automatically as part of `start`/`build`).

### Running the backend

The Express server (`server/index.js`) is started by requiring/running it directly (e.g. `node server/index.js`)
— there's no npm script for it. It needs environment variables (see `.env.example`):

```
NODE_ENV=
SERVER_PORT=
CONNECTION_STRING=       # Postgres connection string
SESSION_SECRET=
S3_BUCKET=
AMAZON_ACCESS_KEY_ID=
AMAZON_SECRET_ACCESS_KEY=
```

On boot, `massive({ connectionString, ssl: { rejectUnauthorized: false } })` connects to Postgres and
the resolved db instance is attached via `app.set('db', db)`; the server only starts listening once that
resolves. `req.app.get('db')` is how every controller accesses the database.

### Database

- `db/init.sql` drops and recreates all tables (`users`, `groups`, `categories`, `transactions`) — run this
  against the Postgres instance pointed to by `CONNECTION_STRING` to (re)initialize schema. `db/seed.sql`
  provides seed data.
- massive-js loads every `.sql` file under `db/` as a callable query method, namespaced by subdirectory.
  E.g. `db/users/check_user.sql` → `db.users.check_user(...)`, `db/budget/create_group.sql` →
  `db.budget.create_group(...)`, `db/transactions/create_transaction.sql` → `db.transactions.create_transaction(...)`.
  To add or change a query, add/edit the `.sql` file in the matching `db/<namespace>/` folder — there is no
  separate query-builder layer.

## Architecture

### Backend request flow

`server/index.js` wires up all routes directly (no router modules) and delegates to four controllers under
`server/controllers/`: `authController`, `userController`, `budgetController`, `transactionController`.
Route groups:
- `/auth/*` — register/login/logout/get current user (bcryptjs for password hashing, session-based auth
  via `express-session`; the session stores the full user row minus password).
- `/sign-s3`, `/api/user-info/:user_id`, `/api/user-pic/:user_id` — user profile + S3 signed URL for
  profile picture uploads.
- `/api/group*`, `/api/category*` — budget structure (groups contain categories; categories accumulate an
  `amount` running total).
- `/api/transaction*` — transactions belong to a category and a user; creating/updating/deleting a
  transaction is expected to also adjust its category's running total (see `budgetController`/
  `transactionController` for the pairing logic).

Every controller method follows the same shape: pull `db = req.app.get('db')`, call the matching massive
query method, respond with the row(s) or an HTTP error status. There's no ORM model layer or validation
middleware — request handling, auth checks, and persistence all happen inline in the controller functions.

### Data model

`users (1) → (many) groups → (many) categories → (many) transactions`. All primary keys are `uuid`.
Transactions carry a `type` field (tracked/untracked income vs. expense) that the various
"get transactions" queries (`get_tracked_transactions.sql`, `get_untracked_transactions.sql`, etc.) filter on.

### Frontend

- Entry: `src/index.js` → `App.js` → `src/routes.js` (React Router v5 `Switch`/`Route`), routing to
  top-level page components in `src/Components/`: `Landing`, `SignIn`, `Dash`, `Profile`, `Welcome`.
  `Welcome` (first-run budget setup) has its own `welcomeComponents/` subfolder.
  `Dash`, `Profile`, `SignIn`, and `Landing` each pair with a `*Header` component directory.
- State: Redux (`src/ducks/`), one duck per concern — `store.js` combines `userReducer` (current
  session user) and `welcomeReducer` (in-progress welcome/budget-setup totals). This is the only global
  state; most other UI state is local component state.
- Components call the Express API directly with `axios` (no API client/service abstraction) — see
  `EditTransaction`, `Groups`, and the `welcomeComponents/` for examples of the request shape expected by
  each corresponding controller endpoint.
- Charts use `chart.js` / `react-chartjs-2`. Styling is Sass (`src/scss`, `src/css`).
