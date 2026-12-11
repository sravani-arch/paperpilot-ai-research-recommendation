import { RotateCcw, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DatasetStats,
  SearchFilters,
  SearchMode,
  TopKOption,
} from "../types/paper";

interface SearchTabProps {
  query: string;
  mode: SearchMode;
  topK: TopKOption;
  filters: SearchFilters;
  datasetStats: DatasetStats;
  isSearching: boolean;
  onExecuteSearch: (params: {
    query: string;
    mode: SearchMode;
    topK: TopKOption;
    filters: SearchFilters;
  }) => void;
  focusTrigger: number;
}

const MAX_QUERY_LENGTH = 2000;

const SAMPLE_PROMPTS = [
  "How can transformers be used for semantic search?",
  "semantic search with sentence embeddings",
  "reducing factual hallucinations using external retrieval memory",
  "sparse lexical expansion over masked language model vocabulary",
];

export function SearchTab({
  query: initialQuery,
  mode: initialMode,
  topK: initialTopK,
  filters: initialFilters,
  datasetStats,
  isSearching,
  onExecuteSearch,
  focusTrigger,
}: SearchTabProps) {
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<SearchMode>(initialMode);
  const [topK, setTopK] = useState<TopKOption>(initialTopK);
  const [yearMinInput, setYearMinInput] = useState<string>(
    initialFilters.yearMin !== null ? String(initialFilters.yearMin) : ""
  );
  const [yearMaxInput, setYearMaxInput] = useState<string>(
    initialFilters.yearMax !== null ? String(initialFilters.yearMax) : ""
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialFilters.categories
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setTopK(initialTopK);
  }, [initialTopK]);

  useEffect(() => {
    if (focusTrigger > 0) {
      textareaRef.current?.focus();
    }
  }, [focusTrigger]);

  const allCategories = datasetStats.categories.map((c) => c.category);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const resetFilters = () => {
    setYearMinInput("");
    setYearMaxInput("");
    setSelectedCategories([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();

    if (!trimmed) {
      setValidationError(
        "Query cannot be empty. Enter keywords, a research question, or an abstract."
      );
      return;
    }

    if (query.length > MAX_QUERY_LENGTH) {
      setValidationError(
        `Query length (${query.length} characters) exceeds the maximum allowed ${MAX_QUERY_LENGTH} characters.`
      );
      return;
    }

    const parsedMin = yearMinInput.trim()
      ? Number.parseInt(yearMinInput.trim(), 10)
      : null;
    const parsedMax = yearMaxInput.trim()
      ? Number.parseInt(yearMaxInput.trim(), 10)
      : null;

    if (
      (parsedMin !== null && Number.isNaN(parsedMin)) ||
      (parsedMax !== null && Number.isNaN(parsedMax))
    ) {
      setValidationError("Year filter bounds must be valid four-digit years.");
      return;
    }

    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      setValidationError("Minimum year cannot be greater than maximum year.");
      return;
    }

    setValidationError(null);
    onExecuteSearch({
      query: trimmed,
      mode,
      topK,
      filters: {
        yearMin: parsedMin,
        yearMax: parsedMax,
        categories: selectedCategories,
      },
    });
  };

  const charCount = query.length;
  const isOverLimit = charCount > MAX_QUERY_LENGTH;

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#0f2342]">
          Search Literature Corpus
        </h1>
        <p className="mt-2 text-sm text-[#4b5970]">
          Enter keywords, a natural-language research question, or paste a full
          abstract (up to 2,000 characters). Configure retrieval mode, Top-K
          depth, and metadata filters below.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#dedad0] rounded-lg p-6 space-y-6"
      >
        {/* Textarea Query Input */}
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <label
              htmlFor="search-textarea"
              className="text-sm font-semibold text-[#0f2342]"
            >
              Research Query or Abstract
            </label>
            <span
              className={`text-xs font-mono tabular-nums ${
                isOverLimit ? "text-[#9f2323] font-semibold" : "text-[#5b6b82]"
              }`}
            >
              {charCount} / {MAX_QUERY_LENGTH} chars
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id="search-textarea"
            rows={4}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="e.g., How can transformers be used for semantic search?"
            className={`w-full px-4 py-3 text-sm leading-relaxed bg-[#faf9f6] border rounded-md text-[#0f2342] placeholder:text-[#7c899c] focus:outline-none focus:ring-2 ${
              isOverLimit
                ? "border-[#9f2323] focus:ring-[#9f2323]"
                : "border-[#cfc9bc] focus:ring-[#0f2342]"
            }`}
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#52627a]">
            <span className="font-medium text-[#35465e]">Samples:</span>
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  setValidationError(null);
                }}
                className="underline underline-offset-2 hover:text-[#0f2342] cursor-pointer text-left"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Retrieval Method + Top-K + Year Range */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-[#ece9e0]">
          {/* Method Selector */}
          <div>
            <span className="block text-xs font-semibold text-[#0f2342] mb-2">
              Retrieval Method
            </span>
            <div
              role="radiogroup"
              aria-label="Retrieval method"
              className="inline-flex p-1 bg-[#f3f1eb] border border-[#e0ddd4] rounded-md w-full"
            >
              {(
                [
                  { id: "tfidf", label: "TF-IDF" },
                  { id: "semantic", label: "Semantic" },
                  { id: "compare", label: "Compare" },
                ] as const
              ).map((option) => {
                const active = mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMode(option.id)}
                    className={`flex-1 py-2 px-3 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#0f2342] text-white"
                        : "text-[#42526b] hover:text-[#0f2342]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Top-K Selector */}
          <div>
            <span className="block text-xs font-semibold text-[#0f2342] mb-2">
              Top-K Results
            </span>
            <div
              role="radiogroup"
              aria-label="Top-K results"
              className="inline-flex p-1 bg-[#f3f1eb] border border-[#e0ddd4] rounded-md w-full"
            >
              {([3, 5, 10] as TopKOption[]).map((k) => {
                const active = topK === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTopK(k)}
                    className={`flex-1 py-2 px-3 text-xs font-mono tabular-nums font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#0f2342] text-white"
                        : "text-[#42526b] hover:text-[#0f2342]"
                    }`}
                  >
                    Top {k}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Year Range */}
          <div>
            <span className="block text-xs font-semibold text-[#0f2342] mb-2">
              Published Year Range{" "}
              {datasetStats.yearMin !== null && datasetStats.yearMax !== null && (
                <span className="font-mono font-normal text-[#5b6b82]">
                  ({datasetStats.yearMin}–{datasetStats.yearMax})
                </span>
              )}
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                aria-label="Minimum publication year"
                placeholder={
                  datasetStats.yearMin ? String(datasetStats.yearMin) : "From"
                }
                value={yearMinInput}
                onChange={(e) => setYearMinInput(e.target.value)}
                min={1900}
                max={2100}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#faf9f6] border border-[#cfc9bc] rounded-md text-[#0f2342] focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
              <span className="text-xs text-[#6b788c]">to</span>
              <input
                type="number"
                aria-label="Maximum publication year"
                placeholder={
                  datasetStats.yearMax ? String(datasetStats.yearMax) : "To"
                }
                value={yearMaxInput}
                onChange={(e) => setYearMaxInput(e.target.value)}
                min={1900}
                max={2100}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#faf9f6] border border-[#cfc9bc] rounded-md text-[#0f2342] focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>
        </div>

        {/* Category Multi-Select Filter */}
        <div className="pt-4 border-t border-[#ece9e0]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-[#0f2342]">
              Category Filter{" "}
              <span className="font-normal text-[#5b6b82]">
                ({selectedCategories.length === 0
                  ? "All categories included"
                  : `${selectedCategories.length} selected`}
                )
              </span>
            </span>
            {(selectedCategories.length > 0 || yearMinInput || yearMaxInput) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs text-[#4b5970] hover:text-[#0f2342] underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Reset filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {allCategories.map((cat) => {
              const selected = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? "bg-[#0f2342] text-white border-[#0f2342]"
                      : "bg-[#faf9f6] text-[#35465e] border-[#d6d2c7] hover:border-[#0f2342]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="p-3 bg-[#fdf3f3] border border-[#e6baba] rounded-md text-xs font-medium text-[#8f2424]"
          >
            {validationError}
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#0f2342] hover:bg-[#193561] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0f2342]"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>
              {isSearching
                ? "Running Retrieval..."
                : mode === "compare"
                ? "Run Side-by-Side Comparison"
                : mode === "semantic"
                ? "Run Semantic Search"
                : "Run TF-IDF Search"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
