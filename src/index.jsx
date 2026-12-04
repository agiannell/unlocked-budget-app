import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, BrowserRouter } from 'react-router';
import { Provider } from 'react-redux';
import store from './ducks/store';
import './css/index.css';
import App from './App';

const Router = import.meta.env.DEV ? HashRouter : BrowserRouter;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={ store }>
      <Router>
        <App />
      </Router>
    </Provider>
  </StrictMode>
);
