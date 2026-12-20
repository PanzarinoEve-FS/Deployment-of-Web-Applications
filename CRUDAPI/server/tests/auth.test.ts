// Vitest + Supertest tests for the users routes, signing up, logging in, and CORS.
import bcrypt from "bcrypt"
import crypto from "crypto"
import { promises as fs } from "fs"
import jwt from "jsonwebtoken"
import path from "path"
import request from "supertest"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import authConfig from "../config/auth"
import User from "../models/User"
import { sessionsFolder } from "../services/sessionService"
import { hashPassword } from "../utils/password"
import app from "./helpers/app"
import { resetUsers, savedUsers, startDatabase, stopDatabase } from "./helpers/testDatabase"

let password: string

// Every user in a response has these too.
const dates = { created_at: expect.any(String), updated_at: expect.any(String) }

// A bcrypt hash with a cost of 10, the way hashPassword() saves a password.
const BCRYPT_HASH = /^\$2b\$10\$[./A-Za-z0-9]{53}$/
// A token's own id (its jti), which is its session's id: a random UUID, like "3b241101-e2bb-4255-8caf-4136c566a962".
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

// Log in and return the token.
const loginAs = async (username: string, password = "password123"): Promise<string | undefined> => {
    const res = await request(app).post("/api/auth/login").send({ username, password })
    return res.body.token
}

// The token by itself, for a test that sends it without "Bearer ". The test stops here if the login didn't work.
const tokenFor = async (username: string): Promise<string> => {
    const token = await loginAs(username)
    if (!token) throw new Error(`${username} couldn't log in`)
    return token
}

// The file a token's session is saved in on the server, and the user ids of every saved session.
const sessionFile = (token: string) => path.join(sessionsFolder(), `${(jwt.decode(token) as jwt.JwtPayload).jti}.json`)
const savedSessions = async (): Promise<number[]> => {
    const names = await fs.readdir(sessionsFolder()).catch(() => [] as string[])
    const files = names.filter((name) => name.endsWith(".json"))
    return Promise.all(files.map(async (name) => JSON.parse(await fs.readFile(path.join(sessionsFolder(), name), "utf8")).user_id))
}

const newUser = {
    fname: "Ada",
    lname: "Lovelace",
    email: "ada@example.com",
    username: "ada",
    password: "password123"
}

beforeAll(async () => {
    await startDatabase("auth")
    password = await hashPassword("password123")
})
afterAll(() => stopDatabase())

// Put back anything a test spied on, like bcrypt.compare.
afterEach(() => vi.restoreAllMocks())

// Every test starts with Steve and Bob.
beforeEach(() => resetUsers([
    { id: 1, fname: "Steve", lname: "Smith", email: "steve@example.com", username: "steve", password },
    { id: 2, fname: "Bob", lname: "Jones", email: "bob@example.com", username: "bob", password },
]))

