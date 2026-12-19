// Vitest tests for the login sessions the server saves as files (server/services/sessionService.ts).
// They use a folder in the computer's temporary folder, never the real sessions/ folder.
import crypto from "crypto"
import { promises as fs } from "fs"
import os from "os"
import path from "path"
import { afterAll, beforeEach, describe, expect, test } from "vitest"
import { createSession, endSession, endUserSessions, findSession, sessionsFolder, sweepSessions } from "../services/sessionService"

const inSeconds = (seconds: number) => Math.floor(Date.now() / 1000) + seconds
// The file names in the sessions folder, A to Z.
const files = async () => (await fs.readdir(sessionsFolder()).catch(() => [] as string[])).sort()

beforeEach(async () => {
    process.env.SESSIONS_DIR = path.join(os.tmpdir(), `crudapi-test-sessions-unit-${process.pid}`)
    await fs.rm(sessionsFolder(), { recursive: true, force: true })
})

afterAll(() => fs.rm(sessionsFolder(), { recursive: true, force: true }))

describe("sessions on the server", () => {

    test("createSession saves a file only the server can read, and findSession reads it back", async () => {
        const sid = crypto.randomUUID()
        const session = await createSession(sid, 3, inSeconds(3600))

        expect(session).toEqual({ sid, user_id: 3, created_at: expect.any(String), expires_at: expect.any(String) })
        expect(await files()).toEqual([`${sid}.json`])
        expect((await fs.stat(path.join(sessionsFolder(), `${sid}.json`))).mode & 0o777).toBe(0o600)
        expect((await fs.stat(sessionsFolder())).mode & 0o777).toBe(0o700)
        expect(await findSession(sid)).toEqual(session)
    })

    test("a session that ran out doesn't count, and it's deleted when it's read", async () => {
        const sid = crypto.randomUUID()
        await createSession(sid, 3, inSeconds(-60))

        expect(await findSession(sid)).toBeNull()
        expect(await files()).toEqual([])
    })

    test("a file that isn't a session doesn't count, and it's deleted when it's read", async () => {
        const sid = crypto.randomUUID()
        await fs.mkdir(sessionsFolder(), { recursive: true })
        await fs.writeFile(path.join(sessionsFolder(), `${sid}.json`), "{not json")

        expect(await findSession(sid)).toBeNull()
        expect(await files()).toEqual([])
    })

    test("a session file with another session's id in it doesn't count", async () => {
        const [sid, other] = [crypto.randomUUID(), crypto.randomUUID()]
        await fs.mkdir(sessionsFolder(), { recursive: true })
        const later = new Date(inSeconds(3600) * 1000).toISOString()
        await fs.writeFile(path.join(sessionsFolder(), `${sid}.json`), JSON.stringify({ sid: other, user_id: 1, created_at: later, expires_at: later }))

        expect(await findSession(sid)).toBeNull()
        expect(await files()).toEqual([])
    })

    test("an id that isn't a UUID never reaches the disk, so it can't point outside the folder", async () => {
        // A real-looking session file next to the sessions folder, not in it.
        const outside = path.join(sessionsFolder(), "..", `crudapi-test-outside-${process.pid}.json`)
        const sid = `../crudapi-test-outside-${process.pid}`
        await fs.writeFile(outside, JSON.stringify({ sid, user_id: 1, created_at: new Date().toISOString(), expires_at: new Date(inSeconds(3600) * 1000).toISOString() }))

        try {
            expect(await findSession(sid)).toBeNull()
            await endSession(sid)
            await expect(fs.access(outside)).resolves.toBeUndefined()
            await expect(createSession(sid, 1, inSeconds(60))).rejects.toThrow("A session id has to be a UUID")
            expect(await findSession("")).toBeNull()
            expect(await files()).toEqual([])
        } finally {
            await fs.rm(outside, { force: true })
        }
    })

    test("endSession deletes the file, and a session that's already gone is fine", async () => {
        const sid = crypto.randomUUID()
        await createSession(sid, 1, inSeconds(3600))

        await endSession(sid)
        await expect(endSession(sid)).resolves.toBeUndefined()
        expect(await findSession(sid)).toBeNull()
        expect(await files()).toEqual([])
    })

    test("endUserSessions deletes only that user's sessions", async () => {
        const [steve, bobLaptop, bobPhone] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]
        await createSession(steve, 1, inSeconds(3600))
        await createSession(bobLaptop, 2, inSeconds(3600))
        await createSession(bobPhone, 2, inSeconds(3600))

        await endUserSessions(2)

        expect(await files()).toEqual([`${steve}.json`])
    })

    test("sweepSessions deletes the sessions that ran out and broken session files, and keeps the rest", async () => {
        const [live, old] = [crypto.randomUUID(), crypto.randomUUID()]
        await createSession(live, 1, inSeconds(3600))
        await createSession(old, 2, inSeconds(-60))
        await fs.writeFile(path.join(sessionsFolder(), `${crypto.randomUUID()}.json`), "[]")

        await sweepSessions()

        expect(await files()).toEqual([`${live}.json`])
    })

    test("only files named like a session are ever deleted, so other files in the folder are safe", async () => {
        // Like SESSIONS_DIR set to a folder that has other files in it.
        const sid = crypto.randomUUID()
        await createSession(sid, 2, inSeconds(-60))
        const others = ["package.json", "notes.json", "readme.txt"]
        for (const name of others) await fs.writeFile(path.join(sessionsFolder(), name), '{"name":"not a session"}')

        await sweepSessions()
        await endUserSessions(2)

        expect(await files()).toEqual(others.sort())
    })

    test("no folder yet means no sessions", async () => {
        expect(await findSession(crypto.randomUUID())).toBeNull()
        await expect(sweepSessions()).resolves.toBeUndefined()
        await expect(endUserSessions(1)).resolves.toBeUndefined()
    })
})
