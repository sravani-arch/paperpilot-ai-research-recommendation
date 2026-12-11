import starterCsvRaw from "../data/research_papers_starter_dataset.csv?raw";
import { DatasetStats, Paper } from "../types/paper";

export const STARTER_DATASET_VERSION =
  "Multidisciplinary v2.0 (500 Scholarly Papers)";
export const STARTER_COLLECTED_AT =
  "Expanded December 2026 with 482 English, explicitly CC BY/CC BY-SA journal articles from OpenAlex (2010–2025); the original 18 curated papers are retained.";

const EXPECTED_COLUMNS = [
  "paper_id",
  "title",
  "abstract",
  "authors",
  "published_year",
  "category",
  "doi",
  "source_url",
] as const;

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded commas,
 * escaped double quotes (""), and CRLF/LF line endings.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, ""); // strip optional UTF-8 BOM

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        const next = text[i + 1];
        if (next === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField);
        currentField = "";
      } else if (ch === "\r") {
        if (text[i + 1] === "\n") {
          i++;
        }
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else if (ch === "\n") {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  // Filter out completely empty trailing lines
  return rows.filter((row) => row.some((cell) => cell.trim() !== ""));
}

function splitSemicolonList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(";")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function parseYear(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (Number.isNaN(parsed) || parsed < 1900 || parsed > 2100) {
    return null;
  }
  return parsed;
}

export interface LoadedDatasetResult {
  papers: Paper[];
  stats: DatasetStats;
}

export function loadPapersFromCsv(
  csvText: string,
  options: {
    version: string;
    collectedAt: string;
  }
): LoadedDatasetResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error(
      "CSV must include a header row and at least one data row."
    );
  }

  const rawHeaders = rows[0].map((h) => h.trim().toLowerCase());
  const missingHeaders = EXPECTED_COLUMNS.filter(
    (col) => !rawHeaders.includes(col)
  );
  if (missingHeaders.length > 0) {
    throw new Error(
      `CSV schema mismatch. Missing required column(s): ${missingHeaders.join(", ")}. Expected columns: ${EXPECTED_COLUMNS.join(", ")}.`
    );
  }

  const colIndex: Record<(typeof EXPECTED_COLUMNS)[number], number> = {
    paper_id: rawHeaders.indexOf("paper_id"),
    title: rawHeaders.indexOf("title"),
    abstract: rawHeaders.indexOf("abstract"),
    authors: rawHeaders.indexOf("authors"),
    published_year: rawHeaders.indexOf("published_year"),
    category: rawHeaders.indexOf("category"),
    doi: rawHeaders.indexOf("doi"),
    source_url: rawHeaders.indexOf("source_url"),
  };

  const seenIds = new Set<string>();
  const papers: Paper[] = [];
  const warnings: string[] = [];

  let duplicateIdsRemoved = 0;
  let skippedInvalidRows = 0;

  const missingCounts = {
    paper_id: 0,
    title: 0,
    abstract: 0,
    authors: 0,
    published_year: 0,
    category: 0,
    doi: 0,
    source_url: 0,
  };

  const dataRows = rows.slice(1);

  dataRows.forEach((row, idx) => {
    const rowNumber = idx + 2;
    const getCell = (col: (typeof EXPECTED_COLUMNS)[number]) =>
      (row[colIndex[col]] ?? "").trim();

    const rawId = getCell("paper_id");
    const rawTitle = getCell("title");
    const rawAbstract = getCell("abstract");
    const rawAuthors = getCell("authors");
    const rawYear = getCell("published_year");
    const rawCategory = getCell("category");
    const rawDoi = getCell("doi");
    const rawSourceUrl = getCell("source_url");

    // Validate required fields: title is required, abstract is needed for core search
    if (!rawTitle || !rawAbstract) {
      skippedInvalidRows++;
      if (!rawTitle) missingCounts.title++;
      if (!rawAbstract) missingCounts.abstract++;
      warnings.push(
        `Row ${rowNumber} skipped: missing required ${
          !rawTitle && !rawAbstract
            ? "title and abstract"
            : !rawTitle
            ? "title"
            : "abstract"
        }.`
      );
      return;
    }

    const effectiveId = rawId || `ROW_${rowNumber}`;
    if (!rawId) {
      missingCounts.paper_id++;
      warnings.push(
        `Row ${rowNumber} had an empty paper_id; assigned temporary identifier ${effectiveId}.`
      );
    }

    if (seenIds.has(effectiveId)) {
      duplicateIdsRemoved++;
      warnings.push(
        `Row ${rowNumber} skipped: duplicate paper_id "${effectiveId}".`
      );
      return;
    }
    seenIds.add(effectiveId);

    const authors = splitSemicolonList(rawAuthors);
    if (authors.length === 0) missingCounts.authors++;

    const publishedYear = parseYear(rawYear);
    if (publishedYear === null) missingCounts.published_year++;

    const categories = splitSemicolonList(rawCategory);
    if (categories.length === 0) missingCounts.category++;

    const doi = rawDoi.length > 0 ? rawDoi : null;
    if (!doi) missingCounts.doi++;

    const sourceUrl = rawSourceUrl.length > 0 ? rawSourceUrl : null;
    if (!sourceUrl) missingCounts.source_url++;

    papers.push({
      paper_id: effectiveId,
      title: rawTitle,
      abstract: rawAbstract,
      authors,
      published_year: publishedYear,
      categories,
      doi,
      source_url: sourceUrl,
    });
  });

  if (papers.length === 0) {
    throw new Error(
      "No valid papers remained after validating required fields (title and abstract)."
    );
  }

  const years = papers
    .map((p) => p.published_year)
    .filter((y): y is number => y !== null);
  const yearMin = years.length > 0 ? Math.min(...years) : null;
  const yearMax = years.length > 0 ? Math.max(...years) : null;

  const categoryMap = new Map<string, number>();
  for (const paper of papers) {
    if (paper.categories.length === 0) {
      categoryMap.set("Uncategorized", (categoryMap.get("Uncategorized") ?? 0) + 1);
    } else {
      for (const cat of paper.categories) {
        categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);
      }
    }
  }

  const categories = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  return {
    papers,
    stats: {
      version: options.version,
      collectedAt: options.collectedAt,
      totalRawRows: dataRows.length,
      validRecordCount: papers.length,
      duplicateIdsRemoved,
      skippedInvalidRows,
      missingCounts,
      yearMin,
      yearMax,
      categories,
      warnings,
    },
  };
}

export function loadStarterDataset(): LoadedDatasetResult {
  return loadPapersFromCsv(starterCsvRaw, {
    version: STARTER_DATASET_VERSION,
    collectedAt: STARTER_COLLECTED_AT,
  });
}

export function getPaperDocumentText(paper: Paper): string {
  return `${paper.title}. ${paper.abstract}`;
}
