// CORS settings. This app's own pages are on the same address as the API, so
// they don't need CORS. Another client, like the React client on its own port
// (localhost:5173), only gets to read the API's responses when the server says that's OK.
// CLIENT_URL in .env.local can list more than one address, split by commas.
import type { CorsOptions } from 'cors';

const origins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const corsOptions: CorsOptions = {
    origin: origins,
    // Lets the client read how long to wait after a 429 from the geo data API.
    exposedHeaders: ['Retry-After'],
};

export default corsOptions;
