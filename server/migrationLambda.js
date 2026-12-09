const path = require('node:path'),
      { createPool } = require('./db'),
      { loadMigrations, migrate, provisionAppRole } = require('./migrate');

function required(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${ name } is not set`);
    }
    return value;
}

// A CDK Trigger runs this on deploy and fails the deploy if it throws. The stack
// copies db/migrations next to the bundle as migrations/.
exports.handler = async () => {
    const pool = createPool({ DSQL_ENDPOINT: required('DSQL_ENDPOINT') });
    try {
        const migrations = await loadMigrations(path.join(__dirname, 'migrations'));
        const applied = await migrate(pool, migrations, message => console.log(message));
        console.log(applied.length ? `applied ${ applied.length } migration(s)` : 'schema is up to date');
        // After the migrations, so the grants cover any new tables.
        await provisionAppRole(
            pool,
            { role: required('DSQL_APP_USER'), roleArn: required('DSQL_APP_ROLE_ARN') },
            message => console.log(message)
        );
        return { applied };
    } finally {
        await pool.end();
    }
};
