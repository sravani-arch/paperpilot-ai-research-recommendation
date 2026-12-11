export function HelpTab() {
  const steps = [
    {
      num: "01",
      title: "Run a Search",
      body: "Start on Home or open the Search tab. Enter keywords, a research question, or paste a full abstract (up to 2,000 characters). Choose TF-IDF, Semantic, or Compare, select Top-K (3, 5, or 10), and optionally filter by publication year range or category.",
    },
    {
      num: "02",
      title: "Interpret Ranked Results",
      body: "Each card displays rank, authors, publication year, categories, an expandable abstract snippet, a cosine similarity bar, and a 'Why relevant' explanation. TF-IDF lists the top overlapping weighted terms; Semantic reports dense cosine similarity. Missing metadata displays 'Not available'.",
    },
    {
      num: "03",
      title: "Compare Methods Side by Side",
      body: "Use the Compare tab to run TF-IDF and dense semantic embeddings simultaneously. Papers appearing in both ranked lists are highlighted, and the summary bar displays Overlap Count, Jaccard Overlap, and execution latency in milliseconds for each method.",
    },
    {
      num: "04",
      title: "Evaluate with Ground-Truth Labels",
      body: "Open the Evaluation tab and pick any of the 8 fixed test queries. Mark candidates in the combined Top-10 pool as Relevant or Not relevant. Select K = 3, 5, or 10 to inspect Precision@K, Recall@K, and nDCG@K per query and macro-averaged across judged queries. Export or import your judgments as JSON.",
    },
    {
      num: "05",
      title: "Upload Your Own CSV Corpus",
      body: "On the Dataset tab, upload a CSV with columns: paper_id, title, abstract, authors (semicolon-separated), published_year, category (semicolon-separated), doi, source_url. Duplicate paper_ids are removed automatically and embeddings are computed with a live progress bar.",
    },
  ];

  return (
    <div className="max-w-3xl space-y-8">
      <div className="pb-4 border-b border-[#e2dfd7]">
        <h1 className="font-serif text-3xl font-bold text-[#0f2342]">
          User Guide
        </h1>
        <p className="mt-2 text-sm text-[#4b5970]">
          Quick reference for searching, comparing lexical vs. semantic
          retrieval, and benchmarking relevance metrics.
        </p>
      </div>

      <div className="space-y-4">
        {steps.map((step) => (
          <section
            key={step.num}
            className="bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-1.5"
          >
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-[#5b6b82]">
                {step.num}.
              </span>
              <h2 className="font-serif text-lg font-semibold text-[#0f2342]">
                {step.title}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#35465e] pl-7">
              {step.body}
            </p>
          </section>
        ))}
      </div>

      <section className="bg-[#f3f1eb] border border-[#e0ddd4] rounded-lg p-5 space-y-2">
        <h2 className="font-serif text-base font-semibold text-[#0f2342]">
          Recommended Contrast Experiment
        </h2>
        <p className="text-sm leading-relaxed text-[#35465e]">
          Try searching{" "}
          <code className="font-mono text-xs bg-white px-1.5 py-0.5 border border-[#dcd8cd] rounded-sm">
            semantic search with sentence embeddings
          </code>{" "}
          in the Compare tab. Both methods surface Sentence-BERT, while dense
          semantic retrieval also captures conceptually related retrieval papers
          (such as Dense Passage Retrieval and Contriever) that use different
          terminology.
        </p>
      </section>
    </div>
  );
}
