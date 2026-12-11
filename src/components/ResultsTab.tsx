import { AlertTriangle, ExternalLink, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { MethodRunResult, RankedResult, SearchFilters } from "../types/paper";

interface ResultsTabProps {
  query: string;
  runResult: MethodRunResult | null;
  filters: SearchFilters;
  isLoading: boolean;
  onModifySearch: () => void;
}

export function PaperResultCard({ item }: { item: RankedResult }) {
  const [expanded, setExpanded] = useState(false);
  const { paper } = item;
  const scorePercent = Math.round(item.score * 100);
  const snippetLimit = 220;
  const needsTruncation = paper.abstract.length > snippetLimit;
  const displayedAbstract =
    expanded || !needsTruncation
      ? paper.abstract
      : `${paper.abstract.slice(0, snippetLimit).trimEnd()}...`;

  const authorsDisplay =
    paper.authors.length > 0 ? paper.authors.join(", ") : "Not available";
  const yearDisplay =
    paper.published_year !== null ? String(paper.published_year) : "Not available";
  const categoriesDisplay =
    paper.categories.length > 0 ? paper.categories.join(" · ") : "Not available";

  return (
    <article className="bg-white border border-[#e0ddd4] rounded-lg p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#52627a]">
            <span className="font-mono tabular-nums font-semibold text-[#0f2342]">
              #{item.rank}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#5b6b82]">{paper.paper_id}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{yearDisplay}</span>
            <span aria-hidden="true">·</span>
            <span>{categoriesDisplay}</span>
          </div>

          <h3 className="font-serif text-xl font-semibold text-[#0f2342] leading-snug">
            {paper.title}
          </h3>

          <p className="text-sm text-[#42526b]">{authorsDisplay}</p>
        </div>

        {/* Relevance Score Bar */}
        <div className="sm:w-44 shrink-0 sm:text-right space-y-1.5">
          <div className="flex sm:justify-end items-baseline gap-2">
            <span className="text-xs text-[#5b6b82]">Cosine score</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-[#0f2342]">
              {item.score.toFixed(4)}
            </span>
          </div>
          <div
            className="w-full h-2 bg-[#ece9e0] rounded-sm overflow-hidden"
            aria-label={`Relevance score ${scorePercent} percent`}
          >
            <div
              className="h-full bg-[#0f2342] transition-all duration-200"
              style={{ width: `${Math.max(4, scorePercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Abstract Snippet with Show More */}
      <div className="text-sm leading-relaxed text-[#2c3a4f]">
        <p>
          {displayedAbstract}{" "}
          {needsTruncation && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="ml-1 text-xs font-semibold text-[#0f2342] underline underline-offset-2 hover:text-[#274b80] cursor-pointer"
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          )}
        </p>
      </div>

      {/* Why Relevant + Source / DOI Links */}
      <div className="pt-3 border-t border-[#eeebe2] flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
        <p className="text-[#35465e]">
          <span className="font-semibold text-[#0f2342]">Why relevant:</span>{" "}
          <span className="font-mono">{item.whyRelevant}</span>
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
          <div>
            <span className="text-[#6b788c]">DOI: </span>
            {paper.doi ? (
              <a
                href={`https://doi.org/${paper.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[#0f2342] underline underline-offset-2 hover:text-[#274b80]"
              >
                <span>{paper.doi}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-[#5b6b82]">Not available</span>
            )}
          </div>

          <div>
            {paper.source_url ? (
              <a
                href={paper.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#0f2342] underline underline-offset-2 hover:text-[#274b80]"
              >
                <span>Open source paper</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-[#5b6b82]">Source link: Not available</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ResultsTab({
  query,
  runResult,
  filters,
  isLoading,
  onModifySearch,
}: ResultsTabProps) {
  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading search results">
        <div className="h-8 w-64 bg-[#e7e4dc] rounded-sm animate-pulse" />
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white border border-[#e0ddd4] rounded-lg p-6 space-y-3"
          >
            <div className="h-4 w-48 bg-[#ece9e0] rounded-sm animate-pulse" />
            <div className="h-6 w-3/4 bg-[#e7e4dc] rounded-sm animate-pulse" />
            <div className="h-14 w-full bg-[#f2efe8] rounded-sm animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (!runResult) {
    return (
      <div className="bg-white border border-[#e0ddd4] rounded-lg p-10 text-center max-w-2xl mx-auto space-y-4">
        <Search className="w-8 h-8 text-[#4b5970] mx-auto" aria-hidden="true" />
        <h2 className="font-serif text-2xl font-semibold text-[#0f2342]">
          No Search Executed Yet
        </h2>
        <p className="text-sm text-[#4b5970]">
          Run a query from the Home or Search tab to view ranked papers,
          similarity scores, and term-level or embedding-based explanations.
        </p>
        <button
          type="button"
          onClick={onModifySearch}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0f2342] hover:bg-[#193561] rounded-md cursor-pointer"
        >
          Go to Search
        </button>
      </div>
    );
  }

  const methodLabel =
    runResult.method === "semantic"
      ? "Semantic Retrieval (Dense Embeddings)"
      : "Lexical Baseline (TF-IDF)";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#e2dfd7]">
        <div>
          <p className="text-xs font-medium text-[#52627a]">
            {methodLabel} ·{" "}
            <span className="font-mono tabular-nums">
              {runResult.elapsedMs.toFixed(1)} ms
            </span>{" "}
            ·{" "}
            <span className="font-mono tabular-nums">
              {runResult.results.length} result
              {runResult.results.length === 1 ? "" : "s"}
            </span>
          </p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#0f2342]">
            Results for &ldquo;{query}&rdquo;
          </h1>
        </div>

        <button
          type="button"
          onClick={onModifySearch}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0f2342] bg-white border border-[#d6d2c7] hover:border-[#0f2342] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refine Query &amp; Filters</span>
        </button>
      </div>

      {/* Active filter summary */}
      {(filters.yearMin !== null ||
        filters.yearMax !== null ||
        filters.categories.length > 0) && (
        <div className="text-xs text-[#4b5970] flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[#0f2342]">Active filters:</span>
          {(filters.yearMin !== null || filters.yearMax !== null) && (
            <span className="font-mono tabular-nums">
              Year {filters.yearMin ?? "Any"}–{filters.yearMax ?? "Any"}
            </span>
          )}
          {filters.categories.length > 0 && (
            <span>Categories: {filters.categories.join(", ")}</span>
          )}
        </div>
      )}

      {/* Error / Fallback Warning */}
      {runResult.error && (
        <div
          role="alert"
          className="p-4 bg-[#fdf6ec] border border-[#e3c79b] rounded-md flex items-start gap-3 text-sm text-[#6b440c]"
        >
          <AlertTriangle
            className="w-5 h-5 shrink-0 mt-0.5 text-[#9c610d]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              {runResult.usedFallback
                ? "Semantic embedding request failed — fell back to TF-IDF lexical retrieval."
                : "Retrieval notice"}
            </p>
            <p className="mt-1 text-xs">{runResult.error}</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {runResult.results.length === 0 ? (
        <div className="bg-white border border-[#e0ddd4] rounded-lg p-10 text-center space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0f2342]">
            No Matching Papers Found
          </h2>
          <p className="text-sm text-[#4b5970] max-w-lg mx-auto">
            {runResult.method === "tfidf"
              ? "No papers matched the exact lexical terms of your query under the current filters. Try Semantic Retrieval to match conceptually related papers, or broaden your filters."
              : "No papers satisfied the selected year or category filters."}
          </p>
          <button
            type="button"
            onClick={onModifySearch}
            className="mt-2 inline-flex items-center px-4 py-2 text-xs font-medium text-white bg-[#0f2342] hover:bg-[#193561] rounded-md cursor-pointer"
          >
            Adjust Search &amp; Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {runResult.results.map((item) => (
            <PaperResultCard key={item.paper.paper_id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
