import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Database,
  GitCompare,
  HelpCircle,
  Search,
} from "lucide-react";
import { useState } from "react";
import { SearchMode, TabId } from "../types/paper";

interface HomeTabProps {
  datasetVersion: string;
  recordCount: number;
  embeddingModel: string;
  onRunQuickSearch: (query: string, mode: SearchMode) => void;
  onSelectTab: (tab: TabId) => void;
}

const EXAMPLE_QUERY = "How can transformers be used for semantic search?";
const SECONDARY_EXAMPLE = "semantic search with sentence embeddings";

export function HomeTab({
  datasetVersion,
  recordCount,
  embeddingModel,
  onRunQuickSearch,
  onSelectTab,
}: HomeTabProps) {
  const [quickQuery, setQuickQuery] = useState(EXAMPLE_QUERY);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent, mode: SearchMode) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) {
      setValidationError("Enter a research topic, question, or abstract to search.");
      return;
    }
    if (trimmed.length > 2000) {
      setValidationError("Query exceeds the 2,000-character limit.");
      return;
    }
    setValidationError(null);
    onRunQuickSearch(trimmed, mode);
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="pt-4 pb-8 border-b border-[#e2dfd7]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-[#4b5970] mb-3">
            Lexical Baseline vs. Semantic Retrieval · {datasetVersion} ·{" "}
            <span className="font-mono">{embeddingModel}</span>
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0f2342] leading-[1.15]">
            PaperPilot: AI-Powered Research Paper Recommendation System
          </h1>
          <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#35465e] max-w-2xl">
            PaperPilot evaluates how classical lexical matching (custom
            TypeScript TF-IDF with smoothed IDF and L2-normalized cosine
            similarity) compares against dense semantic retrieval when
            searching scholarly abstracts by topic, research question, or full
            abstract.
          </p>
        </div>

        {/* Prominent Home Search Box */}
        <form
          onSubmit={(e) => handleSubmit(e, "compare")}
          className="mt-8 bg-white border border-[#d9d6cd] rounded-lg p-5 sm:p-6 max-w-4xl shadow-xs"
        >
          <label
            htmlFor="home-search-input"
            className="block text-sm font-semibold text-[#0f2342] mb-2"
          >
            Query by research topic, question, or abstract
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="home-search-input"
              type="text"
              value={quickQuery}
              onChange={(e) => {
                setQuickQuery(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={EXAMPLE_QUERY}
              className="flex-1 px-4 py-3 text-sm sm:text-base bg-[#faf9f6] border border-[#cfc9bc] rounded-md text-[#0f2342] placeholder:text-[#7c899c] focus:outline-none focus:ring-2 focus:ring-[#0f2342] focus:border-transparent"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0f2342] hover:bg-[#193561] rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0f2342]"
              >
                <GitCompare className="w-4 h-4" aria-hidden="true" />
                <span>Compare Methods</span>
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, "semantic")}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#0f2342] bg-[#f1efe9] hover:bg-[#e5e2d9] border border-[#d6d2c7] rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2342]"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {validationError && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#9f2323]">
              {validationError}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#52627a]">
            <span>Try sample queries:</span>
            <button
              type="button"
              onClick={() => setQuickQuery(EXAMPLE_QUERY)}
              className="underline underline-offset-2 hover:text-[#0f2342] cursor-pointer text-left"
            >
              {EXAMPLE_QUERY}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setQuickQuery(SECONDARY_EXAMPLE)}
              className="underline underline-offset-2 hover:text-[#0f2342] cursor-pointer text-left"
            >
              {SECONDARY_EXAMPLE}
            </button>
          </div>
        </form>
      </section>

      {/* Quick Links Grid */}
      <section aria-labelledby="workspace-sections-heading">
        <div className="flex items-baseline justify-between mb-6">
          <h2
            id="workspace-sections-heading"
            className="font-serif text-2xl font-semibold text-[#0f2342]"
          >
            Workspace Modules
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#5b6b82]">
            {recordCount} indexed papers
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              tab: "search" as TabId,
              title: "Advanced Search",
              desc: "Query with keywords, questions, or abstracts up to 2,000 characters with Top-K, year range, and category filters.",
              icon: Search,
            },
            {
              tab: "compare" as TabId,
              title: "Compare Methods",
              desc: "Inspect TF-IDF vs. semantic embeddings side by side with shared-paper highlights, Jaccard overlap, and latency in ms.",
              icon: GitCompare,
            },
            {
              tab: "evaluation" as TabId,
              title: "Evaluation Dashboard",
              desc: "Judge relevance across 8 fixed test queries, export/import JSON labels, and compute Precision@K, Recall@K, and nDCG@K.",
              icon: BarChart3,
            },
            {
              tab: "dataset" as TabId,
              title: "Dataset & Schema",
              desc: "Inspect missing-value counts, year ranges, and category distributions, or upload your own CSV corpus.",
              icon: Database,
            },
            {
              tab: "about" as TabId,
              title: "About & Limitations",
              desc: "Review project goals, retrieval formulas, dataset provenance, and methodological disclaimers.",
              icon: BookOpen,
            },
            {
              tab: "help" as TabId,
              title: "User Guide",
              desc: "Step-by-step instructions for querying, running side-by-side comparisons, and labeling IR benchmarks.",
              icon: HelpCircle,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onSelectTab(card.tab)}
                className="group text-left bg-white border border-[#e2dfd7] hover:border-[#0f2342] rounded-lg p-6 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2342] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Icon
                      className="w-5 h-5 text-[#1e3a5f]"
                      aria-hidden="true"
                    />
                    <ArrowRight
                      className="w-4 h-4 text-[#8c96a6] group-hover:text-[#0f2342] group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#0f2342]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4b5970]">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
