# Unlocked Personal Budget App

## Technologies

- This app was built using React, Node.js, Express, and PostgreSQL.
- This app also utilizes technologies such as Redux, AWS, Sass, and Bcrypt.js

## Development

Requires Node 24 (see `.nvmrc`).

- `yarn install`
- `yarn dev` starts the frontend (Vite, port 3000); `yarn dev:server` starts the API (port 4242, reads `.env`)
- `yarn build`, `yarn test`, `yarn lint`, `yarn typecheck` (the CDK app)
- `yarn start` runs the Express server, which serves the built frontend from `build/`

Locally, the API connects to `CONNECTION_STRING` (any Postgres) or, if set, `DSQL_ENDPOINT` (the DSQL cluster, signed in with your AWS profile). Profile picture uploads also use your AWS profile.

## Hosting

One CDK stack (`infra/`, `UnlockedStack` in us-west-2):

- **Site:** the Vite build in S3, behind CloudFront at `unlocked.anthonygnl.com`. The certificate is the wildcard from the `aws-foundation` stack, read from SSM.
- **API:** `/api/*`, `/auth/*` and `/sign-s3` go through the same CloudFront distribution to an API Gateway HTTP API and one Lambda running the Express app (`server/lambda.js`). Sessions are signed cookies (`cookie-session`), signed with a key the stack generates in Secrets Manager.
- **Database:** Aurora DSQL. `db/migrations/` holds one statement per file and no foreign keys, since DSQL supports neither multi-statement DDL nor foreign keys. A trigger Lambda applies new migrations on every deploy, then makes sure the API's limited `unlocked_app` role exists.
- **DNS:** the `unlocked:aliasRecords` context value in `infra/cdk.json` stays `false` until cutover, because the hand-made A record still points at the old server. To cut over, delete that record, then merge a change setting it to `true`.

Every push to `main` deploys from GitHub Actions once lint, typecheck, tests and a synth pass. The workflow needs the `AWS_DEPLOY_ROLE_ARN` repository secret.

## Use

- Upon creating an account, the app will walk the new use through setting up their personal, monthly budget.
- Users can customize their budget to include any groups or categories to fit their needs
- Users add individual transactions, which they will categorize appropriately.
  - These transactions will add to, or subtract from their category running totals.
- Users can edit their user information (Profile Pic, Name, Email, etc.)
