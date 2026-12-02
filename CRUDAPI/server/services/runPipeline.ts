// Runs the steps from a getAll query string (server/utils/queryPipeline.ts) as a
// MongoDB aggregation pipeline:
// one stage per step, in the same order, so each step works on what the step before it left.
// this is how query string can be arranged to work aggragated together in whatever order.
// How its written: localhost:3000/api/pallettes/?sort=name&limit=3
import type { Aggregate, PipelineStage, PopulateOptions } from 'mongoose';
import type { Step } from '../utils/queryPipeline';

const STAGES = {
    filter: '$match',
    sort: '$sort',
    skip: '$skip',
    limit: '$limit',
    select: '$project',
} as const;

// A document from the pipeline, as a plain object.
export type PlainDoc = Record<string, unknown>;

// What runPipeline sends back: the documents, how many match the filters,
// and with a page, how many there are to split into pages.
export type PipelineResult = { data: PlainDoc[]; total: number; pageTotal: number | undefined };

// The two model methods runPipeline uses, so it works with any model.
type PipelineModel = {
    aggregate<R>(pipeline: PipelineStage[]): Aggregate<R[]>;
    populate(docs: PlainDoc[], options: PopulateOptions): Promise<unknown>;
};

// { filter: { opacity: { $gte: 50 } } } -> [{ $match: { opacity: { $gte: 50 } } }]
// A page step is 2 stages: { page: 3, limit: 5 } -> [{ $skip: 10 }, { $limit: 5 }]
const toStages = (step: Step): PipelineStage[] => {
    if ('page' in step) return [{ $skip: (step.page - 1) * step.limit }, { $limit: step.limit }];
    if ('filter' in step) return [{ [STAGES.filter]: step.filter }];
    if ('sort' in step) return [{ [STAGES.sort]: step.sort }];
    if ('skip' in step) return [{ [STAGES.skip]: step.skip }];
    if ('limit' in step) return [{ [STAGES.limit]: step.limit }];
    return [{ [STAGES.select]: step.select }];
};

// How many documents the filters in these steps match. skip, limit and page don't count.
const countMatches = async (Model: PipelineModel, steps: Step[]): Promise<number> => {
    const filters = steps.filter((step) => 'filter' in step).flatMap(toStages);
    const [counted] = await Model.aggregate<{ total: number }>([...filters, { $count: 'total' }]);
    return counted?.total ?? 0;
};

const runPipeline = async (Model: PipelineModel, steps: Step[], populate?: PopulateOptions): Promise<PipelineResult> => {
    const page = steps.findIndex((step) => 'page' in step);
    const [data, total, pageTotal] = await Promise.all([
        // $unset leaves __v out of every document.
        Model.aggregate<PlainDoc>([...steps.flatMap(toStages), { $unset: '__v' }]),
        countMatches(Model, steps),
        // The pages are made from what the filters before page left.
        page === -1 ? undefined : countMatches(Model, steps.slice(0, page)),
    ]);

    // populate() only fills in documents that still have the field after select.
    if (populate) await Model.populate(data, populate);
    return { data, total, pageTotal };
};

export default runPipeline;
