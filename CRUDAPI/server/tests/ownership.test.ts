// Vitest + Supertest tests for 4.9: every pallette and color belongs to a user.
// All the pallette and color routes need a login, and each user can only read
// and change their own. Steve owns the test data, and Bob has his own Sunset
// pallette with one color (tests/fixtures.ts).
import request from "supertest"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import Color from "../models/Color"
import Pallette from "../models/Pallette"
import User from "../models/User"
import * as fixtures from "./fixtures"
import app from "./helpers/app"
import { addOwners, logIn } from "./helpers/login"
import { startDatabase, stopDatabase } from "./helpers/testDatabase"

// Steve's Sunset (2 colors), Steve's Ocean, and Bob's Sunset (1 color).
const STEVE_SUNSET = "a00000000000000000000002"
const STEVE_OCEAN = "a00000000000000000000003"
const BOB_SUNSET = "a00000000000000000000007"
// Steve's Gold (in his Sunset), and Bob's Dark Orange.
const STEVE_GOLD = "c00000000000000000000007"
const BOB_ORANGE = "c00000000000000000000015"
// An ID nobody has.
const UNKNOWN = "a0000000000000000000ffff"
// The fields a new pallette needs besides its name.
const PALLETTE = { Description: "A test pallette", colorTypes: "blue", hexcodes: ["#0000ff"] }

const TOKEN_REQUIRED = 'Log in first, then send the token as "Authorization: Bearer <token>"'

type Auth = { Authorization: string }
let steve: Auth
let bob: Auth

beforeAll(() => startDatabase("ownership"))
afterAll(() => stopDatabase())

// Every test starts with the test data as it is in fixtures.ts, and Steve and Bob logged in.
beforeEach(async () => {
    await Promise.all([Pallette.deleteMany(), Color.deleteMany()])
    await Pallette.insertMany(fixtures.pallettes)
    await Color.insertMany(fixtures.colors)
    await addOwners()
    steve = await logIn("steve")
    bob = await logIn("bob")
})

// How many pallettes and colors are saved, for checking that nothing changed.
const savedCounts = async () => ({ pallettes: await Pallette.countDocuments(), colors: await Color.countDocuments() })

describe("without a login token", () => {

    const routes = [
        ["get", "/api/pallettes"],
        ["get", `/api/pallettes/${STEVE_SUNSET}`],
        ["post", "/api/pallettes"],
        ["put", `/api/pallettes/${STEVE_SUNSET}`],
        ["delete", `/api/pallettes/${STEVE_SUNSET}`],
        ["get", "/api/colors"],
        ["get", `/api/colors/${STEVE_GOLD}`],
        ["post", "/api/colors"],
        ["put", `/api/colors/${STEVE_GOLD}`],
        ["delete", `/api/colors/${STEVE_GOLD}`],
    ] as const

    test.each(routes)("%s %s is a 401, and nothing is sent or changed", async (method, url) => {
        const before = await savedCounts()
        const res = await request(app)[method](url).send({ name: "Sneaky", hexcodes: ["#123456"], pallette: STEVE_SUNSET })

        expect(res.status).toBe(401)
        expect(res.body.message).toBe(TOKEN_REQUIRED)
        expect(res.headers["www-authenticate"]).toBe("Bearer")
        expect(res.body).not.toHaveProperty("data")
        expect(await savedCounts()).toEqual(before)
    })

    test("an :id that isn't a MongoDB ID is still a 401, so the login is checked first", async () => {
        const res = await request(app).get("/api/pallettes/abc")
        expect(res.status).toBe(401)
    })

    test("a made up token, or one that logged out, is a 401 too", async () => {
        const madeUp = await request(app).get("/api/pallettes").set("Authorization", "Bearer not-a-real-token")
        expect(madeUp.status).toBe(401)
        expect(madeUp.body.message).toBe("Your login has expired or is not valid. Log in again")

        const logout = await request(app).post("/api/auth/logout").set(steve)
        expect(logout.status).toBe(200)
        const afterLogout = await request(app).get("/api/colors").set(steve)
        expect(afterLogout.status).toBe(401)
        expect(afterLogout.body).not.toHaveProperty("data")
    })
})

