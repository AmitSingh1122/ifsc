import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Info, HelpCircle, CheckCircle2 } from "lucide-react";

interface IFSCDecoderProps {
  ifsc: string;
}

export default function IFSCDecoder({ ifsc }: IFSCDecoderProps) {
  const cleanIfsc = (ifsc || "").trim().toUpperCase();
  const isValidLength = cleanIfsc.length === 11;

  const [activeSegment, setActiveSegment] = useState<"bank" | "control" | "branch" | null>(null);

  useEffect(() => {
    if (isValidLength) {
      setActiveSegment("bank");
    } else {
      setActiveSegment(null);
    }
  }, [cleanIfsc, isValidLength]);

  if (!isValidLength) {
    return (
      <div className="bg-[#f5f7fa] border border-dashed border-[#d8dee8] rounded-xl p-6 text-center">
        <HelpCircle className="w-7 h-7 text-[#5a6475] mx-auto mb-2" />
        <p className="text-sm text-[#0b1526] font-medium font-sans">
          Enter an 11-character IFSC code to see its interactive visual breakdown.
        </p>
        <p className="text-xs text-[#5a6475] font-mono tabular-nums mt-1">
          Example: SBIN0001234, HDFC0000456
        </p>
      </div>
    );
  }

  const bankPart = cleanIfsc.substring(0, 4);
  const controlPart = cleanIfsc.substring(4, 5);
  const branchPart = cleanIfsc.substring(5, 11);

  return (
    <div id="ifsc-decoder-card" className="bg-white border border-[#d8dee8] rounded-xl p-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h3 className="text-sm font-semibold text-[#0b1526] font-display tracking-tight">
          IFSC Code Structure Decoder
        </h3>
        <span className="text-xs text-[#157a55] font-mono uppercase tracking-[0.06em] flex items-center gap-1.5 font-medium whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Valid 11-Char Format
        </span>
      </div>

      {/* Visual Alphanumeric Blocks */}
      <div className="grid grid-cols-11 gap-1 sm:gap-1.5 mb-5">
        {cleanIfsc.split("").map((char, index) => {
          let segment: "bank" | "control" | "branch" = "bank";
          if (index === 4) segment = "control";
          else if (index > 4) segment = "branch";

          const isActive = activeSegment === segment;

          let bgClass = "";
          let textClass = "";
          let borderClass = "";

          if (segment === "bank") {
            bgClass = isActive ? "bg-[#1e4fd6]" : "bg-[#f5f7fa] hover:bg-[#ebeff5]";
            textClass = isActive ? "text-white" : "text-[#1e4fd6]";
            borderClass = isActive ? "border-[#163ba3]" : "border-[#d8dee8]";
          } else if (segment === "control") {
            bgClass = isActive ? "bg-[#0b1526]" : "bg-[#f5f7fa] hover:bg-[#ebeff5]";
            textClass = isActive ? "text-white" : "text-[#0b1526]";
            borderClass = isActive ? "border-[#060d19]" : "border-[#d8dee8]";
          } else {
            bgClass = isActive ? "bg-[#157a55]" : "bg-[#f5f7fa] hover:bg-[#ebeff5]";
            textClass = isActive ? "text-white" : "text-[#157a55]";
            borderClass = isActive ? "border-[#157a55]" : "border-[#d8dee8]";
          }

          return (
            <motion.button
              key={index}
              id={`ifsc-char-box-${index}`}
              type="button"
              onClick={() => setActiveSegment(segment)}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              className={`aspect-square flex items-center justify-center font-mono tabular-nums text-sm md:text-base font-semibold rounded-lg border ${bgClass} ${textClass} ${borderClass} transition-colors cursor-pointer`}
              title={`Character ${index + 1}: Click to decode`}
            >
              {char}
            </motion.button>
          );
        })}
      </div>

      {/* Selector Tabs */}
      <div className="grid grid-cols-3 bg-[#ebeff5] p-1 rounded-lg gap-1 mb-4 border border-[#d8dee8]">
        <button
          id="btn-decode-bank"
          type="button"
          onClick={() => setActiveSegment("bank")}
          className={`py-2 px-2 text-xs font-medium rounded-md font-sans transition-colors cursor-pointer whitespace-nowrap truncate ${
            activeSegment === "bank"
              ? "bg-[#1e4fd6] text-white"
              : "text-[#5a6475] hover:text-[#0b1526]"
          }`}
        >
          Bank ({bankPart})
        </button>
        <button
          id="btn-decode-control"
          type="button"
          onClick={() => setActiveSegment("control")}
          className={`py-2 px-2 text-xs font-medium rounded-md font-sans transition-colors cursor-pointer whitespace-nowrap truncate ${
            activeSegment === "control"
              ? "bg-[#0b1526] text-white"
              : "text-[#5a6475] hover:text-[#0b1526]"
          }`}
        >
          Control ({controlPart})
        </button>
        <button
          id="btn-decode-branch"
          type="button"
          onClick={() => setActiveSegment("branch")}
          className={`py-2 px-2 text-xs font-medium rounded-md font-sans transition-colors cursor-pointer whitespace-nowrap truncate ${
            activeSegment === "branch"
              ? "bg-[#157a55] text-white"
              : "text-[#5a6475] hover:text-[#0b1526]"
          }`}
        >
          Branch ({branchPart})
        </button>
      </div>

      {/* Explanatory Details Box */}
      <div className="relative min-h-[88px] bg-[#f5f7fa] border border-[#d8dee8] rounded-lg p-4">
        <AnimatePresence mode="wait">
          {activeSegment === "bank" && (
            <motion.div
              key="bank-info"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="space-y-1"
            >
              <div className="flex items-center gap-1.5 text-[#1e4fd6] font-semibold text-xs md:text-sm font-sans">
                <Info className="w-4 h-4 shrink-0" />
                Bank Code (पहले 4 अक्षर)
              </div>
              <p className="text-xs md:text-sm text-[#5a6475] font-sans leading-relaxed">
                The first four alphabetic characters represent the bank.{" "}
                <span className="font-mono font-semibold text-[#0b1526]">
                  {bankPart}
                </span>{" "}
                identifies the registered institution (e.g., SBIN for SBI, HDFC for HDFC Bank).
              </p>
            </motion.div>
          )}

          {activeSegment === "control" && (
            <motion.div
              key="control-info"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="space-y-1"
            >
              <div className="flex items-center gap-1.5 text-[#0b1526] font-semibold text-xs md:text-sm font-sans">
                <Info className="w-4 h-4 shrink-0" />
                Control Character (5वां अक्षर)
              </div>
              <p className="text-xs md:text-sm text-[#5a6475] font-sans leading-relaxed">
                The fifth character is always{" "}
                <span className="font-mono font-semibold text-[#0b1526]">
                  0
                </span>{" "}
                (Zero), reserved by the RBI as a control digit for future routing updates.
              </p>
            </motion.div>
          )}

          {activeSegment === "branch" && (
            <motion.div
              key="branch-info"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="space-y-1"
            >
              <div className="flex items-center gap-1.5 text-[#157a55] font-semibold text-xs md:text-sm font-sans">
                <Info className="w-4 h-4 shrink-0" />
                Branch Code (अंतिम 6 अक्षर)
              </div>
              <p className="text-xs md:text-sm text-[#5a6475] font-sans leading-relaxed">
                The final six alphanumeric characters{" "}
                <span className="font-mono font-semibold text-[#0b1526]">
                  {branchPart}
                </span>{" "}
                uniquely identify the exact bank branch for electronic settlement.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
