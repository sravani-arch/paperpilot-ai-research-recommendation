import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";

interface SubStatusStripProps {
  datasetVersion: string;
  recordCount: number;
  embeddingModel: string;
  embeddingProgress: {
    status: "idle" | "loading" | "ready" | "error";
    completed: number;
    total: number;
    errorMessage?: string;
  };
  onRetryEmbeddings: () => void;
}

export function SubStatusStrip({
  datasetVersion,
  recordCount,
  embeddingModel,
  embeddingProgress,
  onRetryEmbeddings,
}: SubStatusStripProps) {
  const pct =
    embeddingProgress.total > 0
      ? Math.round((embeddingProgress.completed / embeddingProgress.total) * 100)
      : 0;

  return (
    <div className="bg-[#f3f1eb] border-b border-[#e2dfd7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#42526b]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Dataset: <strong className="font-semibold text-[#0f2342]">{datasetVersion}</strong>{" "}
            <span className="font-mono tabular-nums text-[#5b6b82]">({recordCount} papers)</span>
          </span>
          <span aria-hidden="true" className="text-[#b8b3a6]">·</span>
          <span>
            Embedding model:{" "}
            <span className="font-mono text-[#0f2342] font-medium">
              {embeddingModel}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3 min-w-[220px] sm:justify-end">
          {embeddingProgress.status === "loading" && (
            <div className="flex items-center gap-2.5 w-full sm:w-64">
              <div
                className="flex-1 h-1.5 bg-[#dcd8cd] rounded-sm overflow-hidden"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Computing paper embeddings"
              >
                <div
                  className="h-full bg-[#0f2342] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-mono tabular-nums text-[#0f2342] whitespace-nowrap">
                Indexing {embeddingProgress.completed}/{embeddingProgress.total}
              </span>
            </div>
          )}

          {embeddingProgress.status === "ready" && (
            <span className="inline-flex items-center gap-1.5 text-[#1f5133] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {embeddingProgress.total} embeddings cached
              </span>
            </span>
          )}

          {embeddingProgress.status === "error" && (
            <div className="flex items-center gap-2 text-[#8f2424]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Semantic embeddings unavailable (TF-IDF active)</span>
              <button
                type="button"
                onClick={onRetryEmbeddings}
                className="inline-flex items-center gap-1 underline font-medium hover:text-[#5c1414] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
