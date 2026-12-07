// Vitest tests for the users CRUD functions in server/services/userService.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import Counter from "../models/Counter"
import {
    createUser,
    deleteUser,
    findTakenField,
    findUserForLogin,
    getUserById,
    getUsers,
    updateUser,
} from "../services/userService"
import { resetUsers, savedUsers, startDatabase, stopDatabase } from "./helpers/testDatabase"

// The service saves whatever password it's given, so these are made up hashes.
const seed = [
    { id: 1, fname: "Steve", lname: "Smith", email: "steve@example.com", username: "steve", password: "salt1:hash1" },
    { id: 2, fname: "Bob", lname: "Jones", email: "bob@example.com", username: "bob", password: "salt2:hash2" },
]
const ada = { fname: "Ada", lname: "Lovelace", email: "ada@example.com", username: "ada", password: "salt3:hash3" }

// What the functions hand back: the same user with dates, and without the password.
const handedBack = (user: object) => ({ ...user, password: undefined, created_at: expect.any(Date), updated_at: expect.any(Date) })
const steve = handedBack(seed[0])
const bob = handedBack(seed[1])

beforeAll(() => startDatabase("users"))
afterAll(() => stopDatabase())
beforeEach(() => resetUsers(seed))

describe("Testing the users CRUD functions", () => {

    describe("getUsers", () => {

        test("should return every user in the database, without their passwords", async () => {
            const users = await getUsers()

            expect(users).toEqual([steve, bob])
            users.forEach((user) => expect(user).not.toHaveProperty("password"))
        })

        test("should return an empty array when there are no users", async () => {
            await resetUsers([])
            expect(await getUsers()).toEqual([])
        })
    })

    describe("getUserById", () => {

        test("should return the user with that ID, without the password", async () => {
            expect(await getUserById(2)).toEqual(bob)
        })

        test("should find the user when the ID is a string from the URL", async () => {
            expect(await getUserById("1")).toEqual(steve)
        })

        test("should return undefined when no user has that ID", async () => {
            expect(await getUserById(99)).toBeUndefined()
            expect(await getUserById("0x1")).toBeUndefined()
        })
    })

    describe("createUser", () => {

        test("should save the new user and return it without the password", async () => {
            const user = await createUser(ada)

            expect(user).toEqual(handedBack({ id: 3, ...ada }))
            expect(user).not.toHaveProperty("password")
            expect((await savedUsers())[2]).toMatchObject({ id: 3, ...ada })
        })

        test("should give each new user a unique ID", async () => {
            const first = await createUser(ada)
            const second = await createUser({ ...ada, username: "carol", email: "carol@example.com" })

            expect(first.id).toBe(3)
            expect(second.id).toBe(4)
        })

        test("the first user ever gets ID 1", async () => {
            await resetUsers([])
            await Counter.deleteMany()

            expect((await createUser(ada)).id).toBe(1)
        })
    })

    describe("updateUser", () => {

        test("should change only the fields given and save them", async () => {
            const changes = { lname: "Rogers", email: "steve.rogers@example.com" }

            expect(await updateUser(1, changes)).toEqual({ ...steve, ...changes })
            expect(await savedUsers()).toMatchObject([{ ...seed[0], ...changes }, seed[1]])
        })

        test("should save a new password without handing it back", async () => {
            expect(await updateUser("2", { password: "salt9:hash9" })).toEqual(bob)
            expect((await savedUsers())[1].password).toBe("salt9:hash9")
        })

        test("should return undefined and not save anything when no user has that ID", async () => {
            expect(await updateUser(99, { fname: "Nobody" })).toBeUndefined()
            expect(await savedUsers()).toMatchObject(seed)
        })
    })

    describe("deleteUser", () => {

        test("should take the user out and return them without the password", async () => {
            expect(await deleteUser("2")).toEqual(bob)
            expect(await savedUsers()).toMatchObject([seed[0]])
        })

        test("a deleted user is gone from every read, and can't be updated or deleted again", async () => {
            await deleteUser(2)

            expect(await getUsers()).toEqual([steve])
            expect(await getUserById(2)).toBeUndefined()
            expect(await findUserForLogin("bob")).toBeUndefined()
            expect(await updateUser(2, { fname: "Robert" })).toBeUndefined()
            expect(await deleteUser(2)).toBeUndefined()
        })

        test("a deleted user's id is never given to a new user", async () => {
            await deleteUser(2)

            expect((await createUser(ada)).id).toBe(3)
        })

        test("a deleted user's username and email can be used again", async () => {
            await deleteUser(2)

            expect(await findTakenField({ username: "bob", email: "bob@example.com" })).toBeUndefined()
        })

        test("should return undefined and not delete anyone when no user has that ID", async () => {
            expect(await deleteUser(99)).toBeUndefined()
            expect(await savedUsers()).toMatchObject(seed)
        })
    })

    describe("findUserForLogin", () => {

        test("should find a user by username or email, in any case, with the password hash", async () => {
            expect(await findUserForLogin("STEVE")).toMatchObject(seed[0])
            expect(await findUserForLogin("Bob@Example.com")).toMatchObject(seed[1])
        })

        test("should return undefined when no user has that username or email", async () => {
            expect(await findUserForLogin("nobody")).toBeUndefined()
        })
    })

    describe("findTakenField", () => {

        test("should say which field another user already has, in any case", async () => {
            expect(await findTakenField({ username: "Steve", email: "new@example.com" })).toBe("username")
            expect(await findTakenField({ username: "newname", email: "BOB@example.com" })).toBe("email")
        })

        test("should return undefined when the username and email are free", async () => {
            expect(await findTakenField({ username: "ada", email: "ada@example.com" })).toBeUndefined()
        })

        test("should leave out the user being updated, so keeping your own username is fine", async () => {
            expect(await findTakenField({ username: "steve" }, "1")).toBeUndefined()
            expect(await findTakenField({ username: "steve" }, "2")).toBe("username")
        })
    })
})
