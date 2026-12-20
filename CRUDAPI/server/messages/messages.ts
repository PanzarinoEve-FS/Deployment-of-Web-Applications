// Messages module: every message the users, login, pallettes, colors and geo data code sends back.
// Messages that include a value, like an ID, are functions that take that value.
// {VALUE} in a validation message is filled in by Mongoose.
const messages = {
    // App (server/app.ts)
    SERVICE_UP: 'Service is up',
    ROUTE_NOT_FOUND: (method: string, url: string) => `${method} ${url} is not a route`,
    INVALID_JSON: 'Request body is not valid JSON',
    BAD_REQUEST: 'The request could not be processed',

    // Errors for every collection (server/controllers/responses.ts, server/middleware/validateId.ts, validateUserId.ts)
    INVALID_ID: (id: string) => `${id} is not a valid ID`,
    INVALID_VALUE: (field: string, kind: string, value: unknown) => `${field} must be a valid ${kind} (got ${JSON.stringify(value)})`,
    VALIDATION_FAILED: 'Validation failed',
    ALREADY_TAKEN: (field: string, value: unknown) => `${field} "${String(value)}" is already taken`,
    SERVER_ERROR: 'Something went wrong on the server',

    // User responses (server/controllers/userController.ts)
    USERS_FOUND: 'Get all users',
    USER_FOUND: 'Get user by ID',
    USER_CREATED: 'User created',
    USER_UPDATED: 'User updated',
    USER_DELETED: 'User deleted',
    USER_NOT_FOUND: (id: string) => `User ${id} not found`,
    USER_NO_FIELDS: 'Send at least one field to change: fname, lname, email, username or password',
    NOT_YOUR_ACCOUNT: 'You can only change your own account',

    // User validation (server/utils/userRules.ts)
    FIELD_REQUIRED: (field: string) => `${field} is required`,
    FIELD_NOT_TEXT: (field: string) => `${field} must be text`,
    FIELD_TOO_LONG: (field: string, max: number) => `${field} must be ${max} characters or fewer`,
    EMAIL_INVALID: 'email must be a valid email address, like ada@example.com',
    USERNAME_INVALID: 'username must be 3 to 30 letters, numbers, dots, dashes or underscores',
    PASSWORD_TOO_SHORT: 'password must be at least 6 characters',

    // Signing up, logging in and logging out (server/controllers/authController.ts, server/middleware/requireAuth.ts)
    SIGNED_UP: 'Signed up and logged in',
    LOGGED_IN: 'Logged in',
    LOGGED_OUT: "Logged out. This token doesn't work anymore",
    PROFILE_FOUND: 'Get my profile',
    LOGIN_FIELDS_REQUIRED: 'username (or email) and password are required',
    LOGIN_FAILED: 'Wrong username or password',
    TOKEN_REQUIRED: 'Log in first, then send the token as "Authorization: Bearer <token>"',
    TOKEN_INVALID: 'Your login has expired or is not valid. Log in again',

    // Pallette responses (server/controllers/palletteController.ts)
    PALLETTES_FOUND: 'Get all pallettes',
    PALLETTE_FOUND: 'Get pallette by ID',
    PALLETTE_CREATED: 'Pallette created',
    PALLETTE_UPDATED: 'Pallette updated',
    PALLETTE_DELETED: (colorCount: number) => `Pallette deleted along with ${colorCount} ${colorCount === 1 ? 'color' : 'colors'}`,
    PALLETTE_NOT_FOUND: (id: string) => `Pallette ${id} not found`,

    // Color responses (server/controllers/colorController.ts)
    ALL_COLORS_FOUND: 'Get all colors',
    COLOR_FOUND: 'Get color by ID',
    COLOR_CREATED: 'Color created',
    COLOR_UPDATED: 'Color updated',
    COLOR_DELETED: 'Color deleted',
    COLOR_NOT_FOUND: (id: string) => `Color ${id} not found`,

    // Pallette validation (server/models/Pallette.ts)
    PALLETTE_NAME_REQUIRED: 'name is required',
    PALLETTE_NAME_TOO_SHORT: 'name must be at least 2 characters',
    PALLETTE_NAME_TOO_LONG: 'name must be 30 characters or fewer',
    DESCRIPTION_REQUIRED: 'Description is required',
    DESCRIPTION_TOO_LONG: 'Description must be 255 characters or fewer',
    COLOR_TYPES_REQUIRED: 'colorTypes is required',
    COLOR_TYPES_TOO_SHORT: 'colorTypes must be at least 2 characters',
    COLOR_TYPES_TOO_LONG: 'colorTypes must be 999 characters or fewer',
    HEXCODES_REQUIRED: 'hexcodes must list at least one hex code, like ["#ff4500"]',
    HEXCODE_IN_LIST_INVALID: '"{VALUE}" is not a 6-digit hex code',
    NUMBER_OF_COLORS_TOO_HIGH: 'A pallette can have 999 hexcodes at most',

    // Color validation (server/models/Color.ts)
    COLOR_NAME_REQUIRED: 'name is required',
    COLOR_NAME_TOO_LONG: 'name must be 20 characters or fewer',
    TYPE_INVALID: '"{VALUE}" is not a color type',
    COLOR_TYPE_INVALID_COUNT: 'colorType must list 1 or 2 different types',
    HEXCODE_REQUIRED: 'hexcode is required',
    INVALID_HEX_CODE: 'hexcode must be 6 hex digits, like #ff0000',
    OPACITY_REQUIRED: 'opacity must be a number from 0 to 100',
    OPACITY_TOO_LOW: 'opacity cannot be less than 0',
    OPACITY_TOO_HIGH: 'opacity cannot be more than 100',
    PALLETTE_REQUIRED: 'pallette is required',
    // A pallette or color always gets its user from the login token, so this only shows up if that's missing.
    OWNER_REQUIRED: 'user is required',
    PALLETTE_MISSING: 'pallette {VALUE} does not exist',

    // Query strings on the getAll routes (server/utils/queryPipeline.ts)
    QUERY_UNKNOWN_FIELD: (field: string, fields: string[]) => `"${field}" is not a field. Use one of: ${fields.join(', ')}`,
    QUERY_FIELD_LEFT_OUT: (key: string, field: string) => `${key} uses ${field}, but a select before it left ${field} out`,
    QUERY_UNKNOWN_OPERATOR: (operator: string) => `${operator} is not a query operator. Use one of: eq, ne, gt, gte, lt, lte, in, nin`,
    QUERY_BAD_KEY: (key: string) => `${key} is not something a query string can use`,
    QUERY_EMPTY_VALUE: (key: string) => `${key} needs a value`,
    QUERY_NOT_A_NUMBER: (key: string, value: string) => `${key} must be a number (got "${value}")`,
    QUERY_NOT_A_DATE: (key: string, value: string) => `${key} must be a date, like 2026-11-15 (got "${value}")`,
    QUERY_NOT_AN_ID: (key: string, value: string) => `${key} must be a MongoDB ID (got "${value}")`,
    QUERY_SORT_TWICE: (field: string) => `sort has ${field} in it more than once`,
    QUERY_SELECT_MIX: 'select can list fields to show, or fields to leave out with a -, but not both',
    QUERY_KEY_TWICE: (key: string) => `${key} is in the query string more than once`,
    QUERY_LIMIT_INVALID: (max: number) => `limit must be a whole number from 1 to ${max}`,
    QUERY_SKIP_INVALID: 'skip must be a whole number, 0 or more',
    QUERY_PAGE_INVALID: 'page must be a whole number, 1 or more',
    QUERY_PAGE_AND_SKIP: 'page does the skipping, so use page or skip, not both',

    // Geo data responses (server/controllers/geoDataController.ts)
    GEO_DATA_FETCHED: 'Live geo data from the Open-Meteo API',
    GEO_DATA_SAVED: 'Geo data saved',
    GEO_DATA_FOUND: 'Get all geo data',
    GEO_DATA_FOUND_BY_ID: 'Get geo data by ID',
    GEO_DATA_NOT_FOUND: (id: string) => `Geo data ${id} not found`,

    // Live lookups: GET /api/geo-data?lat=...&lon=... (server/controllers/geoDataController.ts)
    GEO_LOCATION_REQUIRED: 'A live lookup needs both lat and lon, like ?lat=28.5383&lon=-81.3792',
    GEO_LAT_INVALID: (value: string) => `lat must be a number from -90 to 90 (got "${value}")`,
    GEO_LON_INVALID: (value: string) => `lon must be a number from -180 to 180 (got "${value}")`,
    GEO_NAME_INVALID: 'name must be 1 to 100 characters',
    GEO_LIVE_EXTRA_KEYS: (keys: string[]) => `A live lookup only takes lat, lon and name (also got ${keys.join(', ')})`,

    // Calls to the Open-Meteo API (server/services/geoService.ts)
    GEO_API_RATE_LIMITED: (seconds: number) => `Too many calls to the geospatial API. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`,
    GEO_API_FAILED: (status: number, reason?: string) => `The geospatial API answered with an error (${status})${reason ? `: ${reason}` : ''}`,
    GEO_API_UNREACHABLE: 'Could not reach the geospatial API',
    GEO_API_TIMEOUT: (ms: number) => `The geospatial API did not answer within ${ms / 1000} seconds`,
    GEO_API_BAD_DATA: 'The geospatial API sent back data this app could not read',

    // Geo data validation (server/models/GeoData.ts)
    GEO_NAME_TOO_LONG: 'name must be 100 characters or fewer',
    LATITUDE_REQUIRED: 'latitude is required',
    LATITUDE_OUT_OF_RANGE: 'latitude must be from -90 to 90',
    LONGITUDE_REQUIRED: 'longitude is required',
    LONGITUDE_OUT_OF_RANGE: 'longitude must be from -180 to 180',
    HUMIDITY_OUT_OF_RANGE: 'humidity must be from 0 to 100',
    WIND_SPEED_TOO_LOW: 'windSpeed cannot be less than 0',
    WEATHER_CODE_OUT_OF_RANGE: 'weatherCode must be from 0 to 99',
};

export default messages;
