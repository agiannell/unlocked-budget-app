// @vitest-environment node
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';

const user = { user_id: 'u1', first_name: 'Ada', last_name: 'L', email: 'ada@example.com', profile_pic: null };

function appWithUser() {
    const db = {
        users: {
            check_user: async () => [ { ...user, password: bcrypt.hashSync('right', 4) } ]
        }
    };
    return createApp({ db, sessionSecret: 'test-secret', secureCookies: false });
}

describe('cookie sessions', () => {
    it('keep a logged-in user across requests, without the password', async () => {
        const agent = request.agent(appWithUser());

        await agent.post('/auth/login').send({ email: user.email, password: 'right' }).expect(202);
        const { body } = await agent.get('/auth/get').expect(200);

        expect(body).toEqual(user);
    });

    it('end on logout', async () => {
        const agent = request.agent(appWithUser());

        await agent.post('/auth/login').send({ email: user.email, password: 'right' }).expect(202);
        await agent.get('/auth/logout').expect(200);

        await agent.get('/auth/get').expect(404);
    });

    it('are not started by a wrong password', async () => {
        const agent = request.agent(appWithUser());

        await agent.post('/auth/login').send({ email: user.email, password: 'wrong' }).expect(401);

        await agent.get('/auth/get').expect(404);
    });
});
