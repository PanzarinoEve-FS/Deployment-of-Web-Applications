// Pallette service: the getAll query for the pallettes collection.
import Pallette from '../models/Pallette';
import runPipeline from './runPipeline';
import type { Step } from '../utils/queryPipeline';

// The user's own pallettes left after the steps, plus how many of theirs match the filters.
// The owner filter runs first, so the query string only ever sees that user's pallettes.
export const findPallettes = (steps: Step[], userId: number) =>
    runPipeline(Pallette, [{ filter: { user: userId } }, ...steps]);
