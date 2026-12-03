import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { test, expect } from 'vitest';
import store from './ducks/store';
import App from './App';

function renderAt(path) {
    return render(
        <Provider store={ store }>
            <MemoryRouter initialEntries={ [path] }>
                <App />
            </MemoryRouter>
        </Provider>
    );
}

test('landing page invites the visitor to sign in', () => {
    renderAt('/');

    expect(screen.getByRole('heading', { name: /take control of your finances/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /sign in/i })[0]).toHaveAttribute('href', '/signin');
});

test('dash redirects to sign-in when no user is logged in', () => {
    renderAt('/dash');

    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/register here/i)).toBeInTheDocument();
});