describe("POST /api/users (sign up)", () => {

    test("201 with the new user, and the password is saved as a hash, never sent back", async () => {
        const res = await request(app).post("/api/users").send(newUser)

        expect(res.status).toBe(201)
        expect(res.body.message).toBe("User created")
        expect(res.body.data).toEqual({ id: 3, fname: "Ada", lname: "Lovelace", email: "ada@example.com", username: "ada", ...dates })

        const saved = (await savedUsers())[2]
        expect(saved.password).not.toBe("password123")
        expect(saved.password).toMatch(BCRYPT_HASH)
        expect(await bcrypt.compare("password123", saved.password)).toBe(true)
    })

    test("trims the fields and lowercases the email", async () => {
        const res = await request(app).post("/api/users").send({ ...newUser, fname: "  Ada ", email: " ADA@Example.COM " })

        expect(res.status).toBe(201)
        expect(res.body.data.fname).toBe("Ada")
        expect(res.body.data.email).toBe("ada@example.com")
    })

    test("400 with a message for every missing field", async () => {
        const res = await request(app).post("/api/users").send({})

        expect(res.status).toBe(400)
        expect(res.body.message).toBe("Validation failed")
        expect(res.body.errors).toEqual({
            fname: "fname is required",
            lname: "lname is required",
            email: "email is required",
            username: "username is required",
            password: "password is required"
        })
    })

    test("400 for a bad email, username and password, and a name that isn't text", async () => {
        const res = await request(app).post("/api/users").send({ ...newUser, fname: 5, email: "ada", username: "a!", password: "short" })

        expect(res.status).toBe(400)
        expect(res.body.errors).toEqual({
            fname: "fname must be text",
            email: "email must be a valid email address, like ada@example.com",
            username: "username must be 3 to 30 letters, numbers, dots, dashes or underscores",
            password: "password must be at least 6 characters"
        })
        expect(await savedUsers()).toHaveLength(2)
    })

    test("a password needs at least 6 characters: 5 gets a 400, and 6 is enough to sign up and log in", async () => {
        const tooShort = await request(app).post("/api/auth/signup").send({ ...newUser, password: "abcde" })
        expect(tooShort.status).toBe(400)
        expect(tooShort.body.errors).toEqual({ password: "password must be at least 6 characters" })
        expect(await savedUsers()).toHaveLength(2)

        const enough = await request(app).post("/api/auth/signup").send({ ...newUser, password: "abcdef" })
        expect(enough.status).toBe(201)
        const login = await request(app).post("/api/auth/login").send({ username: "ada", password: "abcdef" })
        expect(login.status).toBe(200)

        // Changing it later has the same rule.
        const auth = { Authorization: `Bearer ${login.body.token}` }
        const shortChange = await request(app).put("/api/users/3").set(auth).send({ password: "12345" })
        expect(shortChange.status).toBe(400)
        expect(shortChange.body.errors).toEqual({ password: "password must be at least 6 characters" })
        expect((await request(app).put("/api/users/3").set(auth).send({ password: "123456" })).status).toBe(200)
    })

    test("409 when the username or email is taken, in any case", async () => {
        const takenUsername = await request(app).post("/api/users").send({ ...newUser, username: "STEVE" })
        expect(takenUsername.status).toBe(409)
        expect(takenUsername.body.message).toBe('username "STEVE" is already taken')
        expect(takenUsername.body.errors).toHaveProperty("username")

        const takenEmail = await request(app).post("/api/users").send({ ...newUser, email: "Bob@example.com" })
        expect(takenEmail.status).toBe(409)
        expect(takenEmail.body.message).toBe('email "bob@example.com" is already taken')
        expect(await savedUsers()).toHaveLength(2)
    })
})

