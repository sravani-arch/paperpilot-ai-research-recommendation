import { AlertTriangle, ExternalLink, RotateCcw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DatasetStats, Paper } from "../types/paper";

interface DatasetTabProps {
  papers: Paper[];
  stats: DatasetStats;
  isCustomDataset: boolean;
  onUploadCsv: (csvText: string, fileName: string) => void;
  onResetToStarter: () => void;
}

export function DatasetTab({
  papers,
  stats,
  isCustomDataset,
  onUploadCsv,
  onResetToStarter,
}: DatasetTabProps) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const content = await file.text();
      onUploadCsv(content, file.name);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to parse uploaded CSV."
      );
    } finally {
      e.target.value = "";
    }
  };

  const missingRows: { column: string; missing: number; note: string }[] = [
    {
      column: "paper_id",
      missing: stats.missingCounts.paper_id,
      note: "Auto-assigned row ID if blank; duplicates removed",
    },
    {
      column: "title",
      missing: stats.missingCounts.title,
      note: "Required for indexing (missing rows skipped)",
    },
    {
      column: "abstract",
      missing: stats.missingCounts.abstract,
      note: "Required for core search (missing rows skipped)",
    },
    {
      column: "authors",
      missing: stats.missingCounts.authors,
      note: 'Semicolon-separated; shows "Not available" if blank',
    },
    {
      column: "published_year",
      missing: stats.missingCounts.published_year,
      note: '4-digit year; shows "Not available" if missing',
    },
    {
      column: "category",
      missing: stats.missingCounts.category,
      note: 'Semicolon-separated; shows "Not available" if blank',
    },
    {
      column: "doi",
      missing: stats.missingCounts.doi,
      note: 'Optional identifier; shows "Not available" if blank',
    },
    {
      column: "source_url",
      missing: stats.missingCounts.source_url,
      note: 'Optional link; shows "Not available" if blank',
    },
  ];

  const totalMissing = Object.values(stats.missingCounts).reduce(
    (a, b) => a + b,
    0
  );

  const filteredPapers = papers.filter((p) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.paper_id.toLowerCase().includes(q) ||
      p.authors.join(" ").toLowerCase().includes(q) ||
      p.categories.join(" ").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {/* Header + Upload CSV Action */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b border-[#e2dfd7]">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#0f2342]">
            Dataset &amp; Corpus Audit
          </h1>
          <p className="mt-2 text-sm text-[#4b5970] max-w-2xl">
            Inspect active corpus statistics, missing-value audits, and category
            distributions, or upload a custom CSV following the 8-column schema.
          </p>
          <p className="mt-1.5 text-xs text-[#5b6b82]">
            <strong className="text-[#0f2342]">Collected-at note:</strong>{" "}
            {stats.collectedAt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0f2342] hover:bg-[#193561] rounded-md cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload CSV</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          {isCustomDataset && (
            <button
              type="button"
              onClick={onResetToStarter}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#0f2342] bg-white border border-[#d6d2c7] hover:border-[#0f2342] rounded-md cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Starter CSV</span>
            </button>
          )}
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="p-4 bg-[#fdf3f3] border border-[#e6baba] rounded-md flex items-start gap-3 text-sm text-[#8f2424]"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">CSV Upload Validation Error</p>
            <p className="text-xs mt-1">{uploadError}</p>
          </div>
        </div>
      )}

      {stats.warnings.length > 0 && (
        <div className="p-4 bg-[#fdf6ec] border border-[#e3c79b] rounded-md text-xs text-[#6b440c] space-y-1">
          <p className="font-semibold">Ingestion Warnings</p>
          <ul className="list-disc pl-5 space-y-0.5">
            {stats.warnings.slice(0, 8).map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5">
          <div className="text-xs text-[#52627a]">Valid Record Count</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
            {stats.validRecordCount}
          </div>
          <div className="mt-1 text-xs text-[#5b6b82] font-mono tabular-nums">
            {stats.duplicateIdsRemoved} duplicates removed
          </div>
        </div>

        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5">
          <div className="text-xs text-[#52627a]">Published Year Range</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
            {stats.yearMin !== null && stats.yearMax !== null
              ? `${stats.yearMin}–${stats.yearMax}`
              : "Not available"}
          </div>
          <div className="mt-1 text-xs text-[#5b6b82]">
            {stats.version}
          </div>
        </div>

        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5">
          <div className="text-xs text-[#52627a]">Distinct Categories</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
            {stats.categories.length}
          </div>
          <div className="mt-1 text-xs text-[#5b6b82]">
            Semicolon-delimited tags
          </div>
        </div>

        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5">
          <div className="text-xs text-[#52627a]">Missing Field Values</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0f2342]">
            {totalMissing}
          </div>
          <div className="mt-1 text-xs text-[#5b6b82]">
            Displayed as &ldquo;Not available&rdquo;
          </div>
        </div>
      </div>

      {/* Missing-Value Audit + Category Distribution Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Missing Values Table */}
        <section className="lg:col-span-5 bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0f2342]">
              Missing-Value Audit
            </h2>
            <p className="text-xs text-[#52627a] mt-0.5">
              Expected schema: paper_id, title, abstract, authors,
              published_year, category, doi, source_url
            </p>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#d6d2c7] text-[#4b5970]">
                <th className="py-2 font-semibold">Column</th>
                <th className="py-2 text-right font-semibold">Missing</th>
                <th className="py-2 pl-3 font-semibold">Handling</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeebe2]">
              {missingRows.map((row) => (
                <tr key={row.column}>
                  <td className="py-2 font-mono font-medium text-[#0f2342]">
                    {row.column}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-[#0f2342]">
                    {row.missing}
                  </td>
                  <td className="py-2 pl-3 text-[#52627a]">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Category Distribution Recharts Bar Chart */}
        <section className="lg:col-span-7 bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0f2342]">
              Category Distribution
            </h2>
            <p className="text-xs text-[#52627a] mt-0.5">
              Paper counts per research category (papers may belong to multiple
              categories).
            </p>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.categories}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6e3da" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "#4b5970", fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={165}
                  tick={{ fill: "#0f2342", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#d6d2c7",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Papers"
                  fill="#0f2342"
                  radius={[0, 3, 3, 0]}
                  maxBarSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Inspectable Corpus Table */}
      <section className="bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold text-[#0f2342]">
            Corpus Records ({filteredPapers.length})
          </h2>
          <input
            type="search"
            aria-label="Filter corpus table"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter by ID, title, author, or category..."
            className="w-full sm:w-72 px-3 py-2 text-xs bg-[#faf9f6] border border-[#cfc9bc] rounded-md text-[#0f2342] focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#d6d2c7] text-[#4b5970]">
                <th className="py-2.5 pr-3 font-semibold">ID</th>
                <th className="py-2.5 px-3 font-semibold">Title &amp; Authors</th>
                <th className="py-2.5 px-3 font-semibold text-right">Year</th>
                <th className="py-2.5 px-3 font-semibold">Categories</th>
                <th className="py-2.5 px-3 font-semibold">DOI</th>
                <th className="py-2.5 pl-3 font-semibold text-right">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeebe2]">
              {filteredPapers.map((p) => (
                <tr key={p.paper_id} className="hover:bg-[#faf9f6] align-top">
                  <td className="py-3 pr-3 font-mono font-semibold text-[#0f2342] whitespace-nowrap">
                    {p.paper_id}
                  </td>
                  <td className="py-3 px-3 max-w-md">
                    <div className="font-serif text-sm font-semibold text-[#0f2342]">
                      {p.title}
                    </div>
                    <div className="mt-0.5 text-[#52627a]">
                      {p.authors.length > 0
                        ? p.authors.join(", ")
                        : "Not available"}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0f2342]">
                    {p.published_year ?? "Not available"}
                  </td>
                  <td className="py-3 px-3 text-[#42526b]">
                    {p.categories.length > 0
                      ? p.categories.join(" · ")
                      : "Not available"}
                  </td>
                  <td className="py-3 px-3 font-mono text-[#42526b] whitespace-nowrap">
                    {p.doi ? (
                      <a
                        href={`https://doi.org/${p.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-2 hover:text-[#0f2342]"
                      >
                        {p.doi}
                      </a>
                    ) : (
                      <span>Not available</span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    {p.source_url ? (
                      <a
                        href={p.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0f2342] underline underline-offset-2"
                      >
                        <span>Link</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-[#5b6b82]">Not available</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
