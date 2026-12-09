const express = require('express'),
      cookieSession = require('cookie-session'),
      authCtrl = require('./controllers/authController'),
      userCtrl = require('./controllers/userController'),
      budgetCtrl = require('./controllers/budgetController'),
      transCtrl = require('./controllers/transactionController');

const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;

// The session lives in a signed cookie rather than server memory, because each
// Lambda invocation may run in a different instance.
function createApp({ db, sessionSecret, secureCookies }) {
    const app = express();

    app.set('db', db);
    // Behind CloudFront and API Gateway, so req.secure comes from X-Forwarded-Proto.
    app.set('trust proxy', true);

    app.use(express.json());
    app.use(cookieSession({
        name: 'session',
        secret: sessionSecret,
        maxAge: THIRTY_DAYS_MS,
        httpOnly: true,
        secure: secureCookies,
        sameSite: 'lax'
    }));

    // auth endpoints
    app.post('/auth/register', authCtrl.register);
    app.post('/auth/login', authCtrl.login);
    app.get('/auth/logout', authCtrl.logout);
    app.get('/auth/get', authCtrl.getUser);

    // user endpoints
    app.get('/sign-s3', userCtrl.getSignedUrl);
    app.put('/api/user-info/:user_id', userCtrl.updateUserInfo);
    app.put('/api/user-pic/:user_id', userCtrl.updateProfilePic);

    // group endpoints
    app.post('/api/group', budgetCtrl.createGroup);
    app.post('/api/group-init', budgetCtrl.newUserGroup);
    app.get('/api/groups/:userId', budgetCtrl.getUserGroups);
    app.put('/api/group/:groupId', budgetCtrl.updateGroup);
    app.delete('/api/group/:groupId', budgetCtrl.deleteGroup);

    // category endpoints
    app.post('/api/category', budgetCtrl.createCategory);
    app.get('/api/categories/:groupId', budgetCtrl.getCategories);
    app.get('/api/category-sum/:userId/:groupName', budgetCtrl.categorySum);
    app.get('/api/user-categories/:userId', budgetCtrl.getUserCategories);
    app.get('/api/expense-sum/:userId', budgetCtrl.expenseSum);
    app.put('/api/category/:catId', budgetCtrl.updateCategory);
    app.delete('/api/category/:catId', budgetCtrl.deleteCategory);

    // transaction endpoints
    app.get('/api/transactions/:userId', transCtrl.getUserTransactions);
    app.get('/api/transactions-tracked/:userId', transCtrl.getTrackedTransactions);
    app.get('/api/transactions-untracked/:userId', transCtrl.getUntrackedTransactions);
    app.get('/api/transaction-sum/:catId', transCtrl.getSumByCategory);
    app.post('/api/transaction', transCtrl.createTransaction);
    app.put('/api/transaction/:transId', transCtrl.updateTransaction);
    app.delete('/api/transaction/:transId', transCtrl.deleteTransaction);

    return app;
}

module.exports = { createApp };
