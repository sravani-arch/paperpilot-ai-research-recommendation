import {
  MethodRunResult,
  Paper,
  RankedResult,
  SearchFilters,
  TermContribution,
} from "../types/paper";
import { getPaperDocumentText } from "../utils/dataLoader";
import { matchesSearchFilters } from "../utils/filtering";
import { preprocessText } from "../utils/preprocessing";

type SparseVector = Map<string, number>;

interface IndexedPaper {
  paper: Paper;
  vector: SparseVector;
}

export interface TfidfIndex {
  docCount: number;
  idf: Map<string, number>;
  documents: IndexedPaper[];
}

function l2Normalize(vec: SparseVector): SparseVector {
  let sumSq = 0;
  for (const weight of vec.values()) {
    sumSq += weight * weight;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return new Map();

  const normalized: SparseVector = new Map();
  for (const [term, weight] of vec.entries()) {
    normalized.set(term, weight / norm);
  }
  return normalized;
}

/**
 * Builds an in-memory TF-IDF index from a corpus of papers.
 * Uses smoothed IDF: idf(t) = ln((1 + N) / (1 + df(t))) + 1
 * and L2-normalized TF-IDF document vectors.
 */
export function buildTfidfIndex(papers: Paper[]): TfidfIndex {
  const docTokensList = papers.map((paper) =>
    preprocessText(getPaperDocumentText(paper))
  );
  const N = papers.length;

  // Document frequency: number of documents containing each term at least once
  const df = new Map<string, number>();
  for (const tokens of docTokensList) {
    const uniqueTerms = new Set(tokens);
    for (const term of uniqueTerms) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  // Smoothed IDF prevents division by zero and dampens extreme rare-term spikes
  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((1 + N) / (1 + count)) + 1);
  }

  const documents: IndexedPaper[] = papers.map((paper, idx) => {
    const tokens = docTokensList[idx];
    const tfCounts = new Map<string, number>();
    for (const token of tokens) {
      tfCounts.set(token, (tfCounts.get(token) ?? 0) + 1);
    }

    const totalTokens = Math.max(tokens.length, 1);
    const rawWeights: SparseVector = new Map();
    for (const [term, count] of tfCounts.entries()) {
      const tf = count / totalTokens;
      const termIdf = idf.get(term) ?? 0;
      rawWeights.set(term, tf * termIdf);
    }

    return {
      paper,
      vector: l2Normalize(rawWeights),
    };
  });

  return {
    docCount: N,
    idf,
    documents,
  };
}

function vectorizeQuery(query: string, index: TfidfIndex): SparseVector {
  const tokens = preprocessText(query);
  if (tokens.length === 0) return new Map();

  const tfCounts = new Map<string, number>();
  for (const token of tokens) {
    tfCounts.set(token, (tfCounts.get(token) ?? 0) + 1);
  }

  const totalTokens = tokens.length;
  const rawWeights: SparseVector = new Map();
  for (const [term, count] of tfCounts.entries()) {
    const termIdf = index.idf.get(term);
    if (termIdf === undefined) continue; // Out-of-vocabulary query term
    const tf = count / totalTokens;
    rawWeights.set(term, tf * termIdf);
  }

  return l2Normalize(rawWeights);
}

/**
 * Searches the TF-IDF index using cosine similarity between L2-normalized vectors.
 * Returns ranked results along with exact top contributing shared terms.
 */
export function searchTfidf(
  query: string,
  index: TfidfIndex,
  filters: SearchFilters,
  topK: number
): MethodRunResult {
  const start = performance.now();
  const queryVec = vectorizeQuery(query, index);

  const scored: RankedResult[] = [];

  for (const doc of index.documents) {
    if (!matchesSearchFilters(doc.paper, filters)) {
      continue;
    }

    let cosine = 0;
    const contributions: TermContribution[] = [];

    for (const [term, qWeight] of queryVec.entries()) {
      const dWeight = doc.vector.get(term);
      if (dWeight !== undefined) {
        const contrib = qWeight * dWeight;
        cosine += contrib;
        contributions.push({ term, weight: contrib });
      }
    }

    // Only include papers with non-zero lexical overlap in TF-IDF results
    if (cosine > 0) {
      contributions.sort((a, b) => b.weight - a.weight);
      const topTerms = contributions.slice(0, 5);
      const termSummary = topTerms
        .map((t) => `${t.term} (${t.weight.toFixed(2)})`)
        .join(", ");

      scored.push({
        paper: doc.paper,
        rank: 0,
        score: Math.min(1, Math.max(0, cosine)),
        method: "tfidf",
        topTerms,
        whyRelevant: `Top matching terms: ${termSummary}`,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const limited = scored.slice(0, topK).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const elapsedMs = Math.max(0.1, performance.now() - start);
  return {
    method: "tfidf",
    results: limited,
    elapsedMs,
  };
}