describe("each user only sees their own", () => {

    test("GET /api/pallettes: Steve gets his 6, and Bob gets only his Sunset", async () => {
        const steves = await request(app).get("/api/pallettes").set(steve)
        expect(steves.status).toBe(200)
        expect(steves.body.total).toBe(6)
        expect(steves.body.data.map((p: { user: number }) => p.user)).toEqual([1, 1, 1, 1, 1, 1])
        expect(steves.body.data.map((p: { _id: string }) => p._id)).not.toContain(BOB_SUNSET)

        const bobs = await request(app).get("/api/pallettes").set(bob)
        expect(bobs.status).toBe(200)
        expect(bobs.body.total).toBe(1)
        expect(bobs.body.data).toEqual([expect.objectContaining({ _id: BOB_SUNSET, name: "Sunset", user: 2 })])
    })

    test("GET /api/colors: Steve gets his 14, and Bob gets only his 1", async () => {
        const steves = await request(app).get("/api/colors?limit=100").set(steve)
        expect(steves.status).toBe(200)
        expect(steves.body.total).toBe(14)
        expect(steves.body.data.every((c: { user: number }) => c.user === 1)).toBe(true)

        const bobs = await request(app).get("/api/colors").set(bob)
        expect(bobs.body.total).toBe(1)
        expect(bobs.body.data).toEqual([expect.objectContaining({ _id: BOB_ORANGE, user: 2, pallette: expect.objectContaining({ _id: BOB_SUNSET }) })])
    })

    test("the query string can't reach someone else's: ?user=2 and ?_id= find nothing for Steve", async () => {
        const byUser = await request(app).get("/api/pallettes?user=2").set(steve)
        expect(byUser.status).toBe(200)
        expect(byUser.body.total).toBe(0)
        expect(byUser.body.data).toEqual([])

        const byId = await request(app).get(`/api/colors?_id=${BOB_ORANGE}`).set(steve)
        expect(byId.body.total).toBe(0)
    })

    test("someone else's pallette or color by ID is the same 404 as an ID nobody has", async () => {
        const notYours = await request(app).get(`/api/pallettes/${BOB_SUNSET}`).set(steve)
        const nobodys = await request(app).get(`/api/pallettes/${UNKNOWN}`).set(steve)
        expect(notYours.status).toBe(404)
        expect(notYours.body.message).toBe(`Pallette ${BOB_SUNSET} not found`)
        expect(nobodys.status).toBe(404)
        expect(Object.keys(notYours.body).sort()).toEqual(Object.keys(nobodys.body).sort())

        const color = await request(app).get(`/api/colors/${STEVE_GOLD}`).set(bob)
        expect(color.status).toBe(404)
        expect(color.body.message).toBe(`Color ${STEVE_GOLD} not found`)
    })

    test("your own pallette by ID comes with its colors", async () => {
        const res = await request(app).get(`/api/pallettes/${STEVE_SUNSET}`).set(steve)

        expect(res.status).toBe(200)
        expect(res.body.data).toMatchObject({ _id: STEVE_SUNSET, name: "Sunset", user: 1 })
        expect(res.body.data.color.map((c: { name: string }) => c.name).sort()).toEqual(["Gold", "Sunset Orange"])
    })
})

