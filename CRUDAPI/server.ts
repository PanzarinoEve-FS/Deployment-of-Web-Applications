// Entry point: connects to MongoDB, then starts one server for the API and the Next.js pages.
// Run with `npm run dev`, or `npm run build` and then `npm start`.
// env goes first, so the config files can read .env.local when they load.
import './server/env';

import http from 'http';
import express from 'express';
import next from 'next';
import mongoose from 'mongoose';
import connectDB from './server/config/db';
import api from './server/app';

// Use the PORT from .env.local (Heroku sets its own), or 3000 if it isn't set.
const PORT = Number(process.env.PORT) || 3000;
// npm run dev is development, with hot reload. npm start sets NODE_ENV=production.
const dev = process.env.NODE_ENV !== 'production';

const app = express();
// Don't tell every visitor which framework runs the site.
app.disable('x-powered-by');
// Heroku's router sits in front of the app, so trust the one proxy it adds
// (req.ip, req.protocol and req.secure come from its X-Forwarded headers).
app.set('trust proxy', 1);

// The Express app handles every request the server receives.
const server = http.createServer(app);
// Heroku's router keeps an idle connection open for 90 seconds, so the server
// keeps it a little longer. Otherwise the router could send a request on a
// connection the server just closed.
server.keepAliveTimeout = 95_000;
server.headersTimeout = 96_000;

// Next.js renders the pages. It gets the server too, so hot reload in
// development can use the server's websocket.
const nextApp = next({ dev, httpServer: server, port: PORT });
const handle = nextApp.getRequestHandler();

// In production, a request on http:// goes to the same address on https:// first.
// Heroku's router says which one the visitor used in the X-Forwarded-Proto header.
// npm start on your own computer has no router, so it isn't redirected.
// 308 keeps the method and body, so a POST stays a POST. npm run dev never redirects.
if (!dev) {
    app.use((req, res, nextHandler) => {
        const proto = req.get('x-forwarded-proto')?.split(',')[0].trim();
        if (proto !== 'http') return nextHandler();
        res.redirect(308, `https://${req.headers.host}${req.originalUrl}`);
    });
}

// Every API route lives under /api (server/app.ts), so it can never clash with a page.
app.use('/api', api);
// Every other request is for Next.js: the pages in src/app and the files they need.
app.use((req, res) => handle(req, res));

const start = async () => {
    // Connect to the database first, so the routes never run without it.
    // If MongoDB can't be reached, log why and stop instead of starting a broken server.
    try {
        await connectDB();
    } catch (error) {
        console.error('Could not connect to MongoDB:', error instanceof Error ? error.message : error);
        process.exit(1);
    }

    // Get Next.js ready. In development it builds each page the first time it's opened.
    await nextApp.prepare();

    // No host, so the server listens on every address (Heroku needs that).
    server.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}/`);
    });
};

// Heroku sends SIGTERM every time it restarts the app (sometimes more than once),
// and Ctrl+C sends SIGINT. Stop taking new requests, let the ones in progress
// finish, then disconnect from MongoDB.
let stopping = false;
const shutdown = (signal: NodeJS.Signals) => {
    // Only shut down once, even when the signal comes again.
    if (stopping) return;
    stopping = true;
    console.log(`${signal} received, closing the server`);

    // Don't wait more than 10 seconds for a connection that stays open.
    setTimeout(() => process.exit(0), 10 * 1000).unref();

    server.close(() => {
        mongoose.disconnect().finally(() => process.exit(0));
    });
    // Next.js closes what it has open too, like the hot reload websocket.
    nextApp.close().catch((error: unknown) => console.error(error));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start().catch((error: unknown) => {
    console.error('Could not start the server:', error);
    process.exit(1);
});
