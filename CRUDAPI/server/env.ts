// Loads .env.local (and the other .env files) into process.env, the same way Next.js does.
// server.ts and server/data/seed.ts import this first, so the config files
// (auth, cors, geoApi, db) can read the variables when they load.
// A variable that's already set, like one of Heroku's Config Vars, is never replaced.
import { loadEnvConfig } from '@next/env';

// npm run dev reads .env.development.local, .env.local, .env.development and .env.
// npm start (NODE_ENV=production) reads the .production files instead of the .development ones.
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production');
