const { readdirSync, readFileSync } = require('node:fs'),
      path = require('node:path'),
      { Pool, types } = require('pg'),
      { AuroraDSQLPool, isOCCError } = require('@aws/aurora-dsql-node-postgres-connector');

// Replaces massive: every db/<folder>/<name>.sql becomes db.<folder>.<name>(...params),
// resolving to the rows of the file's last statement, so controllers are unchanged.

const NOT_QUERIES = new Set(['migrations']);

function splitStatements(sqlText) {
    return sqlText
        .split('\n')
        .map(line => line.replace(/--.*$/, ''))
        .join('\n')
        .split(';')
        .map(statement => statement.trim())
        .filter(Boolean);
}

// Postgres rejects a statement given more parameters than it uses, and a file's
// statements share one parameter list (e.g. an insert using $1-$4, then a select
// using $1), so each statement gets the parameters up to the highest it names.
function parametersFor(statement, params) {
    const used = [...statement.matchAll(/\$(\d+)/g)].map(match => Number(match[1]));
    return params.slice(0, Math.max(0, ...used));
}

function loadQueries(queriesDir) {
    const folders = readdirSync(queriesDir, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && !NOT_QUERIES.has(entry.name));

    return Object.fromEntries(folders.map(folder => {
        const folderDir = path.join(queriesDir, folder.name);
        const files = readdirSync(folderDir).filter(file => file.endsWith('.sql'));
        return [folder.name, Object.fromEntries(files.map(file => [
            path.basename(file, '.sql'),
            splitStatements(readFileSync(path.join(folderDir, file), 'utf8'))
        ]))];
    }));
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// DSQL uses optimistic concurrency, so a transaction can fail at commit and must
// be run again. fn is re-run from the top, so it must be safe to repeat.
async function withRetry(fn, { maxAttempts = 5, baseDelayMs = 50, maxDelayMs = 2000, wait = sleep } = {}) {
    for (let attempt = 1; ; attempt++) {
        try {
            return await fn();
        } catch (err) {
            if (!isOCCError(err) || attempt >= maxAttempts) {
                throw err;
            }
            await wait(Math.random() * Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1)));
        }
    }
}

async function runInTransaction(pool, statements, params) {
    const client = await pool.connect();
    try {
        await client.query('begin');
        let rows = [];
        for (const statement of statements) {
            ({ rows } = await client.query(statement, parametersFor(statement, params)));
        }
        await client.query('commit');
        client.release();
        return rows;
    } catch (err) {
        // Discards the connection instead of reusing it mid-transaction; the
        // server rolls the transaction back when it closes.
        client.release(err);
        throw err;
    }
}

function runStatements(pool, statements, params) {
    return withRetry(async () => {
        if (statements.length === 1) {
            const [ statement ] = statements;
            return (await pool.query(statement, parametersFor(statement, params))).rows;
        }
        return runInTransaction(pool, statements, params);
    });
}

function createDb({ pool, queriesDir }) {
    const queries = loadQueries(queriesDir);

    return Object.fromEntries(Object.entries(queries).map(([ folder, files ]) => [
        folder,
        Object.fromEntries(Object.entries(files).map(([ name, statements ]) => [
            name,
            (...params) => runStatements(pool, statements, params)
        ]))
    ]));
}

const NUMERIC_OID = 1700;

// pg returns numeric as a string, and DSQL stores a bare `numeric` with a fixed
// scale of 6, so 12 would reach the page as "12.000000". Amounts are dollars with
// at most two decimals, well within a JS number's precision.
const typeParsers = {
    getTypeParser: (oid, format) => oid === NUMERIC_OID ? Number : types.getTypeParser(oid, format)
};

// DSQL in AWS (an IAM token per connection, no password); any Postgres locally.
function createPool({ DSQL_ENDPOINT, DSQL_USER = 'admin', CONNECTION_STRING }) {
    if (DSQL_ENDPOINT) {
        return new AuroraDSQLPool({
            host: DSQL_ENDPOINT,
            user: DSQL_USER,
            max: 3,
            idleTimeoutMillis: 60_000,
            types: typeParsers
        });
    }
    if (CONNECTION_STRING) {
        return new Pool({
            connectionString: CONNECTION_STRING,
            ssl: { rejectUnauthorized: false },
            max: 3,
            types: typeParsers
        });
    }
    throw new Error('Set DSQL_ENDPOINT or CONNECTION_STRING');
}

module.exports = { createDb, createPool, withRetry, splitStatements, parametersFor, loadQueries, typeParsers };
