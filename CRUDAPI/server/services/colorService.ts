// Color service: the getAll query for the colors collection.
import Color from '../models/Color';
import runPipeline from './runPipeline';
import type { Step } from '../utils/queryPipeline';

// The user's own colors left after the steps, with their pallettes, plus how many
// of theirs match the filters. The owner filter runs first, so the query string
// only ever sees that user's colors.
// A color that a select left the pallette out of stays without it.
export const findColors = (steps: Step[], userId: number) =>
    runPipeline(Color, [{ filter: { user: userId } }, ...steps], { path: 'pallette', select: '-__v' });
