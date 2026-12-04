import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      DATABASE_URL: 'postgres://users:users@127.0.0.1:5433/users_api_test',
      TEST_DATABASE_URL: 'postgres://users:users@127.0.0.1:5433/users_api_test',
    },
  },
});
