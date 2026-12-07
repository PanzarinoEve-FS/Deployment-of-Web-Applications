// The API at /api, the way server.ts runs it, without the Next.js pages.
import express from 'express';
import api from '../../app';

const app = express();
app.use('/api', api);

export default app;
