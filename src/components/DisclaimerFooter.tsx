import { TabId } from "../types/paper";

interface DisclaimerFooterProps {
  datasetVersion: string;
  embeddingModel: string;
  onSelectTab: (tab: TabId) => void;
}

export function DisclaimerFooter({
  datasetVersion,
  embeddingModel,
  onSelectTab,
}: DisclaimerFooterProps) {
  return (
    <footer className="mt-16 border-t border-[#e2dfd7] bg-[#f3f1eb]/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-[#e2dfd7]">
          <div>
            <h3 className="font-serif text-sm font-semibold text-[#0f2342] mb-1.5">
              Text Similarity Only
            </h3>
            <p className="text-xs leading-relaxed text-[#4b5970]">
              Relevance scores reflect text similarity only. They are not a
              measure of paper quality, correctness, peer review status, or
              citation impact.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-sm font-semibold text-[#0f2342] mb-1.5">
              Corpus Scope Notice
            </h3>
            <p className="text-xs leading-relaxed text-[#4b5970]">
              This 500-paper sample spans four OpenAlex research domains, but
              it is not a comprehensive index or uniformly balanced across
              specialties.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-sm font-semibold text-[#0f2342] mb-1.5">
              Evaluation Dependency
            </h3>
            <p className="text-xs leading-relaxed text-[#4b5970]">
              Evaluation results depend on the quality of the relevance labels
              you provide. No pre-filled scores or synthetic ground-truth labels
              are assumed.
            </p>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#5b6b82]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-serif font-semibold text-[#0f2342]">
              PaperPilot
            </span>
            <span aria-hidden="true">·</span>
            <span>{datasetVersion}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{embeddingModel}</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onSelectTab("about")}
              className="hover:text-[#0f2342] underline-offset-4 hover:underline cursor-pointer"
            >
              Methodology &amp; Limitations
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("help")}
              className="hover:text-[#0f2342] underline-offset-4 hover:underline cursor-pointer"
            >
              User Guide
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
