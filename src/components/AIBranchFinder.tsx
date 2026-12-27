import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Sparkles,
  Copy,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { EXAMPLE_QUERIES } from "../data";
import { AISearchResult } from "../types";

interface AIBranchFinderProps {
  onSaveFavorite: (ifsc: string, bank: string, branch: string) => void;
  isFavorite: (ifsc: string) => boolean;
  onCopy: (text: string, label: string) => void;
  onSelectIfscForDecoder: (ifsc: string) => void;
}

export default function AIBranchFinder({
  onSaveFavorite,
  isFavorite,
  onCopy,
  onSelectIfscForDecoder,
}: AIBranchFinderProps) {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AISearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      setLoadingStep(0);
      const steps = [
        "Connecting with Gemini AI...",
        "Searching bank branch coordinates...",
        "Reconstructing the 11-digit IFSC code...",
        "Verifying branch connectivity details...",
      ];
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % steps.length);
      }, 2500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoading]);

  const handleSearch = async (searchQuery: string) => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/ifsc/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!response.ok) {
        throw new Error("Failed to find details from AI. Please try a different query.");
      }

      const data: AISearchResult = await response.json();
      if (data && data.success) {
        setResult(data);
      } else {
        setError(
          data.explanation ||
            "Could not find a matching bank branch. Please check the spelling or enter state/city details."
        );
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during search.");
    } finally {
      setIsLoading(false);
    }
  };

  const currentLoadingMessage = [
    "Connecting with Gemini AI...",
    "Searching bank branch coordinates...",
    "Reconstructing the 11-digit IFSC code...",
    "Verifying branch connectivity details...",
  ][loadingStep];

  return (
    <div className="space-y-5">
      {/* Search Input Block */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-[#0b1526] font-display tracking-tight flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1e4fd6] shrink-0" />
            AI Smart Search
          </h3>
          <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
            Type your bank branch location in natural language (English, Hindi, or Hinglish).
          </p>
        </div>

        <hr className="border-[#e6ecf7]" />

        <form
          id="ai-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch(query);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6475] w-4 h-4" />
            <input
              id="ai-query-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. SBI branch near Hazratganj, Lucknow..."
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#f5f7fa] focus:bg-white text-[#0b1526] text-sm border border-[#d8dee8] focus:border-[#1e4fd6] rounded-lg outline-none transition-colors font-sans"
              disabled={isLoading}
            />
          </div>
          <button
            id="btn-ai-search"
            type="submit"
            disabled={isLoading || !query.trim()}
            className="bg-[#0b1526] hover:bg-[#060d19] disabled:bg-[#5a6475]/50 text-[#f5f7fa] font-medium px-4 py-2.5 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer text-sm transition-colors whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Search <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Query Suggestions */}
        <div>
          <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em] mb-2">
            Example Queries
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_QUERIES.map((item, idx) => (
              <button
                key={idx}
                id={`ai-suggest-pill-${idx}`}
                type="button"
                onClick={() => {
                  setQuery(item.text);
                  handleSearch(item.text);
                }}
                disabled={isLoading}
                className="text-xs bg-[#f5f7fa] hover:bg-[#ebeff5] text-[#26334a] hover:text-[#1e4fd6] border border-[#d8dee8] rounded-lg px-3 py-1.5 transition-colors font-sans font-medium cursor-pointer text-left"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading Block */}
      <AnimatePresence mode="wait">
        {isLoading && (
          <motion.div
            key="ai-loading"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-[#f5f7fa] border border-[#d8dee8] rounded-xl p-6 flex flex-col items-center text-center space-y-3"
          >
            <div className="w-9 h-9 rounded-full border-2 border-[#d8dee8] border-t-[#1e4fd6] animate-spin" />
            <div className="space-y-1">
              <p className="font-semibold text-[#0b1526] font-sans text-sm">
                Searching Official Index
              </p>
              <p className="text-xs text-[#5a6475] font-mono">
                {currentLoadingMessage}
              </p>
            </div>
          </motion.div>
        )}

        {/* Error Block */}
        {error && !isLoading && (
          <motion.div
            key="ai-error"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-[#c2271f]/5 border border-[#c2271f]/25 rounded-xl p-4 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-[#c2271f] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-[#0b1526] font-sans">
                No branch match found
              </h4>
              <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                {error}
              </p>
              <p className="text-xs text-[#5a6475] font-sans pt-1">
                Tip: Include the State or City name (e.g. &quot;SBI branch in Sector 15 Noida&quot;).
              </p>
            </div>
          </motion.div>
        )}

        {/* Result Card */}
        {result && !isLoading && (
          <motion.div
            key="ai-result"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#d8dee8] rounded-xl overflow-hidden"
          >
            <div className="bg-[#0b1526] p-5 text-[#f5f7fa]">
              <div className="flex flex-col gap-3">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#ebeff5]/70">
                    AI Branch Match
                  </span>
                  <h2 className="text-lg font-semibold font-display mt-1 text-white">
                    {result.bank}
                  </h2>
                  <p className="text-xs text-[#ebeff5]/80 font-sans mt-0.5">
                    {result.branch}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    id="btn-copy-ai-ifsc"
                    type="button"
                    onClick={() => onCopy(result.ifsc, "IFSC Code")}
                    className="bg-[#1e4fd6] hover:bg-[#163ba3] text-white px-3.5 py-2 rounded-lg font-mono tabular-nums font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {result.ifsc} <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    id="btn-save-ai-favorite"
                    type="button"
                    onClick={() => onSaveFavorite(result.ifsc, result.bank, result.branch)}
                    className="bg-[#26334a] hover:bg-[#1e4fd6] text-white p-2 rounded-lg transition-colors cursor-pointer shrink-0"
                    title={isFavorite(result.ifsc) ? "Remove from Favorites" : "Save to Favorites"}
                  >
                    {isFavorite(result.ifsc) ? (
                      <BookmarkCheck className="w-4 h-4 text-[#f5f7fa]" />
                    ) : (
                      <Bookmark className="w-4 h-4 text-[#f5f7fa]" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Branch Information */}
            <div className="p-5 space-y-4 bg-white">
              <div className="flex gap-2.5">
                <MapPin className="w-4 h-4 text-[#1e4fd6] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                    Address
                  </h4>
                  <p className="text-xs text-[#0b1526] font-sans mt-0.5 leading-relaxed">
                    {result.address}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <h4 className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                    City
                  </h4>
                  <p className="text-xs font-medium text-[#0b1526] font-sans mt-0.5">
                    {result.city || "N/A"}
                  </p>
                </div>
                <div>
                  <h4 className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                    State
                  </h4>
                  <p className="text-xs font-medium text-[#0b1526] font-sans mt-0.5">
                    {result.state || "N/A"}
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <Phone className="w-4 h-4 text-[#1e4fd6] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                    Contact
                  </h4>
                  <p className="text-xs font-mono tabular-nums text-[#0b1526] mt-0.5">
                    {result.contact || "Not Available"}
                  </p>
                </div>
              </div>

              {/* Payment Rails */}
              <div className="pt-2 border-t border-[#e6ecf7]">
                <h4 className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em] mb-2">
                  Payment Rails
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#0b1526]">
                    <CheckCircle2 className={`w-3.5 h-3.5 ${result.upi ? "text-[#157a55]" : "text-[#d8dee8]"}`} />
                    <span>UPI</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#0b1526]">
                    <CheckCircle2 className={`w-3.5 h-3.5 ${result.neft ? "text-[#157a55]" : "text-[#d8dee8]"}`} />
                    <span>NEFT</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#0b1526]">
                    <CheckCircle2 className={`w-3.5 h-3.5 ${result.rtgs ? "text-[#157a55]" : "text-[#d8dee8]"}`} />
                    <span>RTGS</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#0b1526]">
                    <CheckCircle2 className={`w-3.5 h-3.5 ${result.imps ? "text-[#157a55]" : "text-[#d8dee8]"}`} />
                    <span>IMPS</span>
                  </div>
                </div>
              </div>

              <button
                id="btn-visualize-ai-ifsc"
                type="button"
                onClick={() => onSelectIfscForDecoder(result.ifsc)}
                className="w-full text-center bg-[#f5f7fa] hover:bg-[#ebeff5] text-[#0b1526] border border-[#d8dee8] py-2 rounded-lg font-sans text-xs font-medium transition-colors cursor-pointer"
              >
                Inspect in Structure Decoder
              </button>
            </div>

            {result.explanation && (
              <div className="border-t border-[#d8dee8] bg-[#f5f7fa] p-4">
                <h5 className="text-[11px] font-mono font-semibold text-[#0b1526] uppercase tracking-[0.06em] mb-1">
                  Verification Note
                </h5>
                <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                  {result.explanation}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
