interface AboutTabProps {
  datasetVersion: string;
  collectedAt: string;
  embeddingModel: string;
}

export function AboutTab({
  datasetVersion,
  collectedAt,
  embeddingModel,
}: AboutTabProps) {
  return (
    <div className="max-w-3xl space-y-10">
      <div className="pb-4 border-b border-[#e2dfd7]">
        <h1 className="font-serif text-3xl font-bold text-[#0f2342]">
          About PaperPilot
        </h1>
        <p className="mt-2 text-sm text-[#4b5970]">
          Project goals, retrieval architectures, dataset provenance, and
          methodological limitations.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-[#0f2342]">
          01. Project Goals
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[#2c3a4f]">
          PaperPilot is an interactive information retrieval workbench built to
          compare classical lexical keyword matching against modern neural
          semantic retrieval. Rather than treating vector search as a black
          box, PaperPilot exposes rankings, similarity scores, shared-term
          explanations, latency measurements, and human-judged IR evaluation
          metrics side by side.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#0f2342]">
          02. Retrieval Methods
        </h2>

        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-2">
          <h3 className="font-serif text-lg font-semibold text-[#0f2342]">
            Lexical Baseline: Custom TypeScript TF-IDF
          </h3>
          <p className="text-sm leading-relaxed text-[#35465e]">
            Each paper is indexed from{" "}
            <code className="font-mono text-xs bg-[#f3f1eb] px-1.5 py-0.5 rounded-sm">
              title + &quot;. &quot; + abstract
            </code>
            . Text is lowercased, stripped of punctuation, tokenized, and
            filtered against an English stopword list. Term weights use
            normalized term frequency multiplied by smoothed inverse document
            frequency{" "}
            <code className="font-mono text-xs bg-[#f3f1eb] px-1.5 py-0.5 rounded-sm">
              idf(t) = ln((1 + N) / (1 + df(t))) + 1
            </code>
            , then L2-normalized. Queries are scored by cosine similarity, and
            top contributing terms are reported directly.
          </p>
        </div>

        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-2">
          <h3 className="font-serif text-lg font-semibold text-[#0f2342]">
            Semantic Retrieval: Dense Embeddings ({embeddingModel})
          </h3>
          <p className="text-sm leading-relaxed text-[#35465e]">
            Paper embeddings are computed once at startup (or upon CSV upload)
            via a server-side endpoint. With a Gemini API key, the server uses
            Gemini embeddings; otherwise it runs a local sentence-transformer
            model. Document vectors are cached in memory, and query vectors are
            computed on demand and cached per query string. Papers are ranked
            by dense cosine similarity, enabling retrieval across synonyms,
            paraphrases, and conceptual phrasing even when exact keywords
            differ.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-[#0f2342]">
          03. Dataset Provenance
        </h2>
        <p className="text-sm leading-relaxed text-[#35465e]">
          Active dataset: <strong className="text-[#0f2342]">{datasetVersion}</strong>.{" "}
          {collectedAt} Missing metadata fields (such as unindexed DOIs on
          preprints) are never synthesized and are explicitly reported as{" "}
          <em>Not available</em>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-[#0f2342]">
          04. Limitations &amp; Disclaimers
        </h2>
        <div className="bg-white border border-[#e0ddd4] rounded-lg p-5 space-y-3 text-sm leading-relaxed text-[#2c3a4f]">
          <p>
            <strong className="text-[#0f2342]">1. Text similarity only:</strong>{" "}
            Relevance scores reflect text similarity only. They are not a
            measure of paper quality, correctness, peer review status, or
            citation impact.
          </p>
          <p>
            <strong className="text-[#0f2342]">2. Corpus scope:</strong>{" "}
            The 500-paper sample spans four OpenAlex research domains, but it is
            not a comprehensive index or uniformly balanced across specialties.
            For broader experiments, upload a larger CSV on the Dataset tab.
          </p>
          <p>
            <strong className="text-[#0f2342]">3. Evaluation dependency:</strong>{" "}
            Evaluation results depend on the quality of the relevance labels you
            provide. Metrics remain hidden until you explicitly judge candidate
            papers.
          </p>
        </div>
      </section>
    </div>
  );
}
