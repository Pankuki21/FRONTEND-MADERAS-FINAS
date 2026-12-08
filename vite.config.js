import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({

  plugins: [react()],

  // Configuración del servidor frontend
  server: {

    port: 5173,
    strictPort: true,

    // Comunicación con API Gateway
    proxy: {

      '/maderas-finas-api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true
      },

      '/swagger-ui.html': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true
      },

      '/swagger-ui': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true
      },

      '/v3/api-docs': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true
      }

    }

  },

  test: {

    globals: true,

    environment: 'jsdom',

    include: [
      'tests/**/*.spec.js',
      'tests/**/*.spec.jsx',
      'tests/**/*.test.js',
      'tests/**/*.test.jsx'
    ],

    clearMocks: true,

    restoreMocks: true,

    testTimeout: 10000,

    coverage: {

      provider: 'v8',

      reporter: [
        'text',
        'html',
        'json',
        'lcov'
      ],

      reportsDirectory: './coverage',

      include: [
        'src/**/*.js',
        'src/**/*.jsx'
      ],

      exclude: [
        'src/main.jsx',
        'node_modules/**',
        'tests/**',
        'dist/**',
        'coverage/**'
      ]

    }

  }

});