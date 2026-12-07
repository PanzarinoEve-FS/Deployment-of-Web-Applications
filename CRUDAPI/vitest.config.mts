// The automated tests, from Server-Side-Languages. Run them with `npm test`.
// - pages: the front end, in jsdom (a browser made of JavaScript), with the API calls mocked
// - api: the Express routes, on a MongoDB test database on this computer
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        test: {
          name: 'pages',
          include: ['src/test/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: './src/test/helpers/setup.ts',
        },
      },
      {
        test: {
          name: 'api',
          include: ['server/tests/**/*.test.ts'],
          environment: 'node',
        },
      },
    ],
  },
})
