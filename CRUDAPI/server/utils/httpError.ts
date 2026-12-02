// An error that knows which status code to answer with, like 400 for a bad
// query string or 502 when the geospatial API fails.
// handleError() in server/controllers/responses.ts sends it back as JSON.
export type HttpError = Error & { status: number };

const httpError = (status: number, message: string): HttpError => Object.assign(new Error(message), { name: 'HttpError', status });

// true when the error was made with httpError().
export const isHttpError = (error: unknown): error is HttpError => (
    error instanceof Error && error.name === 'HttpError' && 'status' in error && typeof error.status === 'number'
);

export default httpError;
