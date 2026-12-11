import {
  MethodRunResult,
  Paper,
  RankedResult,
  SearchFilters,
} from "../types/paper";
import { getPaperDocumentText } from "../utils/dataLoader";
import { matchesSearchFilters } from "../utils/filtering";

export interface EmbeddingResponsePayload {
  embeddings: number[][];
  model: string;
  taskType: string;
}

export class EmbeddingServiceError extends Error {
  code?: string;
  status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = "EmbeddingServiceError";
    this.code = code;
    this.status = status;
  }
}

/**
 * In-memory caches for document and query embeddings to avoid redundant API calls.
 */
const documentEmbeddingCache = new Map<string, number[]>();
const queryEmbeddingCache = new Map<string, number[]>();

function hashString(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function getDocumentCacheKey(paper: Paper): string {
  return `${paper.paper_id}::${hashString(getPaperDocumentText(paper))}`;
}

export function clearEmbeddingCaches(): void {
  documentEmbeddingCache.clear();
  queryEmbeddingCache.clear();
}

export function getCachedDocumentEmbeddingCount(papers: Paper[]): number {
  let count = 0;
  for (const paper of papers) {
    if (documentEmbeddingCache.has(getDocumentCacheKey(paper))) {
      count++;
    }
  }
  return count;
}

async function fetchEmbeddingsFromApi(
  texts: string[],
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"
): Promise<EmbeddingResponsePayload> {
  const response = await fetch("/api/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ texts, taskType }),
  });

  const data = (await response.json()) as
    | EmbeddingResponsePayload
    | { error?: string; code?: string };

  if (!response.ok) {
    const errPayload = data as { error?: string; code?: string };
    throw new EmbeddingServiceError(
      errPayload.error || `Embedding request failed with HTTP ${response.status}.`,
      errPayload.code,
      response.status
    );
  }

  return data as EmbeddingResponsePayload;
}

let inFlightIndexingPromise: Promise<{ model: string }> | null = null;

/**
 * Computes and caches embeddings for all papers using taskType = RETRIEVAL_DOCUMENT.
 * Processes in small batches so the UI can render a real-time progress bar.
 * Deduplicates concurrent callers so startup indexing and evaluation never double-request.
 */
export async function ensurePaperEmbeddings(
  papers: Paper[],
  onProgress?: (completed: number, total: number, modelName?: string) => void
): Promise<{ model: string }> {
  if (inFlightIndexingPromise) {
    return inFlightIndexingPromise;
  }

  const run = async (): Promise<{ model: string }> => {
    const total = papers.length;
    const uncached: Paper[] = [];
    let completed = 0;
    let detectedModel = "Xenova/all-MiniLM-L6-v2";

    for (const paper of papers) {
      if (documentEmbeddingCache.has(getDocumentCacheKey(paper))) {
        completed++;
      } else {
        uncached.push(paper);
      }
    }

    onProgress?.(completed, total);

    const BATCH_SIZE = 4;
    for (let i = 0; i < uncached.length; i += BATCH_SIZE) {
      const batch = uncached.slice(i, i + BATCH_SIZE);
      const texts = batch.map((p) => getPaperDocumentText(p));
      const payload = await fetchEmbeddingsFromApi(texts, "RETRIEVAL_DOCUMENT");
      detectedModel = payload.model;

      batch.forEach((paper, idx) => {
        const vec = payload.embeddings[idx];
        if (vec && vec.length > 0) {
          documentEmbeddingCache.set(getDocumentCacheKey(paper), vec);
        }
      });

      completed += batch.length;
      onProgress?.(completed, total, detectedModel);
    }

    return { model: detectedModel };
  };

  inFlightIndexingPromise = run().finally(() => {
    inFlightIndexingPromise = null;
  });

  return inFlightIndexingPromise;
}

/**
 * Fetches or retrieves from memory cache the embedding for a search query
 * using taskType = RETRIEVAL_QUERY.
 */
export async function getQueryEmbedding(
  query: string
): Promise<{ embedding: number[]; model: string; cached: boolean }> {
  const normalized = query.trim();
  const cachedVec = queryEmbeddingCache.get(normalized);
  if (cachedVec) {
    return {
      embedding: cachedVec,
      model: "cached",
      cached: true,
    };
  }

  const payload = await fetchEmbeddingsFromApi([normalized], "RETRIEVAL_QUERY");
  const embedding = payload.embeddings[0];
  if (!embedding || embedding.length === 0) {
    throw new EmbeddingServiceError("Server returned an empty query embedding.");
  }

  queryEmbeddingCache.set(normalized, embedding);
  return {
    embedding,
    model: payload.model,
    cached: false,
  };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    const av = a[i];
    const bv = b[i];
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Ranks filtered papers by cosine similarity against the query embedding.
 */
export async function searchSemantic(
  query: string,
  papers: Paper[],
  filters: SearchFilters,
  topK: number
): Promise<MethodRunResult & { model?: string }> {
  const start = performance.now();

  // Ensure all papers have cached document embeddings first
  let activeModel: string | undefined;
  const missingDocs = papers.filter(
    (p) => !documentEmbeddingCache.has(getDocumentCacheKey(p))
  );
  if (missingDocs.length > 0) {
    const res = await ensurePaperEmbeddings(papers);
    activeModel = res.model;
  }

  const queryRes = await getQueryEmbedding(query);
  if (!queryRes.cached) {
    activeModel = queryRes.model;
  }

  const scored: RankedResult[] = [];
  for (const paper of papers) {
    if (!matchesSearchFilters(paper, filters)) {
      continue;
    }

    const docVec = documentEmbeddingCache.get(getDocumentCacheKey(paper));
    if (!docVec) continue;

    const sim = cosineSimilarity(queryRes.embedding, docVec);
    const clampedScore = Math.min(1, Math.max(0, sim));

    scored.push({
      paper,
      rank: 0,
      score: clampedScore,
      method: "semantic",
      whyRelevant: `Semantic cosine similarity: ${sim.toFixed(4)}`,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  const limited = scored.slice(0, topK).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const elapsedMs = Math.max(0.1, performance.now() - start);
  return {
    method: "semantic",
    results: limited,
    elapsedMs,
    model: activeModel,
  };
}
