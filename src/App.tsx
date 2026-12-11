import { useCallback, useEffect, useMemo, useState } from "react";
import { AboutTab } from "./components/AboutTab";
import { CompareTab } from "./components/CompareTab";
import { DatasetTab } from "./components/DatasetTab";
import { DisclaimerFooter } from "./components/DisclaimerFooter";
import { EvaluationTab } from "./components/EvaluationTab";
import { Header } from "./components/Header";
import { HelpTab } from "./components/HelpTab";
import { HomeTab } from "./components/HomeTab";
import { ResultsTab } from "./components/ResultsTab";
import { SearchTab } from "./components/SearchTab";
import { SubStatusStrip } from "./components/SubStatusStrip";
import { computeOverlapStats } from "./evaluation/metrics";
import {
  clearEmbeddingCaches,
  ensurePaperEmbeddings,
  searchSemantic,
} from "./retrieval/embeddings";
import { buildTfidfIndex, searchTfidf } from "./retrieval/tfidf";
import {
  ComparisonSummary,
  MethodRunResult,
  RelevanceLabels,
  SearchFilters,
  SearchMode,
  TabId,
  TopKOption,
} from "./types/paper";
import {
  loadPapersFromCsv,
  loadStarterDataset,
} from "./utils/dataLoader";

export default function App() {
  const starterData = useMemo(() => loadStarterDataset(), []);

  const [dataset, setDataset] = useState(starterData);
  const [isCustomDataset, setIsCustomDataset] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [searchFocusTrigger, setSearchFocusTrigger] = useState(0);

  // Search state
  const [query, setQuery] = useState("How can transformers be used for semantic search?");
  const [searchMode, setSearchMode] = useState<SearchMode>("compare");
  const [topK, setTopK] = useState<TopKOption>(5);
  const [filters, setFilters] = useState<SearchFilters>({
    yearMin: null,
    yearMax: null,
    categories: [],
  });

  // Results & Comparison state
  const [singleResult, setSingleResult] = useState<MethodRunResult | null>(null);
  const [comparisonResult, setComparisonResult] =
    useState<ComparisonSummary | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Embedding startup & model state
  const [embeddingModel, setEmbeddingModel] = useState<string>(
    "Xenova/all-MiniLM-L6-v2"
  );
  const [embeddingProgress, setEmbeddingProgress] = useState<{
    status: "idle" | "loading" | "ready" | "error";
    completed: number;
    total: number;
    errorMessage?: string;
  }>({
    status: "idle",
    completed: 0,
    total: starterData.papers.length,
  });

  // Evaluation labels state (strictly empty until user labels)
  const [evaluationLabels, setEvaluationLabels] = useState<RelevanceLabels>({});

  const tfidfIndex = useMemo(
    () => buildTfidfIndex(dataset.papers),
    [dataset.papers]
  );

  const runEmbeddingIndexing = useCallback(async (papersToIndex = dataset.papers) => {
    setEmbeddingProgress({
      status: "loading",
      completed: 0,
      total: papersToIndex.length,
    });
    try {
      const { model } = await ensurePaperEmbeddings(
        papersToIndex,
        (completed, total, detectedModel) => {
          if (detectedModel) setEmbeddingModel(detectedModel);
          setEmbeddingProgress({
            status: completed >= total ? "ready" : "loading",
            completed,
            total,
          });
        }
      );
      if (model) setEmbeddingModel(model);
      setEmbeddingProgress({
        status: "ready",
        completed: papersToIndex.length,
        total: papersToIndex.length,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to compute paper embeddings.";
      setEmbeddingProgress({
        status: "error",
        completed: 0,
        total: papersToIndex.length,
        errorMessage: msg,
      });
    }
  }, [dataset.papers]);

  useEffect(() => {
    void runEmbeddingIndexing(dataset.papers);
  }, [dataset.papers, runEmbeddingIndexing]);

  const executeCompare = useCallback(
    async (
      queryText: string,
      k: TopKOption,
      activeFilters: SearchFilters
    ) => {
      setIsSearching(true);
      setQuery(queryText);
      setTopK(k);
      setFilters(activeFilters);
      setActiveTab("compare");

      const tfidfRes = searchTfidf(queryText, tfidfIndex, activeFilters, k);
      let semanticRes: MethodRunResult;

      try {
        const res = await searchSemantic(
          queryText,
          dataset.papers,
          activeFilters,
          k
        );
        if (res.model) setEmbeddingModel(res.model);
        semanticRes = res;
      } catch (err: unknown) {
        semanticRes = {
          method: "semantic",
          results: [],
          elapsedMs: 0,
          error:
            err instanceof Error
              ? err.message
              : "Semantic embedding request failed.",
        };
      }

      const tfidfIds = tfidfRes.results.map((r) => r.paper.paper_id);
      const semanticIds = semanticRes.results.map((r) => r.paper.paper_id);
      const overlap = computeOverlapStats(tfidfIds, semanticIds);

      setComparisonResult({
        query: queryText,
        topK: k,
        tfidf: tfidfRes,
        semantic: semanticRes,
        ...overlap,
      });
      setIsSearching(false);
    },
    [dataset.papers, tfidfIndex]
  );

  const executeSingleSearch = useCallback(
    async (params: {
      query: string;
      mode: SearchMode;
      topK: TopKOption;
      filters: SearchFilters;
    }) => {
      if (params.mode === "compare") {
        setSearchMode("compare");
        await executeCompare(params.query, params.topK, params.filters);
        return;
      }

      setIsSearching(true);
      setQuery(params.query);
      setSearchMode(params.mode);
      setTopK(params.topK);
      setFilters(params.filters);
      setActiveTab("results");

      if (params.mode === "tfidf") {
        const res = searchTfidf(
          params.query,
          tfidfIndex,
          params.filters,
          params.topK
        );
        setSingleResult(res);
        setIsSearching(false);
        return;
      }

      // Semantic search with graceful fallback to TF-IDF if embeddings fail
      try {
        const res = await searchSemantic(
          params.query,
          dataset.papers,
          params.filters,
          params.topK
        );
        if (res.model) setEmbeddingModel(res.model);
        setSingleResult(res);
      } catch (err: unknown) {
        const fallback = searchTfidf(
          params.query,
          tfidfIndex,
          params.filters,
          params.topK
        );
        setSingleResult({
          ...fallback,
          error:
            err instanceof Error
              ? err.message
              : "Semantic embedding request failed.",
          usedFallback: true,
        });
      } finally {
        setIsSearching(false);
      }
    },
    [dataset.papers, executeCompare, tfidfIndex]
  );

  const handleQuickSearchFromHome = (quickQuery: string, mode: SearchMode) => {
    void executeSingleSearch({
      query: quickQuery,
      mode,
      topK,
      filters,
    });
  };

  const handleUploadCsv = (csvText: string, fileName: string) => {
    const loaded = loadPapersFromCsv(csvText, {
      version: `Custom CSV (${fileName})`,
      collectedAt: `Uploaded on ${new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })} from "${fileName}".`,
    });
    clearEmbeddingCaches();
    setDataset(loaded);
    setIsCustomDataset(true);
    setSingleResult(null);
    setComparisonResult(null);
    setFilters({ yearMin: null, yearMax: null, categories: [] });
  };

  const handleResetToStarter = () => {
    clearEmbeddingCaches();
    setDataset(starterData);
    setIsCustomDataset(false);
    setSingleResult(null);
    setComparisonResult(null);
    setFilters({ yearMin: null, yearMax: null, categories: [] });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f6] text-[#0f2342]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onStartNewSearch={() => {
          setActiveTab("search");
          setSearchFocusTrigger((n) => n + 1);
        }}
      />

      <SubStatusStrip
        datasetVersion={dataset.stats.version}
        recordCount={dataset.stats.validRecordCount}
        embeddingModel={embeddingModel}
        embeddingProgress={embeddingProgress}
        onRetryEmbeddings={() => void runEmbeddingIndexing(dataset.papers)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === "home" && (
          <HomeTab
            datasetVersion={dataset.stats.version}
            recordCount={dataset.stats.validRecordCount}
            embeddingModel={embeddingModel}
            onRunQuickSearch={handleQuickSearchFromHome}
            onSelectTab={setActiveTab}
          />
        )}

        {activeTab === "search" && (
          <SearchTab
            query={query}
            mode={searchMode}
            topK={topK}
            filters={filters}
            datasetStats={dataset.stats}
            isSearching={isSearching}
            onExecuteSearch={(params) => void executeSingleSearch(params)}
            focusTrigger={searchFocusTrigger}
          />
        )}

        {activeTab === "results" && (
          <ResultsTab
            query={query}
            runResult={singleResult}
            filters={filters}
            isLoading={isSearching}
            onModifySearch={() => {
              setActiveTab("search");
              setSearchFocusTrigger((n) => n + 1);
            }}
          />
        )}

        {activeTab === "compare" && (
          <CompareTab
            query={query}
            topK={topK}
            filters={filters}
            comparison={comparisonResult}
            isLoading={isSearching}
            onRunCompare={(q, k) => void executeCompare(q, k, filters)}
          />
        )}

        {activeTab === "evaluation" && (
          <EvaluationTab
            papers={dataset.papers}
            tfidfIndex={tfidfIndex}
            labels={evaluationLabels}
            onUpdateLabels={setEvaluationLabels}
          />
        )}

        {activeTab === "dataset" && (
          <DatasetTab
            papers={dataset.papers}
            stats={dataset.stats}
            isCustomDataset={isCustomDataset}
            onUploadCsv={handleUploadCsv}
            onResetToStarter={handleResetToStarter}
          />
        )}

        {activeTab === "about" && (
          <AboutTab
            datasetVersion={dataset.stats.version}
            collectedAt={dataset.stats.collectedAt}
            embeddingModel={embeddingModel}
          />
        )}

        {activeTab === "help" && <HelpTab />}
      </main>

      <DisclaimerFooter
        datasetVersion={dataset.stats.version}
        embeddingModel={embeddingModel}
        onSelectTab={setActiveTab}
      />
    </div>
  );
}