describe("POST /api/auth/signup", () => {

    test("201 with a token and the new user, and the token works right away", async () => {
        const res = await request(app).post("/api/auth/signup").send(newUser)

        expect(res.status).toBe(201)
        expect(res.body.message).toBe("Signed up and logged in")
        expect(res.body.user_id).toBe(3)
        expect(res.body.expiresIn).toBe(authConfig.expiresIn)
        expect(res.body.data).toEqual({ id: 3, fname: "Ada", lname: "Lovelace", email: "ada@example.com", username: "ada", ...dates })

        const payload = jwt.verify(res.body.token, authConfig.secret) as jwt.JwtPayload
        expect(payload.sub).toBe("3")
        expect(payload.username).toBe("ada")
        expect(payload.jti).toMatch(UUID)

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${res.body.token}`)
        expect(me.status).toBe(200)
        expect(me.body.data.username).toBe("ada")
    })

    test("the password is saved as a bcrypt hash, and logging in with it works", async () => {
        const res = await request(app).post("/api/auth/signup").send({ ...newUser, email: " ADA@Example.COM " })
        expect(res.status).toBe(201)

        const saved = (await savedUsers())[2]
        expect(saved.email).toBe("ada@example.com")
        expect(saved.password).toMatch(BCRYPT_HASH)
        expect(await bcrypt.compare("password123", saved.password)).toBe(true)
        expect(await loginAs("ada")).toEqual(expect.any(String))
    })

    test("the same rules as POST /api/users: 400 for missing or bad fields, 409 for a taken email, and never a token", async () => {
        const missing = await request(app).post("/api/auth/signup").send({ email: "ada@example.com" })
        expect(missing.status).toBe(400)
        expect(missing.body.errors).toEqual({
            fname: "fname is required",
            lname: "lname is required",
            username: "username is required",
            password: "password is required"
        })

        const badEmail = await request(app).post("/api/auth/signup").send({ ...newUser, email: "ada@example" })
        expect(badEmail.status).toBe(400)
        expect(badEmail.body.errors).toEqual({ email: "email must be a valid email address, like ada@example.com" })

        const taken = await request(app).post("/api/auth/signup").send({ ...newUser, email: "STEVE@example.com" })
        expect(taken.status).toBe(409)
        expect(taken.body.message).toBe('email "steve@example.com" is already taken')

        for (const res of [missing, badEmail, taken]) expect(res.body.token).toBeUndefined()
        expect(await savedUsers()).toHaveLength(2)
    })

    test("two sign-ups with the same username at the same moment: one gets 201, the other 409", async () => {
        const [first, second] = await Promise.all([
            request(app).post("/api/auth/signup").send(newUser),
            request(app).post("/api/auth/signup").send({ ...newUser, email: "ada.two@example.com" }),
        ])

        expect([first.status, second.status].sort()).toEqual([201, 409])
        const loser = first.status === 409 ? first : second
        expect(loser.body.message).toBe('username "ada" is already taken')
        expect(loser.body.token).toBeUndefined()
        expect(await savedUsers()).toHaveLength(3)
    })

    test("500 when the new account's session can't be saved, and the account isn't kept, so signing up again works", async () => {
        vi.spyOn(fs, "rename").mockRejectedValueOnce(Object.assign(new Error("The disk is full"), { code: "ENOSPC" }))

        const failed = await request(app).post("/api/auth/signup").send(newUser)
        expect(failed.status).toBe(500)
        expect(failed.body.token).toBeUndefined()
        expect((await savedUsers()).map((user) => user.username)).toEqual(["steve", "bob"])
        expect(await fs.readdir(sessionsFolder())).toEqual([])

        const again = await request(app).post("/api/auth/signup").send(newUser)
        expect(again.status).toBe(201)
        expect(again.body.data.username).toBe("ada")
        expect(await savedSessions()).toEqual([again.body.user_id])
    })
})

describe("POST /api/auth/login", () => {

    test("200 with a token and the user, logging in with a username", async () => {
        const res = await request(app).post("/api/auth/login").send({ username: "steve", password: "password123" })

        expect(res.status).toBe(200)
        expect(res.body.message).toBe("Logged in")
        expect(res.body.user_id).toBe(1)
        expect(res.body.data).toEqual({ id: 1, fname: "Steve", lname: "Smith", email: "steve@example.com", username: "steve", ...dates })

        const payload = jwt.verify(res.body.token, authConfig.secret) as jwt.JwtPayload
        expect(payload.sub).toBe("1")
        expect(payload.username).toBe("steve")
        expect(payload.jti).toMatch(UUID)
    })

    test("/signin is the same route, by its name in the class video", async () => {
        const res = await request(app).post("/api/auth/signin").send({ username: "steve", password: "password123" })

        expect(res.status).toBe(200)
        expect(res.body.message).toBe("Logged in")
        expect(res.body.user_id).toBe(1)
        expect(res.body.token).toEqual(expect.any(String))
    })

    test("every login gets a token with its own id", async () => {
        const first = jwt.decode(await tokenFor("steve")) as jwt.JwtPayload
        const second = jwt.decode(await tokenFor("steve")) as jwt.JwtPayload

        expect(first.jti).toMatch(UUID)
        expect(second.jti).toMatch(UUID)
        expect(first.jti).not.toBe(second.jti)
    })

    test("200 logging in with an email, in any case", async () => {
        const res = await request(app).post("/api/auth/login").send({ email: "BOB@example.com", password: "password123" })

        expect(res.status).toBe(200)
        expect(res.body.data.username).toBe("bob")
    })

    test("401 with the same message for a wrong password and an unknown user", async () => {
        const wrongPassword = await request(app).post("/api/auth/login").send({ username: "steve", password: "password124" })
        const unknownUser = await request(app).post("/api/auth/login").send({ username: "nobody", password: "password123" })

        expect(wrongPassword.status).toBe(401)
        expect(unknownUser.status).toBe(401)
        expect(wrongPassword.body.message).toBe("Wrong username or password")
        expect(unknownUser.body.message).toBe("Wrong username or password")
        expect(wrongPassword.body.token).toBeUndefined()
    })

    test("a username that doesn't exist still gets a bcrypt check, so it takes as long as a wrong password", async () => {
        const compare = vi.spyOn(bcrypt, "compare")
        const res = await request(app).post("/api/auth/login").send({ username: "nobody", password: "password123" })

        expect(res.status).toBe(401)
        expect(compare).toHaveBeenCalledTimes(1)
        expect(compare).toHaveBeenCalledWith("password123", expect.stringMatching(BCRYPT_HASH))
    })

    test("400 when the username or password is missing", async () => {
        const res = await request(app).post("/api/auth/login").send({ username: "steve" })

        expect(res.status).toBe(400)
        expect(res.body.message).toBe("username (or email) and password are required")
    })

    test("400 when the username and password are only in the query string, since passwords don't belong in URLs", async () => {
        const res = await request(app).post("/api/auth/login?username=steve&password=password123")

        expect(res.status).toBe(400)
        expect(res.body.message).toBe("username (or email) and password are required")
        expect(res.body.token).toBeUndefined()
    })
})

describe("GET /api/auth/me", () => {

    test("200 with the logged in user", async () => {
        const token = await loginAs("bob")
        const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)

        expect(res.status).toBe(200)
        expect(res.body.message).toBe("Get my profile")
        expect(res.body.data).toEqual({ id: 2, fname: "Bob", lname: "Jones", email: "bob@example.com", username: "bob", ...dates })
    })

    test("401 without a token", async () => {
        const res = await request(app).get("/api/auth/me")

        expect(res.status).toBe(401)
        expect(res.headers["www-authenticate"]).toBe("Bearer")
        expect(res.body.message).toBe('Log in first, then send the token as "Authorization: Bearer <token>"')
    })

    test("401 with a token that's made up, signed with another secret, or expired", async () => {
        const otherSecret = jwt.sign({ username: "steve" }, "not-the-secret", { subject: "1" })
        const expired = jwt.sign({ username: "steve", exp: Math.floor(Date.now() / 1000) - 60 }, authConfig.secret, { subject: "1" })

        for (const token of ["made-up", otherSecret, expired]) {
            const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
            expect(res.status).toBe(401)
            expect(res.body.message).toBe("Your login has expired or is not valid. Log in again")
        }
    })

    test("401 for a token that isn't signed at all (alg: none)", async () => {
        // Anyone could make this: a header and a payload, with no signature after the last dot.
        const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url")
        const unsigned = `${part({ alg: "none", typ: "JWT" })}.${part({ sub: "1", username: "steve" })}.`

        const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${unsigned}`)
        expect(res.status).toBe(401)
        expect(res.body.message).toBe("Your login has expired or is not valid. Log in again")
    })

    test("the word Bearer can be in any case", async () => {
        const token = await loginAs("bob")
        const res = await request(app).get("/api/auth/me").set("Authorization", `bearer ${token}`)

        expect(res.status).toBe(200)
        expect(res.body.data.username).toBe("bob")
    })

    test("just the token works too, without the word Bearer (the way the class video's code reads it)", async () => {
        const token = await tokenFor("bob")
        const me = await request(app).get("/api/auth/me").set("Authorization", token)

        expect(me.status).toBe(200)
        expect(me.body.data.username).toBe("bob")

        // The protected routes take it the same way: Bob is logged in, but account 1 is Steve's.
        const notYours = await request(app).put("/api/users/1").set("Authorization", token).send({ lname: "Rogers" })
        expect(notYours.status).toBe(403)
    })

    test("401 when the Authorization header has something that isn't a token", async () => {
        const token = await tokenFor("bob")

        // Another scheme, the word Bearer by itself, and a token with a typo in the scheme.
        for (const header of ["Basic Ym9iOnBhc3N3b3JkMTIz", "Bearer", `Bearr ${token}`]) {
            const res = await request(app).get("/api/auth/me").set("Authorization", header)
            expect(res.status).toBe(401)
            expect(res.headers["www-authenticate"]).toBe("Bearer")
            expect(res.body.message).toBe("Your login has expired or is not valid. Log in again")
            expect(res.body.data).toBeUndefined()
        }
    })
})

