export type TabId =
  | "home"
  | "search"
  | "results"
  | "compare"
  | "evaluation"
  | "dataset"
  | "about"
  | "help";

export type RetrievalMethod = "tfidf" | "semantic";
export type SearchMode = RetrievalMethod | "compare";
export type TopKOption = 3 | 5 | 10;

export interface Paper {
  paper_id: string;
  title: string;
  abstract: string;
  authors: string[];
  published_year: number | null;
  categories: string[];
  doi: string | null;
  source_url: string | null;
}

export interface DatasetColumnMissingCounts {
  paper_id: number;
  title: number;
  abstract: number;
  authors: number;
  published_year: number;
  category: number;
  doi: number;
  source_url: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface DatasetStats {
  version: string;
  collectedAt: string;
  totalRawRows: number;
  validRecordCount: number;
  duplicateIdsRemoved: number;
  skippedInvalidRows: number;
  missingCounts: DatasetColumnMissingCounts;
  yearMin: number | null;
  yearMax: number | null;
  categories: CategoryCount[];
  warnings: string[];
}

export interface SearchFilters {
  yearMin: number | null;
  yearMax: number | null;
  categories: string[];
}

export interface TermContribution {
  term: string;
  weight: number;
}

export interface RankedResult {
  paper: Paper;
  rank: number;
  score: number; // Cosine similarity in [0, 1]
  method: RetrievalMethod;
  whyRelevant: string;
  topTerms?: TermContribution[];
}

export interface MethodRunResult {
  method: RetrievalMethod;
  results: RankedResult[];
  elapsedMs: number;
  error?: string;
  usedFallback?: boolean;
}

export interface ComparisonSummary {
  query: string;
  topK: TopKOption;
  tfidf: MethodRunResult;
  semantic: MethodRunResult;
  overlappingIds: string[];
  overlapCount: number;
  jaccardOverlap: number;
}

export interface TestQuery {
  id: string;
  text: string;
  intentNote: string;
}

/**
 * Map from queryId -> (paper_id -> true for relevant, false for not relevant).
 */
export type RelevanceLabels = Record<string, Record<string, boolean>>;

export interface QueryMetricsRow {
  queryId: string;
  queryText: string;
  labeledCount: number;
  relevantTotal: number;
  tfidf: {
    precision: number;
    recall: number;
    ndcg: number;
    elapsedMs: number;
  };
  semantic: {
    precision: number;
    recall: number;
    ndcg: number;
    elapsedMs: number;
  };
}

export interface AggregateEvaluationMetrics {
  k: TopKOption;
  evaluatedQueryCount: number;
  perQuery: QueryMetricsRow[];
  averages: {
    tfidf: {
      precision: number;
      recall: number;
      ndcg: number;
      elapsedMs: number;
    };
    semantic: {
      precision: number;
      recall: number;
      ndcg: number;
      elapsedMs: number;
    };
  };
}
