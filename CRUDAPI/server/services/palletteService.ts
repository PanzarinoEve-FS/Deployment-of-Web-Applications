// Pallette service: the getAll query for the pallettes collection.
import Pallette from '../models/Pallette';
import runPipeline from './runPipeline';
import type { Step } from '../utils/queryPipeline';

// The pallettes left after the steps, plus how many match the filters.
export const findPallettes = (steps: Step[]) => runPipeline(Pallette, steps);
