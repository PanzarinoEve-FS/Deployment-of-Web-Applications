// Vitest + Supertest tests for the rate limit on the Open-Meteo API calls.
// It has its own file so the limit starts from 0.
import request from "supertest"
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest"
import createRateLimiter from "../utils/rateLimiter"
import app from "./helpers/app"
import { startDatabase, stopDatabase } from "./helpers/testDatabase"

// A live lookup gets the same weather every time, so the tests don't call the Open-Meteo API.
vi.mock("../services/geoService", async (importActual) => ({
    ...await importActual<typeof import("../services/geoService")>(),
    ...await import("./helpers/fakeWeather"),
}))

// This file only allows 2 calls, so the 3rd live lookup gets a 429.
// vi.hoisted() runs before the imports, so the config reads it.
vi.hoisted(() => {
    process.env.GEO_API_RATE_LIMIT = "2"
})

beforeAll(() => startDatabase("ratelimit"))
afterAll(() => stopDatabase())

describe("rate limiting the calls to the Open-Meteo API", () => {

    test("the 3rd live lookup gets a 429 with Retry-After", async () => {
        const lookup = () => request(app).get("/api/geo-data?lat=28.5383&lon=-81.3792")

        expect((await lookup()).status).toBe(200)
        expect((await lookup()).status).toBe(200)

        const res = await lookup()
        expect(res.status).toBe(429)
        const wait = Number(res.headers["retry-after"])
        expect(wait).toBeGreaterThanOrEqual(1)
        expect(wait).toBeLessThanOrEqual(60)
        expect(res.body.message).toMatch(/^Too many calls to the geospatial API\. Try again in \d+ seconds?$/)
    })

    test("a bad lat or lon still gets a 400, since it never reaches the API", async () => {
        const res = await request(app).get("/api/geo-data?lat=95&lon=0")

        expect(res.status).toBe(400)
    })

    test("listing the saved geo data isn't limited", async () => {
        const res = await request(app).get("/api/geo-data?limit=1")

        expect(res.status).toBe(200)
    })

    test("calls are let through again once the window has passed", () => {
        vi.useFakeTimers()
        const limiter = createRateLimiter({ limit: 2, windowMs: 1000 })

        expect(limiter.take()).toBe(0)
        expect(limiter.take()).toBe(0)
        // 0 means go. Anything else is how many seconds to wait.
        expect(limiter.take()).toBe(1)

        vi.advanceTimersByTime(1000)
        expect(limiter.take()).toBe(0)
        vi.useRealTimers()
    })
})
