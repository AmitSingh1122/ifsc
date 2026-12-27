import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, X, Check } from "lucide-react";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  id: string;
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  emptyMessage?: string;
  maxVisible?: number;
  extraOption?: SearchableOption;
}

export default function SearchableSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Type to search...",
  disabled = false,
  required = false,
  emptyMessage = "No matching results found",
  maxVisible = 100,
  extraOption,
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);

  const selectedOption = useMemo(() => {
    if (!value) return undefined;
    if (extraOption && extraOption.value === value) return extraOption;
    return options.find((opt) => opt.value === value);
  }, [options, value, extraOption]);

  // Keep input text synced when value changes externally (e.g. Reset or parent change)
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
    }
  }, [value, isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredResult = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    let matched: SearchableOption[];

    if (!trimmed) {
      matched = options;
    } else {
      const prefixMatches: SearchableOption[] = [];
      const substringMatches: SearchableOption[] = [];

      for (const opt of options) {
        const labelLower = opt.label.toLowerCase();
        const valueLower = opt.value.toLowerCase();
        const subLower = opt.sublabel ? opt.sublabel.toLowerCase() : "";

        if (labelLower.startsWith(trimmed) || valueLower.startsWith(trimmed) || subLower.startsWith(trimmed)) {
          prefixMatches.push(opt);
        } else if (
          labelLower.includes(trimmed) ||
          valueLower.includes(trimmed) ||
          subLower.includes(trimmed)
        ) {
          substringMatches.push(opt);
        }
      }

      matched = [...prefixMatches, ...substringMatches];
    }

    const total = matched.length;
    const visible = matched.slice(0, maxVisible);
    const hasMore = total > maxVisible;

    const finalItems = extraOption ? [...visible, extraOption] : visible;
    return { items: finalItems, total, hasMore };
  }, [options, query, maxVisible, extraOption]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, isOpen]);

  // Keep keyboard-highlighted item scrolled into view
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLLIElement>(`[data-index="${highlightIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightIndex, isOpen]);

  const handleSelect = (opt: SearchableOption) => {
    onChange(opt.value);
    setQuery("");
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange("");
    setQuery("");
    setIsOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setIsOpen(true);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((prev) =>
        filteredResult.items.length > 0 ? (prev + 1) % filteredResult.items.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((prev) =>
        filteredResult.items.length > 0
          ? (prev - 1 + filteredResult.items.length) % filteredResult.items.length
          : 0
      );
    } else if (e.key === "Enter" && isOpen) {
      e.preventDefault();
      const chosen = filteredResult.items[highlightIndex];
      if (chosen) {
        handleSelect(chosen);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setQuery("");
      inputRef.current?.blur();
    }
  };

  const displayValue = isOpen ? query : selectedOption ? selectedOption.label : "";

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search
          className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
            isOpen ? "text-[#1e4fd6]" : "text-[#5a6475]"
          }`}
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          autoComplete="off"
          disabled={disabled}
          required={required && !disabled}
          value={displayValue}
          placeholder={
            isOpen && selectedOption ? selectedOption.label : placeholder
          }
          onFocus={() => {
            if (!disabled) {
              setIsOpen(true);
              setQuery("");
            }
          }}
          onChange={(e) => {
            if (!isOpen) setIsOpen(true);
            setQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className="w-full pl-9 pr-14 py-2.5 bg-[#f5f7fa] focus:bg-white disabled:opacity-60 border border-[#d8dee8] focus:border-[#1e4fd6] rounded-lg text-[#0b1526] placeholder:text-[#5a6475] outline-none transition-colors font-sans text-sm cursor-text disabled:cursor-not-allowed"
        />

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {!disabled && (value || query) && (
            <button
              type="button"
              onMouseDown={handleClear}
              aria-label="Clear selection"
              className="p-1 rounded hover:bg-[#ebeff5] text-[#5a6475] hover:text-[#0b1526] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Toggle options"
            onMouseDown={(e) => {
              e.preventDefault();
              if (disabled) return;
              if (isOpen) {
                setIsOpen(false);
                setQuery("");
              } else {
                inputRef.current?.focus();
                setIsOpen(true);
              }
            }}
            className="p-1 rounded hover:bg-[#ebeff5] text-[#5a6475] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${isOpen ? "rotate-180 text-[#1e4fd6]" : ""}`}
            />
          </button>
        </div>
      </div>

      {isOpen && !disabled && (
        <ul
          ref={listRef}
          id={`${id}-listbox`}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1.5 bg-white border border-[#d8dee8] rounded-lg shadow-lg max-h-60 overflow-y-auto divide-y divide-[#e6ecf7]/60"
        >
          {filteredResult.items.length === 0 ? (
            <li className="px-3.5 py-3 text-xs text-[#5a6475] text-center font-sans">
              {emptyMessage}
            </li>
          ) : (
            <>
              {filteredResult.items.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightIndex;
                const isExtra = extraOption && opt.value === extraOption.value;

                return (
                  <li
                    key={`${opt.value}-${opt.sublabel || idx}`}
                    data-index={idx}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(opt);
                    }}
                    className={`px-3.5 py-2.5 text-sm cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                      isHighlighted
                        ? "bg-[#ebeff5] text-[#0b1526]"
                        : "bg-white text-[#0b1526] hover:bg-[#f5f7fa]"
                    } ${isExtra ? "border-t border-[#d8dee8] text-[#1e4fd6] font-medium" : ""}`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className={`block truncate ${isSelected ? "font-semibold text-[#1e4fd6]" : ""}`}>
                        {opt.label}
                      </span>
                      {opt.sublabel && (
                        <span className="block font-mono tabular-nums text-[11px] text-[#5a6475]">
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#1e4fd6] shrink-0" />}
                  </li>
                );
              })}

              {filteredResult.hasMore && (
                <li className="px-3.5 py-2 text-[11px] text-[#5a6475] bg-[#f5f7fa] text-center font-sans sticky bottom-0 border-t border-[#e6ecf7]">
                  Showing {maxVisible} of {filteredResult.total.toLocaleString()} matches — type more to filter
                </li>
              )}
            </>
          )}
        </ul>
      )}
    </div>
  );
}
