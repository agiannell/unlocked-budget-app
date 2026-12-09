const { readdir, readFile } = require('node:fs/promises'),
      path = require('node:path'),
      { withRetry } = require('./db');

// Ported from gnl-books. DSQL allows one DDL statement per transaction, and DDL
// and DML can't share one, so each migration file is one statement in its own
// transaction and its version is recorded in a second. If the process dies
// between the two, the rerun repeats the DDL, so migrations must be idempotent
// (`if not exists`).

const VERSION = /^(\d{4})_[a-z0-9_]+$/;

async function loadMigrations(dir) {
    const files = (await readdir(dir)).filter(file => file.endsWith('.sql')).sort();
    const seen = new Set();
    const migrations = [];
    for (const file of files) {
        const version = path.basename(file, '.sql');
        const match = VERSION.exec(version);
        if (!match) {
            throw new Error(`Migration "${ file }" must be named NNNN_snake_case.sql`);
        }
        if (seen.has(match[1])) {
            throw new Error(`Two migrations share the number ${ match[1] }`);
        }
        seen.add(match[1]);
        migrations.push({ version, sql: await readFile(path.join(dir, file), 'utf8') });
    }
    return migrations;
}

// A plain check, not a SQL parser: drops `--` comments and one trailing `;`,
// then refuses any other `;`.
function assertSingleStatement({ version, sql }) {
    const body = sql
        .split('\n')
        .map(line => line.replace(/--.*$/, ''))
        .join('\n')
        .trim()
        .replace(/;$/, '');
    if (body === '') {
        throw new Error(`Migration ${ version } is empty`);
    }
    if (body.includes(';')) {
        throw new Error(`Migration ${ version } has more than one statement`);
    }
}

async function migrate(pool, migrations, log = () => {}) {
    // Check every file first, so a bad one can't leave the schema half-migrated.
    migrations.forEach(assertSingleStatement);
    const run = (text, params) => withRetry(() => pool.query(text, params));

    await run(`create table if not exists schema_migrations (
        version text primary key,
        applied_at timestamptz not null default now()
    )`);
    const { rows } = await run('select version from schema_migrations');
    const done = new Set(rows.map(row => row.version));

    const applied = [];
    for (const { version, sql } of [...migrations].sort((a, b) => a.version.localeCompare(b.version))) {
        if (done.has(version)) {
            continue;
        }
        log(`applying ${ version }`);
        await run(sql);
        await run(
            `insert into schema_migrations (version)
             select $1::text where not exists (select 1 from schema_migrations where version = $1::text)`,
            [ version ]
        );
        applied.push(version);
    }
    return applied;
}

const ROLE_NAME = /^[a-z][a-z0-9_]{0,62}$/,
      ROLE_ARN = /^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/,
      DUPLICATE_OBJECT = '42710',
      LEDGER_TABLE = 'schema_migrations';

// The API connects as a limited role that can read and write rows but not change
// the schema. Creates it, maps the API Lambda's IAM role to it (and only it), and
// grants row access to every table. Safe to run on every deploy. Both values end
// up in SQL text (`aws iam grant` takes no parameters), so they're checked first.
async function provisionAppRole(pool, { role, roleArn }, log = () => {}) {
    if (!ROLE_NAME.test(role)) {
        throw new Error(`"${ role }" is not a valid database role name`);
    }
    if (!ROLE_ARN.test(roleArn)) {
        throw new Error('The app role ARN must look like arn:aws:iam::<account>:role/<name>');
    }
    const run = (text, params) => withRetry(() => pool.query(text, params));

    try {
        await run(`create role ${ role } with login`);
        log(`created database role ${ role }`);
    } catch (err) {
        if (err.code !== DUPLICATE_OBJECT) {
            throw err;
        }
    }

    // A replaced Lambda role has a new ARN, and the old one must lose access.
    const { rows } = await run('select arn from sys.iam_pg_role_mappings where pg_role_name = $1', [ role ]);
    const mapped = rows.map(row => row.arn);
    for (const arn of mapped.filter(arn => arn !== roleArn)) {
        await run(`aws iam revoke ${ role } from '${ arn.replaceAll("'", "''") }'`);
        log(`unmapped a stale IAM role from ${ role }`);
    }
    if (!mapped.includes(roleArn)) {
        await run(`aws iam grant ${ role } to '${ roleArn }'`);
        log(`mapped the API's IAM role to ${ role }`);
    }

    const rowAccess = 'select, insert, update, delete';
    await run(`alter default privileges in schema public grant ${ rowAccess } on tables to ${ role }`);
    await run(`grant ${ rowAccess } on all tables in schema public to ${ role }`);
    await run(`revoke all on table ${ LEDGER_TABLE } from ${ role }`);
}

module.exports = { loadMigrations, assertSingleStatement, migrate, provisionAppRole };
