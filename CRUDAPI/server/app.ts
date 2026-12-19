// Express application for the API: sets up middleware and connects the routes.
// server.ts mounts this app at /api, so every API route starts with /api and
// can never clash with a Next.js page.
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import routes from './routes';
import passport from './services/passport';
import corsOptions from './config/cors';
import messages from './messages/messages';
import { metadata } from './controllers/responses';

const app = express();

// Don't tell every visitor which framework runs the site. (server.ts turns it
// off too, but an app mounted inside another one keeps its own setting.)
app.disable('x-powered-by');

// Let other clients (CLIENT_URL, like the React client on localhost:5173) call the API from the browser.
// It goes first, so even an error response has the CORS headers.
app.use(cors(corsOptions));

// Parse JSON request bodies into req.body, which POST and PUT need.
app.use(express.json());

// Passport checks logins: its jwt and local strategies are set up in
// server/services/passport.ts, and server/middleware/requireAuth.ts uses them.
app.use(passport.initialize());

// localhost:3000/api reports that the service is running.
app.get('/', (req, res) => {
    res.status(200).json({
        message: messages.SERVICE_UP,
        metadata: {
            method: req.method,
            hostname: req.hostname,
        }
    });
});



// Every route: /users, /auth, /books, /pallettes, /colors and /geo-data, all under /api.
// server/routes/index.ts lists them with their context names.
app.use(routes);

// A request that matched none of the routes above gets a JSON 404.
app.use((req, res) => {
    res.status(404).json({
        message: messages.ROUTE_NOT_FOUND(req.method, req.originalUrl),
        metadata: metadata(req),
    });
});

// Express hands an error handler whatever was thrown, so its fields are read carefully.
const errorField = (error: unknown, key: string): unknown => (
    typeof error === 'object' && error !== null ? (error as Record<string, unknown>)[key] : undefined
);

// Error handler for errors that happen before a route runs, such as a request
// body that isn't valid JSON. Express treats a function with 4 arguments as an
// error handler.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    if (errorField(error, 'type') === 'entity.parse.failed') {
        return res.status(400).json({
            message: messages.INVALID_JSON,
            metadata: metadata(req),
        });
    }

    const status = Number(errorField(error, 'status')) || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({
        // A client error (4xx), such as a body that is too large or a URL that
        // can't be read, gets a general message. Anything else is a server problem.
        message: status < 500 ? messages.BAD_REQUEST : messages.SERVER_ERROR,
        metadata: metadata(req),
    });
});

export default app;