describe("POST /api/auth/logout", () => {

    const logout = (token: string, path = "/api/auth/logout") =>
        request(app).post(path).set("Authorization", `Bearer ${token}`)

    test("200, and the token stops working right away, before it runs out", async () => {
        const token = await tokenFor("bob")
        const res = await logout(token)

        expect(res.status).toBe(200)
        expect(res.body.message).toBe("Logged out. This token doesn't work anymore")

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
        expect(me.status).toBe(401)
        expect(me.body.message).toBe("Your login has expired or is not valid. Log in again")

        const change = await request(app).put("/api/users/2").set("Authorization", `Bearer ${token}`).send({ lname: "Changed" })
        expect(change.status).toBe(401)
        expect((await savedUsers())[1].lname).toBe("Jones")
    })

    test("only that login is logged out: another login, like on a phone, keeps working", async () => {
        const laptop = await tokenFor("bob")
        const phone = await tokenFor("bob")
        await logout(laptop)

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${phone}`)
        expect(me.status).toBe(200)
        expect(me.body.data.username).toBe("bob")
    })

    test("401 without a token, and 401 the second time a token is logged out (it's already off)", async () => {
        const none = await request(app).post("/api/auth/logout")
        expect(none.status).toBe(401)
        expect(none.headers["www-authenticate"]).toBe("Bearer")
        expect(none.body.message).toBe('Log in first, then send the token as "Authorization: Bearer <token>"')

        const token = await tokenFor("bob")
        expect((await logout(token)).status).toBe(200)
        const again = await logout(token)
        expect(again.status).toBe(401)
        expect(again.body.message).toBe("Your login has expired or is not valid. Log in again")
    })

    test("/signout is the same route, and so is just the token without the word Bearer", async () => {
        const token = await tokenFor("bob")
        const res = await request(app).post("/api/auth/signout").set("Authorization", token)
        expect(res.status).toBe(200)

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
        expect(me.status).toBe(401)
    })

    test("logging in saves a session file on the server, and logging out deletes it", async () => {
        const token = await tokenFor("bob")
        const { jti, exp } = jwt.decode(token) as jwt.JwtPayload
        const file = sessionFile(token)

        // The session ends when the token does. Only the server can read the file.
        expect(JSON.parse(await fs.readFile(file, "utf8"))).toEqual({
            sid: jti,
            user_id: 2,
            created_at: expect.any(String),
            expires_at: new Date(exp! * 1000).toISOString(),
        })
        expect((await fs.stat(file)).mode & 0o777).toBe(0o600)

        expect((await logout(token)).status).toBe(200)
        await expect(fs.access(file)).rejects.toThrow()
    })

    test("a token whose session file is gone gets 401, like after the server restarts", async () => {
        const token = await tokenFor("bob")
        await fs.rm(sessionsFolder(), { recursive: true, force: true })

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
        expect(me.status).toBe(401)
        expect(me.body.message).toBe("Your login has expired or is not valid. Log in again")

        // Logging in again makes a new session.
        const again = await tokenFor("bob")
        expect((await request(app).get("/api/auth/me").set("Authorization", `Bearer ${again}`)).status).toBe(200)
    })

    test("a session only works for its own user, even in a token signed with the secret", async () => {
        const { jti } = jwt.decode(await tokenFor("bob")) as jwt.JwtPayload
        // Bob's session id, in a token that says it's Steve (user 1).
        const mixed = jwt.sign({ username: "steve" }, authConfig.secret, { subject: "1", jwtid: jti, expiresIn: "1h" })

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${mixed}`)
        expect(me.status).toBe(401)
    })

    test("401 for a token without an id or an end time, like the ones made before logging out was added", async () => {
        const noId = jwt.sign({ username: "bob" }, authConfig.secret, { subject: "2", expiresIn: "1h" })
        const noEnd = jwt.sign({ username: "bob" }, authConfig.secret, { subject: "2", jwtid: crypto.randomUUID() })

        for (const token of [noId, noEnd]) {
            const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
            expect(res.status).toBe(401)
            expect(res.body.message).toBe("Your login has expired or is not valid. Log in again")
        }
    })

    test("500 when the session can't be read, so a token never gets in without one", async () => {
        const token = await tokenFor("bob")
        vi.spyOn(fs, "readFile").mockRejectedValueOnce(Object.assign(new Error("The disk can't be read"), { code: "EIO" }))

        const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
        expect(res.status).toBe(500)
        expect(res.body.data).toBeUndefined()
    })

    test("500 when logging out can't delete the session, and the token keeps working so you can try again", async () => {
        const token = await tokenFor("bob")
        vi.spyOn(fs, "unlink").mockRejectedValueOnce(Object.assign(new Error("The disk can't be written"), { code: "EACCES" }))

        expect((await logout(token)).status).toBe(500)
        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
        expect(me.status).toBe(200)
    })

    test("500 when the session can't be saved, and no token is sent", async () => {
        vi.spyOn(fs, "rename").mockRejectedValueOnce(Object.assign(new Error("The disk is full"), { code: "ENOSPC" }))

        const res = await request(app).post("/api/auth/login").send({ username: "bob", password: "password123" })
        expect(res.status).toBe(500)
        expect(res.body.token).toBeUndefined()
        // Nothing half-written is left behind.
        expect(await fs.readdir(sessionsFolder())).toEqual([])
    })
})

