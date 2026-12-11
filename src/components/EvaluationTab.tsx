import {
  AlertTriangle,
  Check,
  Download,
  Play,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EVALUATION_TEST_QUERIES } from "../data/testQueries";
import {
  computeAggregateEvaluation,
  QueryRankingRun,
} from "../evaluation/metrics";
import { searchSemantic } from "../retrieval/embeddings";
import { searchTfidf, TfidfIndex } from "../retrieval/tfidf";
import { Paper, RelevanceLabels, TopKOption } from "../types/paper";

interface EvaluationTabProps {
  papers: Paper[];
  tfidfIndex: TfidfIndex;
  labels: RelevanceLabels;
  onUpdateLabels: (next: RelevanceLabels) => void;
}

const EMPTY_FILTERS = { yearMin: null, yearMax: null, categories: [] };

export function EvaluationTab({
  papers,
  tfidfIndex,
  labels,
  onUpdateLabels,
}: EvaluationTabProps) {
  const [selectedQueryId, setSelectedQueryId] = useState<string>(
    EVALUATION_TEST_QUERIES[0].id
  );
  const [evalK, setEvalK] = useState<TopKOption>(5);
  const [runsByQuery, setRunsByQuery] = useState<Record<string, QueryRankingRun>>(
    {}
  );
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const paperMap = useMemo(() => {
    const map = new Map<string, Paper>();
    papers.forEach((p) => map.set(p.paper_id, p));
    return map;
  }, [papers]);

  // Compute TF-IDF baseline for all 8 queries synchronously on corpus changes,
  // and run Semantic rankings when embeddings are ready or requested.
  const runAllEvaluations = async () => {
    setIsEvaluating(true);
    setEvalError(null);
    const nextRuns: Record<string, QueryRankingRun> = {};

    for (const q of EVALUATION_TEST_QUERIES) {
      const tfidfRes = searchTfidf(q.text, tfidfIndex, EMPTY_FILTERS, 10);
      let semanticIds: string[] = [];
      let semanticElapsedMs = 0;

      try {
        const semRes = await searchSemantic(q.text, papers, EMPTY_FILTERS, 10);
        semanticIds = semRes.results.map((r) => r.paper.paper_id);
        semanticElapsedMs = semRes.elapsedMs;
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Semantic embedding service unavailable.";
        setEvalError(msg);
      }

      nextRuns[q.id] = {
        queryId: q.id,
        tfidfIds: tfidfRes.results.map((r) => r.paper.paper_id),
        tfidfElapsedMs: tfidfRes.elapsedMs,
        semanticIds,
        semanticElapsedMs,
      };
    }

    setRunsByQuery(nextRuns);
    setIsEvaluating(false);
  };

  useEffect(() => {
    void runAllEvaluations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [papers, tfidfIndex]);

  const activeQuery =
    EVALUATION_TEST_QUERIES.find((q) => q.id === selectedQueryId) ??
    EVALUATION_TEST_QUERIES[0];

  const activeRun = runsByQuery[activeQuery.id];

  // Top-10 candidate pool combining TF-IDF and Semantic results for the selected query
  const candidatePool = useMemo(() => {
    if (!activeRun) return [];
    const seen = new Set<string>();
    const pool: {
      paper: Paper;
      tfidfRank: number | null;
      semanticRank: number | null;
    }[] = [];

    const maxLen = Math.max(
      activeRun.tfidfIds.length,
      activeRun.semanticIds.length
    );
    for (let i = 0; i < maxLen; i++) {
      const semId = activeRun.semanticIds[i];
      if (semId && !seen.has(semId)) {
        const paper = paperMap.get(semId);
        if (paper) {
          seen.add(semId);
          const tfIdx = activeRun.tfidfIds.indexOf(semId);
          pool.push({
            paper,
            tfidfRank: tfIdx >= 0 ? tfIdx + 1 : null,
            semanticRank: i + 1,
          });
        }
      }
      const tfId = activeRun.tfidfIds[i];
      if (tfId && !seen.has(tfId)) {
        const paper = paperMap.get(tfId);
        if (paper) {
          seen.add(tfId);
          const semIdx = activeRun.semanticIds.indexOf(tfId);
          pool.push({
            paper,
            tfidfRank: i + 1,
            semanticRank: semIdx >= 0 ? semIdx + 1 : null,
          });
        }
      }
    }
    return pool.slice(0, 10);
  }, [activeRun, paperMap]);

  const setPaperJudgment = (
    queryId: string,
    paperId: string,
    isRelevant: boolean
  ) => {
    const currentForQuery = labels[queryId] ?? {};
    const existing = currentForQuery[paperId];

    const updatedForQuery = { ...currentForQuery };
    if (existing === isRelevant) {
      // Clicking the already-selected state clears the judgment
      delete updatedForQuery[paperId];
    } else {
      updatedForQuery[paperId] = isRelevant;
    }

    const nextLabels = { ...labels };
    if (Object.keys(updatedForQuery).length === 0) {
      delete nextLabels[queryId];
    } else {
      nextLabels[queryId] = updatedForQuery;
    }

    onUpdateLabels(nextLabels);
  };

  const totalLabelsCount = useMemo(() => {
    return Object.values(labels).reduce(
      (sum, qMap) => sum + Object.keys(qMap).length,
      0
    );
  }, [labels]);

  const metrics = useMemo(
    () =>
      computeAggregateEvaluation(
        EVALUATION_TEST_QUERIES,
        runsByQuery,
        labels,
        evalK
      ),
    [runsByQuery, labels, evalK]
  );

  const chartData = useMemo(() => {
    if (metrics.evaluatedQueryCount === 0) return [];
    return [
      {
        metric: `Precision@${evalK}`,
        "TF-IDF": Number(metrics.averages.tfidf.precision.toFixed(3)),
        "Semantic Embeddings": Number(
          metrics.averages.semantic.precision.toFixed(3)
        ),
      },
      {
        metric: `Recall@${evalK}`,
        "TF-IDF": Number(metrics.averages.tfidf.recall.toFixed(3)),
        "Semantic Embeddings": Number(metrics.averages.semantic.recall.toFixed(3)),
      },
      {
        metric: `nDCG@${evalK}`,
        "TF-IDF": Number(metrics.averages.tfidf.ndcg.toFixed(3)),
        "Semantic Embeddings": Number(metrics.averages.semantic.ndcg.toFixed(3)),
      },
    ];
  }, [metrics, evalK]);

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      queries: EVALUATION_TEST_QUERIES.map((q) => ({ id: q.id, text: q.text })),
      labels,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "paperpilot_relevance_labels.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        labels?: unknown;
      };
      const candidateLabels =
        parsed && typeof parsed === "object" && "labels" in parsed
          ? parsed.labels
          : parsed;

      if (!candidateLabels || typeof candidateLabels !== "object") {
        throw new Error("Invalid JSON structure. Expected a 'labels' object.");
      }

      const validQueryIds = new Set(EVALUATION_TEST_QUERIES.map((q) => q.id));
      const sanitized: RelevanceLabels = {};

      for (const [qId, qEntries] of Object.entries(
        candidateLabels as Record<string, unknown>
      )) {
        if (!validQueryIds.has(qId) || !qEntries || typeof qEntries !== "object") {
          continue;
        }
        const cleanedEntries: Record<string, boolean> = {};
        for (const [pId, val] of Object.entries(
          qEntries as Record<string, unknown>
        )) {
          if (typeof val === "boolean") {
            cleanedEntries[pId] = val;
          }
        }
        if (Object.keys(cleanedEntries).length > 0) {
          sanitized[qId] = cleanedEntries;
        }
      }

      onUpdateLabels(sanitized);
      setImportFeedback("Relevance labels imported successfully.");
    } catch (err: unknown) {
      setImportFeedback(
        err instanceof Error ? err.message : "Failed to import JSON labels."
      );
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#0f2342]">
            Evaluation Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#4b5970] max-w-2xl">
            Judge relevance across 8 fixed benchmark queries using the combined
            Top-10 candidate pool. Precision@K, Recall@K, and nDCG@K are computed
            strictly from your explicit labels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void runAllEvaluations()}
            disabled={isEvaluating}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0f2342] bg-white border border-[#d6d2c7] hover:border-[#0f2342] rounded-md cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEvaluating ? "Re-ranking..." : "Re-run Rankings"}</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={totalLabelsCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0f2342] bg-white border border-[#d6d2c7] hover:border-[#0f2342] disabled:opacity-50 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0f2342] bg-white border border-[#d6d2c7] hover:border-[#0f2342] rounded-md cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportJson(e)}
            className="hidden"
          />

          {totalLabelsCount > 0 && (
            <button
              type="button"
              onClick={() => onUpdateLabels({})}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#8f2424] bg-white border border-[#e2c2c2] hover:border-[#8f2424] rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Labels</span>
            </button>
          )}
        </div>
      </div>

      {importFeedback && (
        <div className="p-3 bg-[#f0f4fa] border border-[#b7c7de] rounded-md text-xs text-[#0f2342] flex items-center justify-between">
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {evalError && (
        <div
          role="alert"
          className="p-4 bg-[#fdf6ec] border border-[#e3c79b] rounded-md flex items-start gap-3 text-xs text-[#6b440c]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Semantic evaluation rankings unavailable (TF-IDF baseline still active)
            </p>
            <p className="mt-0.5">{evalError}</p>
          </div>
        </div>
      )}

      {/* Labeling Workspace: Query List + Candidate Pool */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 8 Fixed Test Queries */}
        <aside className="lg:col-span-4 bg-white border border-[#e0ddd4] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#e0ddd4] bg-[#f7f5ef] flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold text-[#0f2342]">
              8 Benchmark Queries
            </h2>
            <span className="font-mono tabular-nums text-xs text-[#5b6b82]">
              {totalLabelsCount} labels
            </span>
          </div>

          <div className="divide-y divide-[#eeebe2]">
            {EVALUATION_TEST_QUERIES.map((q) => {
              const qLabels = labels[q.id] ?? {};
              const labeledCount = Object.keys(qLabels).length;
              const relCount = Object.values(qLabels).filter(Boolean).length;
              const isSelected = q.id === selectedQueryId;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQueryId(q.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#0f2342] text-white"
                      : "hover:bg-[#f7f5ef] text-[#0f2342]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span className="font-mono font-semibold">{q.id}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        isSelected ? "text-[#cfd9e8]" : "text-[#5b6b82]"
                      }`}
                    >
                      {labeledCount > 0
                        ? `${relCount} rel / ${labeledCount} judged`
                        : "Unlabeled"}
                    </span>
                  </div>
                  <p className="text-sm font-medium leading-snug">{q.text}</p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Top-10 Combined Candidate Pool */}
        <section className="lg:col-span-8 bg-white border border-[#e0ddd4] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e0ddd4] bg-[#f7f5ef]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[#4b5970]">
                {activeQuery.id} · Top-10 Combined Candidate Pool
              </span>
              <span className="text-xs text-[#5b6b82] font-mono tabular-nums">
                {candidatePool.length} candidates
              </span>
            </div>
            <h2 className="mt-1 font-serif text-xl font-semibold text-[#0f2342]">
              {activeQuery.text}
            </h2>
            <p className="mt-1 text-xs text-[#52627a]">
              {activeQuery.intentNote}
            </p>
          </div>

          {candidatePool.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#52627a]">
              Computing candidate pool...
            </div>
          ) : (
            <div className="divide-y divide-[#eeebe2]">
              {candidatePool.map(({ paper, tfidfRank, semanticRank }) => {
                const judgment = labels[activeQuery.id]?.[paper.paper_id];
                return (
                  <div
                    key={paper.paper_id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#52627a]">
                        <span className="font-mono font-semibold text-[#0f2342]">
                          {paper.paper_id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          TF-IDF: {tfidfRank !== null ? `#${tfidfRank}` : "—"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Semantic:{" "}
                          {semanticRank !== null ? `#${semanticRank}` : "—"}
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-semibold text-[#0f2342]">
                        {paper.title}
                      </h3>
                      <p className="text-xs text-[#4b5970] line-clamp-2">
                        {paper.abstract}
                      </p>
                    </div>

                    {/* Relevant / Not Relevant Checkboxes */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={judgment === true}
                        onClick={() =>
                          setPaperJudgment(activeQuery.id, paper.paper_id, true)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          judgment === true
                            ? "bg-[#194a2e] text-white border-[#194a2e]"
                            : "bg-[#faf9f6] text-[#2c3a4f] border-[#d6d2c7] hover:border-[#194a2e]"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Relevant</span>
                      </button>

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={judgment === false}
                        onClick={() =>
                          setPaperJudgment(activeQuery.id, paper.paper_id, false)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          judgment === false
                            ? "bg-[#8f2424] text-white border-[#8f2424]"
                            : "bg-[#faf9f6] text-[#2c3a4f] border-[#d6d2c7] hover:border-[#8f2424]"
                        }`}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Not relevant</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Metrics & Recharts Comparison Section */}
      <section className="bg-white border border-[#e0ddd4] rounded-lg p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#eeebe2]">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#0f2342]">
              Benchmark Results (K = {evalK})
            </h2>
            <p className="text-xs text-[#52627a] mt-1">
              Macro-averaged across all queries with user-supplied relevance
              labels.
            </p>
          </div>

          <div className="inline-flex p-1 bg-[#f3f1eb] border border-[#e0ddd4] rounded-md self-start">
            {([3, 5, 10] as TopKOption[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setEvalK(k)}
                className={`px-3.5 py-1.5 text-xs font-mono tabular-nums font-medium rounded-sm cursor-pointer ${
                  evalK === k
                    ? "bg-[#0f2342] text-white"
                    : "text-[#42526b] hover:text-[#0f2342]"
                }`}
              >
                K = {k}
              </button>
            ))}
          </div>
        </div>

        {metrics.evaluatedQueryCount === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="font-serif text-xl font-semibold text-[#0f2342]">
              No labels yet
            </p>
            <p className="text-sm text-[#52627a] max-w-md mx-auto">
              Select Relevant or Not relevant on at least one paper in the
              candidate pool above (or import a JSON label file) to compute
              Precision@{evalK}, Recall@{evalK}, and nDCG@{evalK}.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Summary Averages */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-[#faf9f6] border border-[#e6e3da] rounded-md">
                <div className="text-xs text-[#52627a]">
                  Mean Precision@{evalK}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums text-sm">
                  <span>
                    TF-IDF:{" "}
                    <strong className="text-[#0f2342]">
                      {metrics.averages.tfidf.precision.toFixed(3)}
                    </strong>
                  </span>
                  <span>
                    Sem:{" "}
                    <strong className="text-[#1f4e8c]">
                      {metrics.averages.semantic.precision.toFixed(3)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-4 bg-[#faf9f6] border border-[#e6e3da] rounded-md">
                <div className="text-xs text-[#52627a]">Mean Recall@{evalK}</div>
                <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums text-sm">
                  <span>
                    TF-IDF:{" "}
                    <strong className="text-[#0f2342]">
                      {metrics.averages.tfidf.recall.toFixed(3)}
                    </strong>
                  </span>
                  <span>
                    Sem:{" "}
                    <strong className="text-[#1f4e8c]">
                      {metrics.averages.semantic.recall.toFixed(3)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-4 bg-[#faf9f6] border border-[#e6e3da] rounded-md">
                <div className="text-xs text-[#52627a]">Mean nDCG@{evalK}</div>
                <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums text-sm">
                  <span>
                    TF-IDF:{" "}
                    <strong className="text-[#0f2342]">
                      {metrics.averages.tfidf.ndcg.toFixed(3)}
                    </strong>
                  </span>
                  <span>
                    Sem:{" "}
                    <strong className="text-[#1f4e8c]">
                      {metrics.averages.semantic.ndcg.toFixed(3)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-4 bg-[#faf9f6] border border-[#e6e3da] rounded-md">
                <div className="text-xs text-[#52627a]">Avg Response Time</div>
                <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums text-sm">
                  <span>
                    TF-IDF:{" "}
                    <strong className="text-[#0f2342]">
                      {metrics.averages.tfidf.elapsedMs.toFixed(1)}ms
                    </strong>
                  </span>
                  <span>
                    Sem:{" "}
                    <strong className="text-[#1f4e8c]">
                      {metrics.averages.semantic.elapsedMs.toFixed(1)}ms
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Recharts Grouped Bar Chart */}
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6e3da" />
                  <XAxis
                    dataKey="metric"
                    tick={{ fill: "#0f2342", fontSize: 12 }}
                  />
                  <YAxis
                    domain={[0, 1]}
                    tick={{ fill: "#4b5970", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderColor: "#d6d2c7",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="TF-IDF"
                    fill="#64748b"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={56}
                  />
                  <Bar
                    dataKey="Semantic Embeddings"
                    fill="#0f2342"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={56}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Per-Query Breakdown Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#d6d2c7] text-[#4b5970]">
                    <th className="py-2.5 pr-3 font-semibold">Query</th>
                    <th className="py-2.5 px-2 font-semibold text-right">
                      Judged / Rel
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right">
                      TF-IDF P@{evalK}
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right">
                      Sem P@{evalK}
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right">
                      TF-IDF R@{evalK}
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right">
                      Sem R@{evalK}
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-right">
                      TF-IDF nDCG@{evalK}
                    </th>
                    <th className="py-2.5 pl-2 font-semibold text-right">
                      Sem nDCG@{evalK}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eeebe2] font-mono tabular-nums">
                  {metrics.perQuery.map((row) => (
                    <tr key={row.queryId} className="hover:bg-[#faf9f6]">
                      <td className="py-2.5 pr-3 font-sans text-[#0f2342]">
                        <span className="font-mono font-semibold mr-2">
                          {row.queryId}
                        </span>
                        {row.queryText}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#4b5970]">
                        {row.labeledCount} / {row.relevantTotal}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {row.tfidf.precision.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#0f2342]">
                        {row.semantic.precision.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {row.tfidf.recall.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#0f2342]">
                        {row.semantic.recall.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        {row.tfidf.ndcg.toFixed(3)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-[#0f2342]">
                        {row.semantic.ndcg.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
