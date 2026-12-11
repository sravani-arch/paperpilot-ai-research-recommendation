import { AlertTriangle, ExternalLink, GitCompare, Search } from "lucide-react";
import { useEffect, useState } from "react";
import {
  ComparisonSummary,
  RankedResult,
  SearchFilters,
  TopKOption,
} from "../types/paper";

interface CompareTabProps {
  query: string;
  topK: TopKOption;
  filters: SearchFilters;
  comparison: ComparisonSummary | null;
  isLoading: boolean;
  onRunCompare: (query: string, topK: TopKOption) => void;
}

function CompareColumnCard({
  item,
  isShared,
  otherRank,
}: {
  item: RankedResult;
  isShared: boolean;
  otherRank?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const { paper } = item;
  const scorePct = Math.round(item.score * 100);
  const snippetLimit = 180;
  const needsTruncation = paper.abstract.length > snippetLimit;
  const displayedAbstract =
    expanded || !needsTruncation
      ? paper.abstract
      : `${paper.abstract.slice(0, snippetLimit).trimEnd()}...`;

  return (
    <article
      className={`rounded-lg p-5 space-y-3 border transition-colors ${
        isShared
          ? "bg-[#f0f4fa] border-[#9bb0cc]"
          : "bg-white border-[#e0ddd4]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4b5970]">
            <span className="font-mono tabular-nums font-semibold text-[#0f2342]">
              Rank #{item.rank}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{paper.paper_id}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {paper.published_year ?? "Not available"}
            </span>
            {isShared && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#173b6c]">
                  In both lists
                  {otherRank !== undefined ? ` (other rank #${otherRank})` : ""}
                </span>
              </>
            )}
          </div>
          <h3 className="font-serif text-lg font-semibold text-[#0f2342] leading-snug">
            {paper.title}
          </h3>
          <p className="text-xs text-[#4b5970]">
            {paper.authors.length > 0
              ? paper.authors.join(", ")
              : "Not available"}
          </p>
        </div>

        <div className="text-right shrink-0 w-24">
          <div className="font-mono tabular-nums text-xs font-semibold text-[#0f2342]">
            {item.score.toFixed(4)}
          </div>
          <div className="mt-1 h-1.5 w-full bg-[#dedad0] rounded-sm overflow-hidden">
            <div
              className="h-full bg-[#0f2342]"
              style={{ width: `${Math.max(4, scorePct)}%` }}
            />
          </div>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[#2c3a4f]">
        {displayedAbstract}
        {needsTruncation && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="ml-1 font-semibold text-[#0f2342] underline underline-offset-2 cursor-pointer"
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        )}
      </p>

      <div className="pt-2.5 border-t border-[#e2dfd7] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[#35465e]">{item.whyRelevant}</span>
        {paper.source_url ? (
          <a
            href={paper.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#0f2342] font-medium underline underline-offset-2 hover:text-[#274b80]"
          >
            <span>Source</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-[#5b6b82]">Source: Not available</span>
        )}
      </div>
    </article>
  );
}

export function CompareTab({
  query: initialQuery,
  topK: initialTopK,
  filters,
  comparison,
  isLoading,
  onRunCompare,
}: CompareTabProps) {
  const [localQuery, setLocalQuery] = useState(
    initialQuery || "semantic search with sentence embeddings"
  );
  const [localTopK, setLocalTopK] = useState<TopKOption>(initialTopK);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) setLocalQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setLocalTopK(initialTopK);
  }, [initialTopK]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = localQuery.trim();
    if (!trimmed) {
      setValidationError("Enter a query to compare TF-IDF and Semantic retrieval.");
      return;
    }
    if (trimmed.length > 2000) {
      setValidationError("Query must be 2,000 characters or fewer.");
      return;
    }
    setValidationError(null);
    onRunCompare(trimmed, localTopK);
  };

  const tfidfRankById = new Map<string, number>();
  const semanticRankById = new Map<string, number>();
  if (comparison) {
    comparison.tfidf.results.forEach((r) =>
      tfidfRankById.set(r.paper.paper_id, r.rank)
    );
    comparison.semantic.results.forEach((r) =>
      semanticRankById.set(r.paper.paper_id, r.rank)
    );
  }
  const sharedSet = new Set(comparison?.overlappingIds ?? []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#0f2342]">
            Compare Retrieval Methods
          </h1>
          <p className="mt-2 text-sm text-[#4b5970] max-w-2xl">
            Execute the same query across custom lexical TF-IDF and dense
            semantic embeddings side by side. Shared papers are highlighted to
            reveal agreement and semantic recall differences.
          </p>
        </div>
      </div>

      {/* Inline Comparison Runner */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#dedad0] rounded-lg p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="compare-query-input" className="sr-only">
              Comparison query
            </label>
            <input
              id="compare-query-input"
              type="text"
              value={localQuery}
              onChange={(e) => {
                setLocalQuery(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g., semantic search with sentence embeddings"
              className="w-full px-4 py-2.5 text-sm bg-[#faf9f6] border border-[#cfc9bc] rounded-md text-[#0f2342] focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex p-1 bg-[#f3f1eb] border border-[#e0ddd4] rounded-md">
              {([3, 5, 10] as TopKOption[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setLocalTopK(k)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-sm whitespace-nowrap cursor-pointer ${
                    localTopK === k
                      ? "bg-[#0f2342] text-white"
                      : "text-[#42526b] hover:text-[#0f2342]"
                  }`}
                >
                  Top {k}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0f2342] hover:bg-[#193561] disabled:opacity-60 rounded-md whitespace-nowrap cursor-pointer"
            >
              <GitCompare className="w-4 h-4" aria-hidden="true" />
              <span>{isLoading ? "Comparing..." : "Run Comparison"}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#52627a]">
          <span>Suggested contrast test:</span>
          <button
            type="button"
            onClick={() => {
              const q = "semantic search with sentence embeddings";
              setLocalQuery(q);
              onRunCompare(q, localTopK);
            }}
            className="underline underline-offset-2 hover:text-[#0f2342] cursor-pointer"
          >
            semantic search with sentence embeddings
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              const q =
                "preventing hallucination in open-domain question answering using external documents";
              setLocalQuery(q);
              onRunCompare(q, localTopK);
            }}
            className="underline underline-offset-2 hover:text-[#0f2342] cursor-pointer"
          >
            preventing hallucination with external documents
          </button>
        </div>

        {validationError && (
          <p role="alert" className="text-xs font-medium text-[#9f2323]">
            {validationError}
          </p>
        )}
      </form>

      {/* Active filter notice */}
      {(filters.yearMin !== null ||
        filters.yearMax !== null ||
        filters.categories.length > 0) && (
        <p className="text-xs text-[#4b5970]">
          Filters applied from Search tab:{" "}
          {filters.yearMin !== null || filters.yearMax !== null
            ? `Year ${filters.yearMin ?? "Any"}–${filters.yearMax ?? "Any"} `
            : ""}
          {filters.categories.length > 0
            ? `· Categories: ${filters.categories.join(", ")}`
            : ""}
        </p>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-busy="true">
          {[1, 2].map((col) => (
            <div
              key={col}
              className="bg-white border border-[#e0ddd4] rounded-lg p-6 space-y-4"
            >
              <div className="h-6 w-48 bg-[#e7e4dc] rounded-sm animate-pulse" />
              <div className="h-28 bg-[#f2efe8] rounded-sm animate-pulse" />
              <div className="h-28 bg-[#f2efe8] rounded-sm animate-pulse" />
            </div>
          ))}
        </div>
      ) : !comparison ? (
        <div className="bg-white border border-[#e0ddd4] rounded-lg p-10 text-center space-y-3">
          <Search className="w-7 h-7 text-[#4b5970] mx-auto" aria-hidden="true" />
          <h2 className="font-serif text-xl font-semibold text-[#0f2342]">
            Ready for Side-by-Side Comparison
          </h2>
          <p className="text-sm text-[#4b5970] max-w-md mx-auto">
            Click &ldquo;Run Comparison&rdquo; above to compare lexical TF-IDF
            and semantic embeddings on your query.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#e0ddd4] rounded-lg p-4">
              <div className="text-xs text-[#52627a]">Overlap Count</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
                {comparison.overlapCount}{" "}
                <span className="text-xs font-normal text-[#5b6b82]">
                  / {comparison.topK}
                </span>
              </div>
            </div>
            <div className="bg-white border border-[#e0ddd4] rounded-lg p-4">
              <div className="text-xs text-[#52627a]">Jaccard Overlap</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
                {(comparison.jaccardOverlap * 100).toFixed(1)}%
              </div>
            </div>
            <div className="bg-white border border-[#e0ddd4] rounded-lg p-4">
              <div className="text-xs text-[#52627a]">TF-IDF Latency</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
                {comparison.tfidf.elapsedMs.toFixed(1)} ms
              </div>
            </div>
            <div className="bg-white border border-[#e0ddd4] rounded-lg p-4">
              <div className="text-xs text-[#52627a]">Semantic Latency</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
                {comparison.semantic.error
                  ? "Error"
                  : `${comparison.semantic.elapsedMs.toFixed(1)} ms`}
              </div>
            </div>
          </div>

          {/* Side-by-Side Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* TF-IDF Column */}
            <section className="space-y-4" aria-labelledby="compare-tfidf-heading">
              <div className="pb-3 border-b border-[#d6d2c7] flex items-baseline justify-between">
                <div>
                  <h2
                    id="compare-tfidf-heading"
                    className="font-serif text-xl font-semibold text-[#0f2342]"
                  >
                    Lexical Baseline (TF-IDF)
                  </h2>
                  <p className="text-xs text-[#52627a]">
                    Exact token overlap · smoothed IDF · L2 cosine
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#0f2342]">
                  {comparison.tfidf.results.length} results ·{" "}
                  {comparison.tfidf.elapsedMs.toFixed(1)} ms
                </span>
              </div>

              {comparison.tfidf.results.length === 0 ? (
                <div className="bg-white border border-[#e0ddd4] rounded-lg p-6 text-sm text-[#4b5970]">
                  No lexical term overlap found for this query.
                </div>
              ) : (
                <div className="space-y-3">
                  {comparison.tfidf.results.map((item) => (
                    <CompareColumnCard
                      key={item.paper.paper_id}
                      item={item}
                      isShared={sharedSet.has(item.paper.paper_id)}
                      otherRank={semanticRankById.get(item.paper.paper_id)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Semantic Column */}
            <section className="space-y-4" aria-labelledby="compare-semantic-heading">
              <div className="pb-3 border-b border-[#d6d2c7] flex items-baseline justify-between">
                <div>
                  <h2
                    id="compare-semantic-heading"
                    className="font-serif text-xl font-semibold text-[#0f2342]"
                  >
                    Semantic Retrieval (Embeddings)
                  </h2>
                  <p className="text-xs text-[#52627a]">
                    Dense vector similarity · RETRIEVAL_QUERY vs DOCUMENT
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#0f2342]">
                  {comparison.semantic.error
                    ? "Unavailable"
                    : `${comparison.semantic.results.length} results · ${comparison.semantic.elapsedMs.toFixed(1)} ms`}
                </span>
              </div>

              {comparison.semantic.error ? (
                <div
                  role="alert"
                  className="bg-[#fdf6ec] border border-[#e3c79b] rounded-lg p-5 flex items-start gap-3 text-sm text-[#6b440c]"
                >
                  <AlertTriangle
                    className="w-5 h-5 shrink-0 mt-0.5 text-[#9c610d]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Semantic embeddings could not be computed
                    </p>
                    <p className="mt-1 text-xs">{comparison.semantic.error}</p>
                  </div>
                </div>
              ) : comparison.semantic.results.length === 0 ? (
                <div className="bg-white border border-[#e0ddd4] rounded-lg p-6 text-sm text-[#4b5970]">
                  No papers matched the current filters.
                </div>
              ) : (
                <div className="space-y-3">
                  {comparison.semantic.results.map((item) => (
                    <CompareColumnCard
                      key={item.paper.paper_id}
                      item={item}
                      isShared={sharedSet.has(item.paper.paper_id)}
                      otherRank={tfidfRankById.get(item.paper.paper_id)}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