describe("GET /api/users", () => {

    test("401 without a login token, for the list and for one user", async () => {
        for (const url of ["/api/users", "/api/users/2"]) {
            const res = await request(app).get(url)
            expect(res.status).toBe(401)
            expect(res.body.message).toBe('Log in first, then send the token as "Authorization: Bearer <token>"')
            expect(res.body).not.toHaveProperty("data")
        }
    })

    test("200 with every user, without passwords", async () => {
        const res = await request(app).get("/api/users").set("Authorization", `Bearer ${await tokenFor("steve")}`)

        expect(res.status).toBe(200)
        expect(res.body.count).toBe(2)
        res.body.data.forEach((user: object) => expect(user).not.toHaveProperty("password"))
    })

    test("GET /api/users/:id: 200 with one user, 404 for an unknown ID, 400 for an ID that isn't a number", async () => {
        const auth = { Authorization: `Bearer ${await tokenFor("steve")}` }

        const found = await request(app).get("/api/users/2").set(auth)
        expect(found.status).toBe(200)
        expect(found.body.data.username).toBe("bob")
        expect(found.body.data).not.toHaveProperty("password")

        const missing = await request(app).get("/api/users/99").set(auth)
        expect(missing.status).toBe(404)
        expect(missing.body.message).toBe("User 99 not found")

        const invalid = await request(app).get("/api/users/abc").set(auth)
        expect(invalid.status).toBe(400)
        expect(invalid.body.message).toBe("abc is not a valid ID")
    })
})

