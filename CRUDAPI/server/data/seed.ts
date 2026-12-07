// Seed: puts the pallettes in pallettes.json, the colors in colors.json and the demo
// accounts in users.json into MongoDB.
// Run with `npm run seed`, or `node dist/server/data/seed.js` after `npm run build`.
// It uses the database in .env.local (MONGODB_URI), or Heroku's Config Vars.
//
// The pallettes and colors are lists of notes, so the seed turns them into what the app saves:
// - hexcodes is one comma string, so it's split into a list, and NumberofColors counts it
// - each color says its pallette's name, so the seed puts that pallette's _id there instead
//
// A pallette that's already in the database (same name) is skipped, with its colors,
// so running the seed again doesn't add anything twice.
//
// --if-empty (npm run seed -- --if-empty) only adds pallettes to a database with none yet.
// Heroku runs it that way before every release (see the Procfile), so the pallettes
// are added once, and a pallette someone deleted doesn't come back on the next deploy.
// A demo account does come back, because the Login page says to log in with it.
import '../env';

import mongoose from 'mongoose';
import connectDB from '../config/db';
import Pallette from '../models/Pallette';
import Color from '../models/Color';
import { createUser, findTakenField } from '../services/userService';
import { hashPassword } from '../utils/password';
import palletteData from './pallettes.json';
import colorData from './colors.json';
import userData from './users.json';

// A pallette in pallettes.json: hexcodes is one string, like "#FF0000, #FFFFFF".
type SeedPallette = { name: string; Description: string; colorTypes: string; hexcodes: string };
// A color in colors.json: pallette is the name of its pallette.
type SeedColor = { name: string; colorType: string | string[]; hexcode: string; opacity: number; pallette: string };

// The password for the demo accounts. It's no secret: the Login page shows it.
const DEMO_PASSWORD = 'password123';

// --if-empty: don't add pallettes to a database that already has some.
const ifEmpty = process.argv.includes('--if-empty');

// The demo accounts, when no one has that username or email yet.
const seedUsers = async () => {
    for (const user of userData) {
        if (await findTakenField(user)) {
            console.log(`Skipped ${user.username}: that account is already in the database`);
            continue;
        }
        await createUser({ ...user, password: await hashPassword(DEMO_PASSWORD) });
        console.log(`Added the demo account ${user.username}`);
    }
};

const seed = async () => {
    const pallettes: SeedPallette[] = palletteData;
    const colors: SeedColor[] = colorData;

    // A color whose pallette isn't in pallettes.json would never be added.
    for (const color of colors) {
        if (!pallettes.some((pallette) => pallette.name === color.pallette)) {
            throw new Error(`${color.name} is in "${color.pallette}", which isn't in pallettes.json`);
        }
    }

    await connectDB();
    await seedUsers();

    if (ifEmpty && await Pallette.exists({})) {
        console.log('Skipped the pallettes: the database already has some (--if-empty)');
        return;
    }

    for (const { name, Description, colorTypes, hexcodes } of pallettes) {
        if (await Pallette.exists({ name })) {
            console.log(`Skipped ${name}: it's already in the database`);
            continue;
        }

        // "#FF0000, #FFFFFF" -> ["#FF0000", "#FFFFFF"]
        const hexcodeList = hexcodes.split(',').map((code) => code.trim()).filter(Boolean);
        const pallette = await Pallette.create({
            name,
            Description,
            colorTypes,
            hexcodes: hexcodeList,
            NumberofColors: hexcodeList.length,
        });

        // This pallette's colors, with its _id in place of its name.
        const palletteColors = colors
            .filter((color) => color.pallette === name)
            .map((color) => ({
                name: color.name,
                colorType: color.colorType,
                hexcode: color.hexcode,
                opacity: color.opacity,
                pallette: pallette._id,
            }));

        try {
            await Color.insertMany(palletteColors);
        } catch (error) {
            // Don't leave half a pallette behind, so the seed can run again after a fix.
            await Color.deleteMany({ pallette: pallette._id });
            await Pallette.deleteOne({ _id: pallette._id });
            throw error;
        }
        console.log(`Added ${name} with ${palletteColors.length} colors`);
    }
};

seed()
    .catch((error: unknown) => {
        console.error('Seed failed:', error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
