# TODO

## Stay signed in after a refresh

The session cookie survives a refresh, but the signed-in user lives only in Redux, so it's gone after a
reload and `Dash` redirects to `/signin`. Nothing calls `/auth/get` on load (the call in `DashHeader.jsx`
is commented out).

- On app start, call `/auth/get` and put the user in Redux before deciding whether to redirect.
- Decide what to show while that request is in flight (a spinner rather than a flash of the sign-in page).
- Remove the commented-out call in `DashHeader.jsx`.

## Check that requests belong to the signed-in user

The API routes only check what's in the URL: a `:userId`, `:groupId`, `:catId` or `:transId` there is used
as-is, without checking that it belongs to `req.session.user`. Any request with a valid ID works, signed in
or not.

- Require a session on every `/api/*` and `/sign-s3` route (one middleware in `server/app.js`).
- Take the user ID from the session instead of the URL, or reject a mismatch with 403.
- For group, category and transaction IDs, scope the queries to the session user (`and user_id = $n`), so
  one user can't read or change another's rows.
- Add `server/app.test.js` cases: signed out → 401, another user's ID → 403 or 404.