describe("PUT /api/users/:id", () => {

    test("200 changes only the fields sent, and a new password works for the next login", async () => {
        const token = await loginAs("steve")
        const res = await request(app)
            .put("/api/users/1")
            .set("Authorization", `Bearer ${token}`)
            .send({ lname: "Rogers", password: "new-password" })

        expect(res.status).toBe(200)
        expect(res.body.message).toBe("User updated")
        expect(res.body.data).toEqual({ id: 1, fname: "Steve", lname: "Rogers", email: "steve@example.com", username: "steve", ...dates })

        expect(await loginAs("steve", "password123")).toBeUndefined()
        expect(await loginAs("steve", "new-password")).toEqual(expect.any(String))
    })

    test("401 without a token, and 403 for someone else's account", async () => {
        const noToken = await request(app).put("/api/users/1").send({ lname: "Rogers" })
        expect(noToken.status).toBe(401)

        const token = await loginAs("bob")
        const notYours = await request(app).put("/api/users/1").set("Authorization", `Bearer ${token}`).send({ lname: "Rogers" })
        expect(notYours.status).toBe(403)
        expect(notYours.body.message).toBe("You can only change your own account")
        expect((await savedUsers())[0].lname).toBe("Smith")
    })

    test("400 for a bad value or an empty body, and 409 for another user's username", async () => {
        const token = await loginAs("steve")
        const auth = { Authorization: `Bearer ${token}` }

        const badEmail = await request(app).put("/api/users/1").set(auth).send({ email: "not-an-email" })
        expect(badEmail.status).toBe(400)
        expect(badEmail.body.errors).toEqual({ email: "email must be a valid email address, like ada@example.com" })

        const blankName = await request(app).put("/api/users/1").set(auth).send({ fname: "   " })
        expect(blankName.status).toBe(400)
        expect(blankName.body.errors).toEqual({ fname: "fname is required" })

        const empty = await request(app).put("/api/users/1").set(auth).send({})
        expect(empty.status).toBe(400)
        expect(empty.body.message).toBe("Send at least one field to change: fname, lname, email, username or password")

        const taken = await request(app).put("/api/users/1").set(auth).send({ username: "bob" })
        expect(taken.status).toBe(409)

        // Keeping your own username isn't a clash.
        const same = await request(app).put("/api/users/1").set(auth).send({ username: "Steve" })
        expect(same.status).toBe(200)
        expect(same.body.data.username).toBe("Steve")
    })
})