describe("creating", () => {

    test("a new pallette belongs to whoever is logged in, even if the body says another user", async () => {
        const res = await request(app).post("/api/pallettes").set(bob).send({ ...PALLETTE, name: "Meadow", hexcodes: ["#7cfc00", "#ffd700"], user: 1 })

        expect(res.status).toBe(201)
        expect(res.body.data).toMatchObject({ name: "Meadow", NumberofColors: 2, user: 2 })
        expect(await Pallette.exists({ name: "Meadow", user: 1 })).toBeNull()
    })

    test("each user can use a name once: a 409 for Steve's second Ocean, but Bob can have an Ocean", async () => {
        const again = await request(app).post("/api/pallettes").set(steve).send({ ...PALLETTE, name: "Ocean" })
        expect(again.status).toBe(409)
        expect(again.body.message).toBe('name "Ocean" is already taken')

        const bobs = await request(app).post("/api/pallettes").set(bob).send({ ...PALLETTE, name: "Ocean" })
        expect(bobs.status).toBe(201)
        expect(bobs.body.data).toMatchObject({ name: "Ocean", user: 2 })
        expect(await Pallette.countDocuments({ name: "Ocean" })).toBe(2)
    })

    test("a new color has to go in one of your own pallettes", async () => {
        const yours = await request(app).post("/api/colors").set(steve).send({ name: "Coral", colorType: ["red", "orange"], hexcode: "#ff7f50", opacity: 90, pallette: STEVE_SUNSET, user: 2 })
        expect(yours.status).toBe(201)
        expect(yours.body.data).toMatchObject({ name: "Coral", user: 1, pallette: { _id: STEVE_SUNSET, name: "Sunset" } })

        const before = await savedCounts()
        const notYours = await request(app).post("/api/colors").set(steve).send({ name: "Coral", colorType: ["red"], hexcode: "#ff7f50", opacity: 90, pallette: BOB_SUNSET })
        expect(notYours.status).toBe(400)
        expect(notYours.body.errors).toEqual({ pallette: `pallette ${BOB_SUNSET} does not exist` })
        expect(await savedCounts()).toEqual(before)
    })
})

describe("changing and deleting", () => {

    test("PUT on someone else's pallette is a 404, and it doesn't change", async () => {
        const res = await request(app).put(`/api/pallettes/${BOB_SUNSET}`).set(steve).send({ name: "Taken Over" })

        expect(res.status).toBe(404)
        expect(await Pallette.findById(BOB_SUNSET).lean()).toMatchObject({ name: "Sunset", user: 2 })
    })

    test("PUT on your own pallette works, but can't hand it to someone else or reuse one of your names", async () => {
        const renamed = await request(app).put(`/api/pallettes/${BOB_SUNSET}`).set(bob).send({ name: "Ocean", user: 1 })
        expect(renamed.status).toBe(200)
        expect(renamed.body.data).toMatchObject({ name: "Ocean", user: 2 })

        const reused = await request(app).put(`/api/pallettes/${STEVE_SUNSET}`).set(steve).send({ name: "Ocean" })
        expect(reused.status).toBe(409)
        expect((await Pallette.findById(STEVE_SUNSET).lean())?.name).toBe("Sunset")
    })

    test("PUT can move a color to another of your pallettes, but not into someone else's", async () => {
        const notYours = await request(app).put(`/api/colors/${STEVE_GOLD}`).set(steve).send({ pallette: BOB_SUNSET })
        expect(notYours.status).toBe(400)
        expect(notYours.body.errors).toEqual({ pallette: `pallette ${BOB_SUNSET} does not exist` })
        expect(String((await Color.findById(STEVE_GOLD).lean())?.pallette)).toBe(STEVE_SUNSET)

        const moved = await request(app).put(`/api/colors/${STEVE_GOLD}`).set(steve).send({ pallette: STEVE_OCEAN, user: 2 })
        expect(moved.status).toBe(200)
        expect(moved.body.data).toMatchObject({ name: "Gold", user: 1, pallette: { _id: STEVE_OCEAN, name: "Ocean" } })
    })

    test("PUT on someone else's color is a 404, and it doesn't change", async () => {
        const res = await request(app).put(`/api/colors/${BOB_ORANGE}`).set(steve).send({ opacity: 5 })

        expect(res.status).toBe(404)
        expect((await Color.findById(BOB_ORANGE).lean())?.opacity).toBe(70)
    })

    test("DELETE on someone else's pallette or color is a 404, and nothing is deleted", async () => {
        const before = await savedCounts()

        expect((await request(app).delete(`/api/pallettes/${BOB_SUNSET}`).set(steve)).status).toBe(404)
        expect((await request(app).delete(`/api/colors/${STEVE_GOLD}`).set(bob)).status).toBe(404)
        expect(await savedCounts()).toEqual(before)
    })

    test("DELETE on your own pallette deletes its colors, and leaves Bob's Sunset alone", async () => {
        const res = await request(app).delete(`/api/pallettes/${STEVE_SUNSET}`).set(steve)

        expect(res.status).toBe(200)
        expect(res.body.message).toBe("Pallette deleted along with 2 colors")
        expect(await Color.countDocuments({ pallette: STEVE_SUNSET })).toBe(0)
        expect(await Pallette.exists({ _id: BOB_SUNSET })).not.toBeNull()
        expect(await Color.exists({ _id: BOB_ORANGE })).not.toBeNull()
    })
})

