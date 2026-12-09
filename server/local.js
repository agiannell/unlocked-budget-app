const express = require('express'),
      path = require('node:path'),
      { createApp } = require('./app'),
      { createDb, createPool } = require('./db'),
      { SERVER_PORT, SESSION_SECRET } = process.env;

// Local development only. In AWS, server/lambda.js runs the app and CloudFront
// serves the built frontend.
const db = createDb({ pool: createPool(process.env), queriesDir: path.join(__dirname, '../db') }),
      app = createApp({ db, sessionSecret: SESSION_SECRET, secureCookies: false });

app.use(express.static(path.join(__dirname, '../build')));

app.listen(SERVER_PORT, err => {
    if (err) {
        throw err;
    }
    console.log(`Budgeting on port ${ SERVER_PORT }`);
});