describe("DELETE /api/users/:id", () => {

    test("403 for someone else's account, 200 for your own, and then the token stops working", async () => {
        const token = await loginAs("bob")
        const auth = { Authorization: `Bearer ${token}` }

        const notYours = await request(app).delete("/api/users/1").set(auth)
        expect(notYours.status).toBe(403)

        // Bob has two logins and Steve has one.
        await loginAs("bob")
        await loginAs("steve")
        expect((await savedSessions()).sort()).toEqual([1, 2, 2])

        const res = await request(app).delete("/api/users/2").set(auth)
        expect(res.status).toBe(200)
        expect(res.body.message).toBe("User deleted")
        expect(res.body.data).toEqual({ id: 2, fname: "Bob", lname: "Jones", email: "bob@example.com", username: "bob", ...dates })
        expect(await savedUsers()).toHaveLength(1)
        // All of Bob's sessions are deleted from the server, and Steve's is still there.
        expect(await savedSessions()).toEqual([1])

        const me = await request(app).get("/api/auth/me").set(auth)
        expect(me.status).toBe(401)

        const gone = await request(app).get("/api/users/2").set("Authorization", `Bearer ${await tokenFor("steve")}`)
        expect(gone.status).toBe(404)
    })

    test("a deleted account's token never works for the next account to sign up", async () => {
        // Bob has the highest id. He deletes his account, and someone new signs up.
        const oldToken = await loginAs("bob")
        await request(app).delete("/api/users/2").set("Authorization", `Bearer ${oldToken}`)

        const created = await request(app).post("/api/users").send(newUser)
        expect(created.status).toBe(201)
        expect(created.body.data.id).toBe(3)

        const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${oldToken}`)
        expect(me.status).toBe(401)
        const takeover = await request(app).put("/api/users/3").set("Authorization", `Bearer ${oldToken}`).send({ password: "hijacked123" })
        expect(takeover.status).toBe(401)
    })
})

describe("passwords with spaces", () => {

    test("a password of only spaces doesn't count, on sign up or PUT", async () => {
        const signUp = await request(app).post("/api/users").send({ ...newUser, password: "        " })
        expect(signUp.status).toBe(400)
        expect(signUp.body.errors).toEqual({ password: "password is required" })

        const token = await loginAs("steve")
        const change = await request(app).put("/api/users/1").set("Authorization", `Bearer ${token}`).send({ password: "          " })
        expect(change.status).toBe(400)
        expect(change.body.errors).toEqual({ password: "password is required" })
    })

    test("spaces inside a password are kept, and logging in needs them too", async () => {
        const created = await request(app).post("/api/users").send({ ...newUser, password: "  open sesame  " })
        expect(created.status).toBe(201)

        expect(await loginAs("ada", "  open sesame  ")).toEqual(expect.any(String))
        expect(await loginAs("ada", "open sesame")).toBeUndefined()
    })
})

describe("passwords saved before bcrypt", () => {

    // How passwords were hashed before bcrypt: scrypt, saved as "salt:hash".
    const scryptHash = (plain: string) => {
        const salt = crypto.randomBytes(16).toString("hex")
        return `${salt}:${crypto.scryptSync(plain, salt, 64).toString("hex")}`
    }

    // Give Steve another hash, without changing his updated_at.
    const giveSteve = (hash: string) => User.updateOne({ id: 1 }, { $set: { password: hash } }, { timestamps: false })

    test("an old scrypt hash still logs in, and that login saves a bcrypt hash in its place", async () => {
        const oldHash = scryptHash("password123")
        await giveSteve(oldHash)
        const before = (await savedUsers())[0]

        // A wrong password doesn't log in or change the hash.
        expect(await loginAs("steve", "password124")).toBeUndefined()
        expect((await savedUsers())[0].password).toBe(oldHash)

        expect(await loginAs("steve")).toEqual(expect.any(String))
        const after = (await savedUsers())[0]
        expect(after.password).toMatch(BCRYPT_HASH)
        // Steve didn't change anything, so updated_at stays the same.
        expect(after.updated_at).toEqual(before.updated_at)

        // From now on the bcrypt hash is checked, and only the right password works.
        expect(await loginAs("steve")).toEqual(expect.any(String))
        expect(await loginAs("steve", "password124")).toBeUndefined()
    })

    test("a bcrypt hash with a lower cost is swapped for one with cost 10, and cost 10 is kept", async () => {
        await giveSteve(await bcrypt.hash("password123", 4))
        expect(await loginAs("steve")).toEqual(expect.any(String))
        const upgraded = (await savedUsers())[0].password
        expect(upgraded).toMatch(BCRYPT_HASH)

        expect(await loginAs("steve")).toEqual(expect.any(String))
        expect((await savedUsers())[0].password).toBe(upgraded)
    })
})

describe("CORS for another client", () => {

    test("the client's address can call the API, and the preflight allows the Authorization header", async () => {
        const res = await request(app)
            .options("/api/users/1")
            .set("Origin", "http://localhost:5173")
            .set("Access-Control-Request-Method", "PUT")
            .set("Access-Control-Request-Headers", "authorization,content-type")

        expect(res.status).toBe(204)
        expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173")
        expect(res.headers["access-control-allow-headers"]).toMatch(/authorization/i)
    })

    test("any other address doesn't get the CORS header", async () => {
        const res = await request(app).get("/api").set("Origin", "http://evil.example.com")

        expect(res.status).toBe(200)
        expect(res.headers["access-control-allow-origin"]).toBeUndefined()
    })
})
