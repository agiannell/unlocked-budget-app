# Unlocked Personal Budget App

## Technologies

- This app was built using React, Node.js, Express, and PostgreSQL.
- This app also utilizes technologies such as Redux, AWS, Sass, and Bcrypt.js

## Development

Requires Node 24 (see `.nvmrc`).

- `yarn install`
- `yarn dev` starts the frontend (Vite, port 3000); `yarn dev:server` starts the API (port 4242, reads `.env`)
- `yarn build`, `yarn test`, `yarn lint`
- `yarn start` runs the Express server, which serves the built frontend from `build/`

## Use

- Upon creating an account, the app will walk the new use through setting up their personal, monthly budget.
- Users can customize their budget to include any groups or categories to fit their needs
- Users add individual transactions, which they will categorize appropriately.
  - These transactions will add to, or subtract from their category running totals.
- Users can edit their user information (Profile Pic, Name, Email, etc.)
