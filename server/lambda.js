const path = require('node:path'),
      serverless = require('serverless-http'),
      { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager'),
      { createApp } = require('./app'),
      { createDb, createPool } = require('./db');

// The SQL files are copied next to the bundle as db/ (see infra/lib/unlocked-stack.ts).
async function createHandler() {
    const { SecretString } = await new SecretsManagerClient({}).send(
        new GetSecretValueCommand({ SecretId: process.env.SESSION_SECRET_ARN })
    );
    const { sessionSecret } = JSON.parse(SecretString);

    const db = createDb({ pool: createPool(process.env), queriesDir: path.join(__dirname, 'db') });
    return serverless(createApp({ db, sessionSecret, secureCookies: true }));
}

let handlerPromise;

exports.handler = async (event, context) => {
    // Built once per instance. A failed start isn't cached, so the next request retries it.
    handlerPromise ??= createHandler().catch(err => {
        handlerPromise = undefined;
        throw err;
    });
    const handler = await handlerPromise;
    return handler(event, context);
};
