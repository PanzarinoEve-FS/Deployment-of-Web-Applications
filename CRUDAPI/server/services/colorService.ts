// Color service: the getAll query for the colors collection.
import Color from '../models/Color';
import runPipeline from './runPipeline';
import type { Step } from '../utils/queryPipeline';

// The colors left after the steps, with their pallettes, plus how many match the filters.
// A color that a select left the pallette out of stays without it.
export const findColors = (steps: Step[]) => runPipeline(Color, steps, { path: 'pallette', select: '-__v' });
