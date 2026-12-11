import {
  AggregateEvaluationMetrics,
  QueryMetricsRow,
  RelevanceLabels,
  TestQuery,
  TopKOption,
} from "../types/paper";

/**
 * Precision@K
 *
 * Measures the proportion of retrieved items in the top-K results that are relevant.
 *
 * Formula:
 *   Precision@K = |{d in ranked[0..K-1] : d in Relevant}| / K
 *   (When fewer than K documents are returned, denominator is min(K, |ranked|)
 *    or K? Standard IR divides by K to penalize incomplete result lists, unless
 *    ranked is empty in which case Precision@K = 0.)
 */
export function precisionAtK(
  rankedPaperIds: string[],
  relevantPaperIds: Set<string>,
  k: number
): number {
  if (k <= 0 || rankedPaperIds.length === 0) return 0;
  const topSlice = rankedPaperIds.slice(0, k);
  let relevantInTopK = 0;
  for (const id of topSlice) {
    if (relevantPaperIds.has(id)) {
      relevantInTopK++;
    }
  }
  return relevantInTopK / k;
}

/**
 * Recall@K
 *
 * Measures the proportion of all known relevant items that appear in the top-K results.
 *
 * Formula:
 *   Recall@K = |{d in ranked[0..K-1] : d in Relevant}| / |Relevant|
 *   Returns 0 if |Relevant| == 0.
 */
export function recallAtK(
  rankedPaperIds: string[],
  relevantPaperIds: Set<string>,
  k: number
): number {
  if (k <= 0 || relevantPaperIds.size === 0 || rankedPaperIds.length === 0) {
    return 0;
  }
  const topSlice = rankedPaperIds.slice(0, k);
  let relevantInTopK = 0;
  for (const id of topSlice) {
    if (relevantPaperIds.has(id)) {
      relevantInTopK++;
    }
  }
  return relevantInTopK / relevantPaperIds.size;
}

/**
 * Normalized Discounted Cumulative Gain at K (nDCG@K)
 *
 * Evaluates ranking quality by discounting relevant results that appear lower
 * in the ranked list using a logarithmic discount factor.
 *
 * Binary Relevance Formulas:
 *   rel_i  = 1 if ranked[i-1] is in Relevant, else 0   (1-indexed position i = 1..K)
 *   DCG@K  = sum_{i=1}^{min(K, |ranked|)} ( rel_i / log2(i + 1) )
 *   IDCG@K = sum_{i=1}^{min(K, |Relevant|)} ( 1 / log2(i + 1) )
 *   nDCG@K = DCG@K / IDCG@K   (0 if IDCG@K == 0)
 */
export function ndcgAtK(
  rankedPaperIds: string[],
  relevantPaperIds: Set<string>,
  k: number
): number {
  if (k <= 0 || relevantPaperIds.size === 0 || rankedPaperIds.length === 0) {
    return 0;
  }

  const limit = Math.min(k, rankedPaperIds.length);
  let dcg = 0;
  for (let idx = 0; idx < limit; idx++) {
    const rankPosition = idx + 1;
    const rel = relevantPaperIds.has(rankedPaperIds[idx]) ? 1 : 0;
    if (rel > 0) {
      dcg += rel / Math.log2(rankPosition + 1);
    }
  }

  const idealLimit = Math.min(k, relevantPaperIds.size);
  let idcg = 0;
  for (let idx = 0; idx < idealLimit; idx++) {
    const rankPosition = idx + 1;
    idcg += 1 / Math.log2(rankPosition + 1);
  }

  if (idcg === 0) return 0;
  return dcg / idcg;
}

/**
 * Computes set intersection count and Jaccard similarity between two ranked ID lists:
 *   Jaccard(A, B) = |A ∩ B| / |A ∪ B|
 */
export function computeOverlapStats(
  idsA: string[],
  idsB: string[]
): { overlappingIds: string[]; overlapCount: number; jaccardOverlap: number } {
  const setA = new Set(idsA);
  const setB = new Set(idsB);
  const overlappingIds: string[] = [];

  for (const id of setA) {
    if (setB.has(id)) {
      overlappingIds.push(id);
    }
  }

  const unionSize = new Set([...setA, ...setB]).size;
  const jaccardOverlap = unionSize === 0 ? 0 : overlappingIds.length / unionSize;

  return {
    overlappingIds,
    overlapCount: overlappingIds.length,
    jaccardOverlap,
  };
}

export interface QueryRankingRun {
  queryId: string;
  tfidfIds: string[];
  tfidfElapsedMs: number;
  semanticIds: string[];
  semanticElapsedMs: number;
}

/**
 * Evaluates all test queries that have at least one user-supplied label.
 * Queries without any labels are excluded from averages so metrics never
 * reflect unjudged defaults.
 */
export function computeAggregateEvaluation(
  queries: TestQuery[],
  runsByQuery: Record<string, QueryRankingRun>,
  labels: RelevanceLabels,
  k: TopKOption
): AggregateEvaluationMetrics {
  const perQuery: QueryMetricsRow[] = [];

  for (const q of queries) {
    const qLabels = labels[q.id];
    if (!qLabels) continue;

    const labeledEntries = Object.entries(qLabels);
    if (labeledEntries.length === 0) continue;

    const relevantSet = new Set<string>(
      labeledEntries.filter(([, isRel]) => isRel).map(([id]) => id)
    );

    const run = runsByQuery[q.id];
    const tfidfIds = run?.tfidfIds ?? [];
    const semanticIds = run?.semanticIds ?? [];

    perQuery.push({
      queryId: q.id,
      queryText: q.text,
      labeledCount: labeledEntries.length,
      relevantTotal: relevantSet.size,
      tfidf: {
        precision: precisionAtK(tfidfIds, relevantSet, k),
        recall: recallAtK(tfidfIds, relevantSet, k),
        ndcg: ndcgAtK(tfidfIds, relevantSet, k),
        elapsedMs: run?.tfidfElapsedMs ?? 0,
      },
      semantic: {
        precision: precisionAtK(semanticIds, relevantSet, k),
        recall: recallAtK(semanticIds, relevantSet, k),
        ndcg: ndcgAtK(semanticIds, relevantSet, k),
        elapsedMs: run?.semanticElapsedMs ?? 0,
      },
    });
  }

  const count = perQuery.length;
  const avg = (getter: (row: QueryMetricsRow) => number) =>
    count === 0
      ? 0
      : perQuery.reduce((acc, row) => acc + getter(row), 0) / count;

  return {
    k,
    evaluatedQueryCount: count,
    perQuery,
    averages: {
      tfidf: {
        precision: avg((r) => r.tfidf.precision),
        recall: avg((r) => r.tfidf.recall),
        ndcg: avg((r) => r.tfidf.ndcg),
        elapsedMs: avg((r) => r.tfidf.elapsedMs),
      },
      semantic: {
        precision: avg((r) => r.semantic.precision),
        recall: avg((r) => r.semantic.recall),
        ndcg: avg((r) => r.semantic.ndcg),
        elapsedMs: avg((r) => r.semantic.elapsedMs),
      },
    },
  };
}
