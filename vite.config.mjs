import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiServer = 'http://localhost:4242';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 3000,
        proxy: {
            '/api': apiServer,
            '/auth': apiServer,
            '/sign-s3': apiServer
        }
    },
    build: {
        outDir: 'build'
    },
    test: {
        environment: 'jsdom',
        setupFiles: './src/setupTests.js'
    }
});