describe("the user model's relationships", () => {

    test("a user's pallettes and colors virtuals find what they own", async () => {
        const steveWithData = await User.findOne({ id: 1 }).populate(["pallettes", "colors"])
        const bobWithData = await User.findOne({ id: 2 }).populate(["pallettes", "colors"])

        expect(steveWithData?.get("pallettes")).toHaveLength(6)
        expect(steveWithData?.get("colors")).toHaveLength(14)
        expect(bobWithData?.get("pallettes").map((p: { name: string }) => p.name)).toEqual(["Sunset"])
        expect(bobWithData?.get("colors").map((c: { name: string }) => c.name)).toEqual(["Dark Orange"])
    })

    test("deleting an account deletes its pallettes and colors, and nobody else's", async () => {
        const res = await request(app).delete("/api/users/2").set(bob)

        expect(res.status).toBe(200)
        expect(await Pallette.countDocuments({ user: 2 })).toBe(0)
        expect(await Color.countDocuments({ user: 2 })).toBe(0)
        expect(await savedCounts()).toEqual({ pallettes: 6, colors: 14 })
    })
})

describe("all 5 REST methods work for a logged in user", () => {

    test("create, read, update and delete a pallette and a color", async () => {
        const created = await request(app).post("/api/pallettes").set(bob).send({ name: "Lilac", Description: "Soft purples", colorTypes: "purple", hexcodes: ["#c8a2c8"] })
        expect(created.status).toBe(201)
        const palletteId = created.body.data._id

        const color = await request(app).post("/api/colors").set(bob).send({ name: "Lilac", colorType: ["purple"], hexcode: "#c8a2c8", opacity: 80, pallette: palletteId })
        expect(color.status).toBe(201)
        const colorId = color.body.data._id

        const list = await request(app).get("/api/pallettes").set(bob)
        expect(list.body.data.map((p: { name: string }) => p.name)).toEqual(["Lilac", "Sunset"])

        const one = await request(app).get(`/api/pallettes/${palletteId}`).set(bob)
        expect(one.body.data.color.map((c: { _id: string }) => c._id)).toEqual([colorId])

        const updated = await request(app).put(`/api/pallettes/${palletteId}`).set(bob).send({ hexcodes: ["#c8a2c8", "#b666d2"] })
        expect(updated.status).toBe(200)
        expect(updated.body.data.NumberofColors).toBe(2)

        const recolored = await request(app).put(`/api/colors/${colorId}`).set(bob).send({ opacity: 40 })
        expect(recolored.status).toBe(200)
        expect(recolored.body.data.opacity).toBe(40)

        expect((await request(app).delete(`/api/colors/${colorId}`).set(bob)).status).toBe(200)
        const deleted = await request(app).delete(`/api/pallettes/${palletteId}`).set(bob)
        expect(deleted.status).toBe(200)
        expect(deleted.body.message).toBe("Pallette deleted along with 0 colors")

        const after = await request(app).get("/api/pallettes").set(bob)
        expect(after.body.data.map((p: { name: string }) => p.name)).toEqual(["Sunset"])
    })
})
