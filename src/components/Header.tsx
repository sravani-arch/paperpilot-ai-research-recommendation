import { Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { TabId } from "../types/paper";

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onStartNewSearch: () => void;
}

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "search", label: "Search" },
  { id: "results", label: "Results" },
  { id: "compare", label: "Compare" },
  { id: "evaluation", label: "Evaluation" },
  { id: "dataset", label: "Dataset" },
  { id: "about", label: "About" },
  { id: "help", label: "Help" },
];

export function Header({
  activeTab,
  onSelectTab,
  onStartNewSearch,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (tab: TabId) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#faf9f6]/95 backdrop-blur-sm border-b border-[#e2dfd7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick("home")}
          className="font-serif text-xl font-bold tracking-tight text-[#0f2342] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2342] rounded-sm"
        >
          PaperPilot
        </button>

        {/* Zone 2: Desktop Navigation Tabs */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`py-5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2342] ${
                  isActive
                    ? "border-[#0f2342] text-[#0f2342]"
                    : "border-transparent text-[#4b5970] hover:text-[#0f2342] hover:border-[#c9d1de]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartNewSearch();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0f2342] hover:bg-[#193561] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0f2342]"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Search</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#d6d3cb] text-[#0f2342] hover:bg-[#f1efe9] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2342]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#e2dfd7] bg-[#faf9f6] px-4 py-3 grid grid-cols-2 gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`px-3 py-2.5 text-left text-sm font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#0f2342] text-white"
                    : "text-[#35465e] hover:bg-[#efede6]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
