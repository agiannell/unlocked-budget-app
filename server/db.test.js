// @vitest-environment node
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createDb, parametersFor, splitStatements, typeParsers, withRetry } from './db';

const QUERIES_DIR = path.join(__dirname, '..', 'db');

function fakePool() {
    const client = {
        query: vi.fn(async () => ({ rows: [ { id: 1 } ] })),
        release: vi.fn()
    };
    return {
        client,
        query: vi.fn(async () => ({ rows: [ { id: 2 } ] })),
        connect: vi.fn(async () => client)
    };
}

describe('splitStatements', () => {
    it('ignores semicolons inside -- comments', () => {
        const sql = 'select 1;\n-- and g.name = $2;\nselect 2;';

        expect(splitStatements(sql)).toEqual([ 'select 1', 'select 2' ]);
    });
});

describe('parametersFor', () => {
    it('passes each statement only the parameters up to the highest it names', () => {
        expect(parametersFor('select * from categories where group_id = $1', [ 'g', 'u', 'n', 5 ])).toEqual([ 'g' ]);
        expect(parametersFor('select now()', [ 'g' ])).toEqual([]);
    });
});

describe('createDb', () => {
    it('exposes every db/<folder>/<file>.sql as db.<folder>.<file>, and no migrations', () => {
        const db = createDb({ pool: fakePool(), queriesDir: QUERIES_DIR });

        expect(Object.keys(db).sort()).toEqual([ 'budget', 'transactions', 'users' ]);
        expect(typeof db.users.check_user).toBe('function');
    });

    it('runs a single-statement file directly on the pool', async () => {
        const pool = fakePool();
        const db = createDb({ pool, queriesDir: QUERIES_DIR });

        const rows = await db.users.check_user('a@example.com');

        expect(rows).toEqual([ { id: 2 } ]);
        expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('from users'), [ 'a@example.com' ]);
        expect(pool.connect).not.toHaveBeenCalled();
    });

    it('runs a multi-statement file in one transaction and returns the last statement\'s rows', async () => {
        const pool = fakePool();
        const db = createDb({ pool, queriesDir: QUERIES_DIR });

        await db.budget.create_category('group', 'user', 'Rent', 1200);

        const calls = pool.client.query.mock.calls;
        expect(calls[0][0]).toBe('begin');
        expect(calls[1][1]).toEqual([ 'group', 'user', 'Rent', 1200 ]);
        expect(calls[2][1]).toEqual([ 'group' ]);
        expect(calls[3][0]).toBe('commit');
        expect(pool.client.release).toHaveBeenCalledWith();
    });

    it('unassigns a deleted group\'s transactions before deleting its categories', async () => {
        const pool = fakePool();
        const db = createDb({ pool, queriesDir: QUERIES_DIR });

        await db.budget.delete_group('group');

        const statements = pool.client.query.mock.calls.map(([ text ]) => text.split(/\s+/).slice(0, 3).join(' '));
        expect(statements).toEqual([
            'begin',
            'update transactions set',
            'delete from categories',
            'delete from groups',
            'commit'
        ]);
    });

    it('discards the connection when a statement fails', async () => {
        const pool = fakePool();
        const failure = new Error('boom');
        pool.client.query.mockImplementation(async text => {
            if (text.startsWith('insert')) {
                throw failure;
            }
            return { rows: [] };
        });
        const db = createDb({ pool, queriesDir: QUERIES_DIR });

        await expect(db.budget.create_category('group', 'user', 'Rent', 1200)).rejects.toBe(failure);
        expect(pool.client.release).toHaveBeenCalledWith(failure);
    });
});

describe('typeParsers', () => {
    const NUMERIC_OID = 1700;
    const TEXT_OID = 25;

    it('turn DSQL\'s fixed-scale numerics into plain numbers', () => {
        const parseNumeric = typeParsers.getTypeParser(NUMERIC_OID, 'text');

        expect(parseNumeric('12.000000')).toBe(12);
        expect(parseNumeric('12.500000')).toBe(12.5);
    });

    it('leave other types to pg', () => {
        expect(typeParsers.getTypeParser(TEXT_OID, 'text')('12.000000')).toBe('12.000000');
    });
});

describe('withRetry', () => {
    const noWait = async () => {};

    it('retries a DSQL concurrency conflict', async () => {
        const fn = vi.fn()
            .mockRejectedValueOnce(Object.assign(new Error('conflict'), { code: '40001' }))
            .mockResolvedValueOnce('ok');

        await expect(withRetry(fn, { wait: noWait })).resolves.toBe('ok');
        expect(fn).toHaveBeenCalledTimes(2);
    });

    it('does not retry other errors', async () => {
        const fn = vi.fn().mockRejectedValue(new Error('syntax error'));

        await expect(withRetry(fn, { wait: noWait })).rejects.toThrow('syntax error');
        expect(fn).toHaveBeenCalledTimes(1);
    });
});
