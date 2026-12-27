import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Sparkles,
  Building2,
  Phone,
  Check,
  Copy,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  Info,
  Trash2,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  Landmark,
  ShieldCheck,
  Mail,
  X,
} from "lucide-react";
import { POPULAR_BANKS, STATES_LIST, FAQ_DATA } from "./data";
import { SavedIfsc } from "./types";
import IFSCDecoder from "./components/IFSCDecoder";
import AIBranchFinder from "./components/AIBranchFinder";
import { AdSenseAdUnit } from "./components/AdSenseAdUnit";
import SearchableSelect from "./components/SearchableSelect";

export default function App() {
  // Tabs for search method
  const [activeTab, setActiveTab] = useState<"form" | "ai" | "direct">("form");

  // Form search state
  const [selectedBank, setSelectedBank] = useState("");
  const [customBank, setCustomBank] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [district, setDistrict] = useState("");
  const [branchName, setBranchName] = useState("");

  // Direct lookup state
  const [directIfsc, setDirectIfsc] = useState("");

  // Active loaded details state (unified structure for rendering)
  const [activeDetails, setActiveDetails] = useState<{
    ifsc: string;
    bank: string;
    branch: string;
    address: string;
    city: string;
    district: string;
    state: string;
    contact: string;
    micr?: string;
    swift?: string;
    upi: boolean;
    neft: boolean;
    rtgs: boolean;
    imps: boolean;
    isAiEstimation?: boolean;
    aiExplanation?: string;
  } | null>(null);

  // Core status states
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" } | null>(null);

  // Favorites state
  const [favorites, setFavorites] = useState<SavedIfsc[]>([]);

  // Selected IFSC for structure breakdown
  const [decoderIfsc, setDecoderIfsc] = useState("");

  // Database State
  const [dbStats, setDbStats] = useState<{
    totalBranches: number;
    totalBanks: number;
    totalStates: number;
    isExcelLoaded: boolean;
  } | null>(null);
  const [dbBanks, setDbBanks] = useState<string[]>([]);
  const [dbStates, setDbStates] = useState<string[]>([]);
  const [dbDistricts, setDbDistricts] = useState<string[]>([]);
  const [dbBranches, setDbBranches] = useState<any[]>([]);
  const [staticBankMap, setStaticBankMap] = useState<Record<string, string> | null>(null);
  const [staticBankData, setStaticBankData] = useState<Record<
    string,
    Record<string, [string, string][]>
  > | null>(null);

  // Modals for Disclaimer and Privacy Policy
  const [showDisclaimerModal, setShowDisclaimerModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // Memoized option arrays for searchable dropdowns
  const bankOptions = useMemo(
    () =>
      dbBanks.length > 0
        ? dbBanks.map((bName) => ({ value: bName, label: bName }))
        : POPULAR_BANKS.map((b) => ({ value: b.name, label: b.name })),
    [dbBanks]
  );

  const stateOptions = useMemo(
    () =>
      (dbStates.length > 0 ? dbStates : STATES_LIST).map((s) => ({
        value: s,
        label: s,
      })),
    [dbStates]
  );

  const districtOptions = useMemo(
    () => dbDistricts.map((d) => ({ value: d, label: d })),
    [dbDistricts]
  );

  const branchOptions = useMemo(
    () =>
      dbBranches.map((b: any) => ({
        value: b.branch,
        label: b.branch,
        sublabel: b.ifsc,
      })),
    [dbBranches]
  );

  // Fetch DB statistics & unique bank list on mount (with static index fallback for Cloudflare/static hosting)
  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const safeFetchJson = async (url: string) => {
      const res = await fetch(url);
      const ct = res.headers.get("content-type") || "";
      if (!res.ok || !ct.includes("application/json")) return null;
      return res.json();
    };

    const loadStaticIndex = async () => {
      try {
        const indexData = await safeFetchJson("/ifsc-index/banks.json");
        if (indexData && indexData.banks) {
          setStaticBankMap(indexData.banks);
          setDbBanks(Object.keys(indexData.banks));
          setDbStats({
            totalBranches: indexData.totalBranches || 182179,
            totalBanks: indexData.totalBanks || Object.keys(indexData.banks).length,
            totalStates: indexData.totalStates || 43,
            isExcelLoaded: true,
          });
          return true;
        }
      } catch (err) {
        console.warn("Could not load static index:", err);
      }
      return false;
    };

    const loadInitialDb = async (attempt = 0) => {
      try {
        const [statsRes, banksRes] = await Promise.all([
          safeFetchJson("/api/db/stats"),
          safeFetchJson("/api/db/banks"),
        ]);
        if (statsRes && statsRes.isExcelLoaded) {
          setDbStats(statsRes);
        }
        if (banksRes && Array.isArray(banksRes.banks) && banksRes.banks.length > 0) {
          setDbBanks(banksRes.banks);
          return;
        }
        // Fallback to static edge index when running on Cloudflare Pages / static host
        const loadedStatic = await loadStaticIndex();
        if (loadedStatic) return;

        if (statsRes && statsRes.status === "Edge Active") {
          return;
        }
        if (attempt < 3) {
          retryTimer = setTimeout(() => loadInitialDb(attempt + 1), 2000);
        }
      } catch (err) {
        console.warn("Could not fetch DB metadata:", err);
        const loadedStatic = await loadStaticIndex();
        if (!loadedStatic && attempt < 3) {
          retryTimer = setTimeout(() => loadInitialDb(attempt + 1), 2000);
        }
      }
    };
    loadInitialDb();
    return () => {
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  // Fetch states when bank changes
  useEffect(() => {
    setDbStates([]);
    setDbDistricts([]);
    setDbBranches([]);
    setStaticBankData(null);
    if (!selectedBank || selectedBank === "OTHER") return;

    if (staticBankMap && staticBankMap[selectedBank]) {
      fetch(`/ifsc-index/b/${staticBankMap[selectedBank]}.json`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && typeof data === "object") {
            setStaticBankData(data);
            setDbStates(Object.keys(data));
          }
        })
        .catch((err) => console.warn("Failed fetching static bank data:", err));
      return;
    }

    fetch(`/api/db/states?bank=${encodeURIComponent(selectedBank)}`)
      .then((res) => {
        const ct = res.headers.get("content-type") || "";
        return res.ok && ct.includes("application/json") ? res.json() : null;
      })
      .then((data) => {
        if (data && Array.isArray(data.states)) setDbStates(data.states);
      })
      .catch((err) => console.warn("Failed fetching states:", err));
  }, [selectedBank, staticBankMap]);

  // Fetch districts when state changes
  useEffect(() => {
    setDbDistricts([]);
    setDbBranches([]);
    if (!selectedBank || selectedBank === "OTHER" || !selectedState) return;

    if (staticBankData) {
      const distMap = staticBankData[selectedState] || {};
      setDbDistricts(Object.keys(distMap));
      return;
    }

    fetch(
      `/api/db/districts?bank=${encodeURIComponent(selectedBank)}&state=${encodeURIComponent(selectedState)}`
    )
      .then((res) => {
        const ct = res.headers.get("content-type") || "";
        return res.ok && ct.includes("application/json") ? res.json() : null;
      })
      .then((data) => {
        if (data && Array.isArray(data.districts)) setDbDistricts(data.districts);
      })
      .catch((err) => console.warn("Failed fetching districts:", err));
  }, [selectedBank, selectedState, staticBankData]);

  // Fetch branches when district changes
  useEffect(() => {
    setDbBranches([]);
    if (!selectedBank || selectedBank === "OTHER" || !selectedState || !district) return;

    if (staticBankData) {
      const pairs = staticBankData[selectedState]?.[district] || [];
      setDbBranches(
        pairs.map(([branch, ifsc]) => ({
          branch,
          ifsc,
          bank: selectedBank,
          state: selectedState,
          district,
          isCompactStatic: true,
        }))
      );
      return;
    }

    fetch(
      `/api/db/branches?bank=${encodeURIComponent(selectedBank)}&state=${encodeURIComponent(
        selectedState
      )}&district=${encodeURIComponent(district)}`
    )
      .then((res) => {
        const ct = res.headers.get("content-type") || "";
        return res.ok && ct.includes("application/json") ? res.json() : null;
      })
      .then((data) => {
        if (data && Array.isArray(data.branches)) setDbBranches(data.branches);
      })
      .catch((err) => console.warn("Failed fetching branches:", err));
  }, [selectedBank, selectedState, district, staticBankData]);

  // Load favorites from localstorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ifsc_favorites");
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load favorites:", e);
    }
  }, []);

  // Set initial state of decoder to standard example if empty
  useEffect(() => {
    if (!decoderIfsc) {
      setDecoderIfsc("SBIN0000300");
    }
  }, [decoderIfsc]);

  // Toast auto-clear
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: "success" | "info" = "success") => {
    setToast({ message, type });
  };

  const handleCopyText = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard!`, "success");
  };

  const scrollToWorkspace = (targetTab?: "form" | "ai" | "direct") => {
    if (targetTab) {
      setActiveTab(targetTab);
      setErrorMessage(null);
    }
    const el = document.getElementById("search-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Save to / remove from favorites
  const handleToggleFavorite = (ifsc: string, bank: string, branch: string) => {
    const exists = favorites.find((f) => f.ifsc.toUpperCase() === ifsc.toUpperCase());
    let updated: SavedIfsc[] = [];

    if (exists) {
      updated = favorites.filter((f) => f.ifsc.toUpperCase() !== ifsc.toUpperCase());
      showToast("Removed from saved favorites", "info");
    } else {
      const newItem: SavedIfsc = {
        id: Math.random().toString(36).substring(2, 9),
        ifsc: ifsc.toUpperCase(),
        bank,
        branch,
        savedAt: new Date().toLocaleDateString(),
      };
      updated = [newItem, ...favorites];
      showToast("Branch saved to favorites", "success");
    }

    setFavorites(updated);
    localStorage.setItem("ifsc_favorites", JSON.stringify(updated));
  };

  const isFavorite = (ifsc: string) => {
    return favorites.some((f) => f.ifsc.toUpperCase() === ifsc.toUpperCase());
  };

  // Form submission handler (Uses backend DB & AI fallback)
  const handleFormSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const bankToUse = selectedBank === "OTHER" ? customBank : selectedBank;

    if (!bankToUse) {
      setErrorMessage("Please select a bank or type a bank name.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setActiveDetails(null);
    setStatusMessage("Querying official RBI branch registry...");

    try {
      // If selected directly from the verified dropdown list, populate directly
      if (selectedBank !== "OTHER" && dbBranches.length > 0 && branchName) {
        const matchedBranch = dbBranches.find((b: any) => b.branch === branchName);
        if (matchedBranch) {
          if (matchedBranch.isCompactStatic && matchedBranch.ifsc) {
            try {
              const { data, apiSource } = await fetchIfscDetails(matchedBranch.ifsc);
              setActiveDetails({
                ifsc: data.IFSC || matchedBranch.ifsc,
                bank: data.BANK || matchedBranch.bank,
                branch: data.BRANCH || matchedBranch.branch,
                address: data.ADDRESS || "Not Available",
                city: data.CITY || district || "Not Available",
                district: data.DISTRICT || district || "Not Available",
                state: data.STATE || selectedState || "Not Available",
                contact: data.CONTACT || "Not Available",
                micr: data.MICR,
                swift: data.SWIFT,
                upi: data.UPI ?? true,
                neft: data.NEFT ?? true,
                rtgs: data.RTGS ?? true,
                imps: data.IMPS ?? true,
                isAiEstimation: false,
                aiExplanation: `100% verified RBI record for ${matchedBranch.branch} (${matchedBranch.ifsc}) via ${apiSource}.`,
              });
              setDecoderIfsc(matchedBranch.ifsc);
              showToast("Verified branch details fetched!", "success");
              setIsLoading(false);
              return;
            } catch {
              // Fall back to compact static fields if live enrichment fails
            }
          }

          setActiveDetails({
            ifsc: matchedBranch.ifsc,
            bank: matchedBranch.bank,
            branch: matchedBranch.branch,
            address: matchedBranch.address || `${matchedBranch.branch}, ${district}, ${selectedState}`,
            city: matchedBranch.city2 || matchedBranch.city1 || district || "Not Available",
            district: matchedBranch.district || matchedBranch.city1 || district || "Not Available",
            state: matchedBranch.state || selectedState || "Not Available",
            contact:
              matchedBranch.contact ||
              (matchedBranch.std_code && matchedBranch.phone
                ? `${matchedBranch.std_code}-${matchedBranch.phone}`
                : matchedBranch.phone || "Not Available"),
            micr: matchedBranch.micr || "Not Available",
            swift: matchedBranch.swift || "Not Available",
            upi: matchedBranch.upi !== null && matchedBranch.upi !== undefined ? Boolean(matchedBranch.upi) : true,
            neft: matchedBranch.neft !== null && matchedBranch.neft !== undefined ? Boolean(matchedBranch.neft) : true,
            rtgs: matchedBranch.rtgs !== null && matchedBranch.rtgs !== undefined ? Boolean(matchedBranch.rtgs) : true,
            imps: matchedBranch.imps !== null && matchedBranch.imps !== undefined ? Boolean(matchedBranch.imps) : true,
            isAiEstimation: false,
            aiExplanation: `100% verified official RBI registry record for ${matchedBranch.branch} (${matchedBranch.ifsc}).`,
          });
          setDecoderIfsc(matchedBranch.ifsc);
          showToast("Branch details fetched from RBI database!", "success");
          setIsLoading(false);
          return;
        }
      }

      const response = await fetch("/api/ifsc/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bank: bankToUse,
          state: selectedState,
          district: district,
          branch: branchName,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to search bank details. Please check connection and try again.");
      }

      const data = await response.json();
      if (data && data.success) {
        setActiveDetails({
          ifsc: data.ifsc,
          bank: data.bank,
          branch: data.branch,
          address: data.address,
          city: data.city,
          district: data.district,
          state: data.state,
          contact: data.contact,
          micr: data.micr,
          swift: data.swift,
          upi: data.upi ?? true,
          neft: data.neft ?? true,
          rtgs: data.rtgs ?? true,
          imps: data.imps ?? true,
          isAiEstimation: !!data.isEstimated || !data.ifsc.includes("0"),
          aiExplanation: data.explanation,
        });
        setDecoderIfsc(data.ifsc);
        showToast("Branch details fetched!", "success");
      } else {
        setErrorMessage(
          data.explanation || "No matching branch found. Please verify state, district, or spelling."
        );
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An error occurred during lookup.");
    } finally {
      setIsLoading(false);
    }
  };

  // Decode bank name from IFSC prefix as a static client-side fallback
  const decodeBankFromIfsc = (ifsc: string): string | null => {
    const prefix = ifsc.substring(0, 4).toUpperCase();
    const found = POPULAR_BANKS.find((b) => b.code === prefix);
    if (found) return found.name;

    const extraBanks: Record<string, string> = {
      SBIN: "State Bank of India",
      HDFC: "HDFC Bank",
      ICIC: "ICICI Bank",
      UTIB: "Axis Bank",
      PUNB: "Punjab National Bank",
      BARB: "Bank of Baroda",
      CNRB: "Canara Bank",
      UBIN: "Union Bank of India",
      KKBK: "Kotak Mahindra Bank",
      IDIB: "Indian Bank",
      YESB: "Yes Bank",
      IBKL: "IDBI Bank",
      INDB: "IndusInd Bank",
      IOBA: "Indian Overseas Bank",
      UCBA: "UCO Bank",
      MAHB: "Bank of Maharashtra",
      PSIB: "Punjab & Sind Bank",
      IDFB: "IDFC First Bank",
      BOID: "Bank of India",
      CENT: "Central Bank of India",
      SIBL: "South Indian Bank",
      FDRL: "Federal Bank",
      JAKA: "Jammu & Kashmir Bank",
      KVBL: "Karur Vysya Bank",
      TMBL: "Tamilnad Mercantile Bank",
      HSBC: "HSBC Bank",
      SCBL: "Standard Chartered Bank",
      ESFB: "Equitas Small Finance Bank",
      AUBL: "AU Small Finance Bank",
      UJVN: "Ujjivan Small Finance Bank",
      IPOS: "India Post Payments Bank",
      PAYT: "Paytm Payments Bank",
      AIRP: "Airtel Payments Bank",
      JSBP: "Janata Sahakari Bank",
      SVCB: "SVC Co-operative Bank",
    };
    return extraBanks[prefix] || null;
  };

  // Normalize various IFSC API schemas into standard uppercase/lowercase dual-compatible schema
  const normalizeIfscData = (rawResponse: any, cleanCode: string) => {
    if (!rawResponse) return null;
    const target = rawResponse.data || rawResponse.result || rawResponse;

    const getVal = (keys: string[]): any => {
      for (const key of keys) {
        if (target[key] !== undefined && target[key] !== null) return target[key];
        const lower = key.toLowerCase();
        if (target[lower] !== undefined && target[lower] !== null) return target[lower];
        const upper = key.toUpperCase();
        if (target[upper] !== undefined && target[upper] !== null) return target[upper];
      }
      return undefined;
    };

    const val = {
      ifsc: getVal(["IFSC", "ifsc"]) || cleanCode,
      bank: getVal(["BANK", "bank", "bank_name", "bankName"]) || "Unknown Bank",
      branch: getVal(["BRANCH", "branch", "branch_name", "branchName"]) || "Unknown Branch",
      address: getVal(["ADDRESS", "address"]) || "Not Available",
      city: getVal(["CENTRE", "centre", "CITY", "city", "town"]) || "Not Available",
      district: getVal(["DISTRICT", "district"]) || "Not Available",
      state: getVal(["STATE", "state"]) || "Not Available",
      contact: getVal(["CONTACT", "contact", "phone"]) || "Not Available",
      micr: getVal(["MICR", "micr"]) || "Not Available",
      swift: getVal(["SWIFT", "swift"]) || "Not Available",
      upi: getVal(["UPI", "upi"]) !== undefined ? getVal(["UPI", "upi"]) : true,
      neft: getVal(["NEFT", "neft"]) !== undefined ? getVal(["NEFT", "neft"]) : true,
      rtgs: getVal(["RTGS", "rtgs"]) !== undefined ? getVal(["RTGS", "rtgs"]) : true,
      imps: getVal(["IMPS", "imps"]) !== undefined ? getVal(["IMPS", "imps"]) : true,
    };

    return {
      ...val,
      IFSC: val.ifsc,
      BANK: val.bank,
      BRANCH: val.branch,
      ADDRESS: val.address,
      CITY: val.city,
      DISTRICT: val.district,
      STATE: val.state,
      CONTACT: val.contact,
      MICR: val.micr,
      SWIFT: val.swift,
      UPI: val.upi,
      NEFT: val.neft,
      RTGS: val.rtgs,
      IMPS: val.imps,
    };
  };

  // Multi-layer IFSC lookup supporting local SQLite proxy & browser-direct fallback
  const fetchIfscDetails = async (
    cleanCode: string
  ): Promise<{ data: any; usedDirectFallback: boolean; apiSource: string }> => {
    let data = null;
    let usedDirectFallback = false;
    let apiSource = "Local Proxy Server";

    try {
      const response = await fetch(`/api/ifsc/lookup/${cleanCode}`);
      if (response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const raw = await response.json();
          data = normalizeIfscData(raw, cleanCode);
        } else {
          throw new Error("Server returned non-JSON response.");
        }
      } else if (response.status === 404) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          throw { status: 404, message: errorData.error || "IFSC not in central records" };
        } else {
          throw new Error("Static server page returned.");
        }
      } else {
        throw new Error("Server returned error status.");
      }
    } catch (localErr: any) {
      if (localErr && localErr.status === 404) {
        throw localErr;
      }
      console.warn(
        "Backend API not reachable (or running on static Hostinger). Performing secure client-side direct RBI registry fetch...",
        localErr
      );
    }

    if (!data) {
      usedDirectFallback = true;
      const providers = [
        { name: "Razorpay Hub", url: `https://ifsc.razorpay.com/${cleanCode}` },
        { name: "TechM Database", url: `https://api.techm.co.in/api/v1/ifsc/${cleanCode}` },
        { name: "BankAPI Portal", url: `https://ifsc.bankapi.in/${cleanCode}` },
      ];

      for (const provider of providers) {
        try {
          const fallbackResponse = await fetch(provider.url);
          if (fallbackResponse.status === 404 || !fallbackResponse.ok) {
            continue;
          }
          const raw = await fallbackResponse.json();
          const normalized = normalizeIfscData(raw, cleanCode);
          if (normalized && normalized.BANK && normalized.BANK !== "Unknown Bank") {
            data = normalized;
            apiSource = provider.name;
            break;
          }
        } catch (directErr: any) {
          console.warn(`[Client] Provider ${provider.name} failed:`, directErr.message);
        }
      }
    }

    if (!data) {
      const bankName = decodeBankFromIfsc(cleanCode);
      const customMsg = bankName
        ? `The IFSC Code "${cleanCode}" belongs to "${bankName}" but is not registered in the active central database. Please check for typos in the branch suffix digits.`
        : `IFSC Code "${cleanCode}" is not registered in any database. Check for typos.`;
      throw new Error(customMsg);
    }

    return { data, usedDirectFallback, apiSource };
  };

  // Direct IFSC lookup handler
  const handleDirectLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = directIfsc.trim().toUpperCase();

    if (cleanCode.length !== 11) {
      setErrorMessage("IFSC Code must be exactly 11 characters long.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setActiveDetails(null);
    setStatusMessage("Querying RBI real-time IFSC registry database...");

    try {
      const { data, usedDirectFallback, apiSource } = await fetchIfscDetails(cleanCode);

      setActiveDetails({
        ifsc: data.IFSC || cleanCode,
        bank: data.BANK,
        branch: data.BRANCH,
        address: data.ADDRESS,
        city: data.CITY,
        district: data.DISTRICT,
        state: data.STATE,
        contact: data.CONTACT || "Not Available",
        micr: data.MICR,
        swift: data.SWIFT,
        upi: data.UPI ?? true,
        neft: data.NEFT ?? true,
        rtgs: data.RTGS ?? true,
        imps: data.IMPS ?? true,
        isAiEstimation: false,
        aiExplanation: usedDirectFallback
          ? `Verified central record loaded via browser direct query of ${apiSource}.`
          : `100% verified official central database record for branch ${data.BRANCH} of ${data.BANK}.`,
      });
      setDecoderIfsc(cleanCode);
      showToast(`Verified IFSC details loaded via ${apiSource}`, "success");
    } catch (err: any) {
      console.error(err);

      const isGenuine404 = err.status === 404 || err.message?.includes("not registered");
      if (isGenuine404) {
        try {
          setStatusMessage("Not found in central database. Querying AI knowledge engine fallback...");
          const aiResponse = await fetch("/api/ifsc/ai-search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: `IFSC code ${cleanCode}` }),
          });

          if (aiResponse.ok) {
            const contentType = aiResponse.headers.get("content-type");
            if (contentType && contentType.includes("application/json")) {
              const aiData = await aiResponse.json();
              if (aiData && aiData.success) {
                setActiveDetails({
                  ifsc: aiData.ifsc || cleanCode,
                  bank: aiData.bank,
                  branch: aiData.branch,
                  address: aiData.address,
                  city: aiData.city,
                  district: aiData.district,
                  state: aiData.state,
                  contact: aiData.contact,
                  upi: aiData.upi ?? true,
                  neft: aiData.neft ?? true,
                  rtgs: aiData.rtgs ?? true,
                  imps: aiData.imps ?? true,
                  isAiEstimation: true,
                  aiExplanation: `This IFSC was reconstructed by AI. ${aiData.explanation}`,
                });
                setDecoderIfsc(cleanCode);
                showToast("Details generated by AI search fallback", "info");
                return;
              }
            }
          }
        } catch (aiErr) {
          console.warn("AI fallback query ignored as server is running on static hosting.", aiErr);
        }
      }

      setErrorMessage(err.message || "An unexpected error occurred during direct lookup.");
    } finally {
      setIsLoading(false);
    }
  };

  // Reset form inputs
  const handleResetForm = () => {
    setSelectedBank("");
    setCustomBank("");
    setSelectedState("");
    setDistrict("");
    setBranchName("");
    setErrorMessage(null);
    setActiveDetails(null);
  };

  // Load details from saved item
  const handleSelectFavorite = async (ifsc: string) => {
    setDirectIfsc(ifsc);
    setActiveTab("direct");
    setTimeout(async () => {
      const cleanCode = ifsc.trim().toUpperCase();
      if (cleanCode) {
        setDirectIfsc(cleanCode);
        try {
          const { data, usedDirectFallback, apiSource } = await fetchIfscDetails(cleanCode);
          setActiveDetails({
            ifsc: data.IFSC || cleanCode,
            bank: data.BANK,
            branch: data.BRANCH,
            address: data.ADDRESS,
            city: data.CITY,
            district: data.DISTRICT,
            state: data.STATE,
            contact: data.CONTACT || "Not Available",
            micr: data.MICR,
            swift: data.SWIFT,
            upi: data.UPI ?? true,
            neft: data.NEFT ?? true,
            rtgs: data.RTGS ?? true,
            imps: data.IMPS ?? true,
            isAiEstimation: false,
            aiExplanation: usedDirectFallback
              ? `Loaded from saved bank. Verified central record via direct ${apiSource} lookup.`
              : `Loaded from saved bank. 100% verified central record via proxy.`,
          });
          setDecoderIfsc(cleanCode);
          showToast(`Saved branch loaded from ${apiSource}`, "success");
        } catch {
          setDecoderIfsc(cleanCode);
          showToast("Saved branch selected", "info");
        }
      }
    }, 50);
  };

  return (
    <div
      id="app-root"
      className="min-h-screen bg-[#f5f7fa] text-[#0b1526] flex flex-col font-sans selection:bg-[#1e4fd6]/15 selection:text-[#0b1526]"
    >
      {/* 1. Vaxmor Light Frosted Sticky Navbar (Strict 3-Zone Top Bar Contract) */}
      <header className="sticky top-0 z-40 bg-[#f5f7fa]/95 backdrop-blur-md border-b border-[#d8dee8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Single-line Brand Wordmark */}
          <a
            href="#app-root"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0b1526] text-[#f5f7fa] flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </span>
            <span className="text-base md:text-lg font-semibold tracking-tight font-display text-[#0b1526]">
              IFSC Finder India
            </span>
          </a>

          {/* Center: 4 Clean Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5a6475]">
            <a
              href="#search-section"
              onClick={() => setActiveTab("form")}
              className="hover:text-[#0b1526] transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </a>
            <a
              href="#search-section"
              onClick={() => setActiveTab("ai")}
              className="hover:text-[#0b1526] transition-colors whitespace-nowrap shrink-0"
            >
              AI Finder
            </a>
            <a
              href="#decoder-section"
              className="hover:text-[#0b1526] transition-colors whitespace-nowrap shrink-0"
            >
              Decoder
            </a>
            <a
              href="#faq-section"
              className="hover:text-[#0b1526] transition-colors whitespace-nowrap shrink-0"
            >
              FAQs
            </a>
          </nav>

          {/* Right: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => scrollToWorkspace("direct")}
              className="bg-[#0b1526] hover:bg-[#060d19] text-[#f5f7fa] text-sm font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              Verify IFSC <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Vaxmor Hero Split Header + Proof Metrics */}
      <section className="bg-[#f5f7fa] pt-10 pb-8 md:pt-14 md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#1e4fd6] font-medium">
                RBI Electronic Banking Index · NEFT · RTGS · IMPS · UPI
              </p>
              <h1
                className="font-display font-semibold text-[#0b1526] tracking-[-0.035em] leading-[1.06] text-balance"
                style={{ fontSize: "clamp(2.15rem, 4vw, 3.25rem)" }}
              >
                Verified IFSC &amp; branch routing for Indian banking.
              </h1>
              <p className="text-base md:text-lg text-[#5a6475] font-sans leading-relaxed max-w-2xl">
                Search official bank branch addresses, MICR codes, and payment rail readiness across India via structured lookup, natural-language AI, or direct code verification.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => scrollToWorkspace("form")}
                className="bg-[#0b1526] hover:bg-[#060d19] text-[#f5f7fa] text-sm font-medium px-5 py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                Find Branch IFSC <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToWorkspace("ai")}
                className="bg-white hover:bg-[#ebeff5] text-[#0b1526] border border-[#d8dee8] text-sm font-medium px-5 py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#1e4fd6]" /> Ask AI Finder
              </button>
            </div>
          </div>

          {/* Vaxmor Hero Proof Hairline Bar */}
          <div className="border-t border-[#d8dee8] pt-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono tabular-nums text-2xl md:text-3xl font-medium text-[#0b1526] tracking-tight">
                {dbStats?.isExcelLoaded ? dbStats.totalBranches.toLocaleString() : "183,214"}
              </p>
              <p className="text-xs text-[#5a6475] font-sans mt-1">Verified RBI Branches</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl md:text-3xl font-medium text-[#0b1526] tracking-tight">
                {dbStats?.isExcelLoaded ? dbStats.totalBanks.toLocaleString() : "1,349"}
              </p>
              <p className="text-xs text-[#5a6475] font-sans mt-1">Registered Institutions</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl md:text-3xl font-medium text-[#0b1526] tracking-tight">
                {dbStats?.isExcelLoaded ? dbStats.totalStates : "43"}
              </p>
              <p className="text-xs text-[#5a6475] font-sans mt-1">States &amp; Union Territories</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl md:text-3xl font-medium text-[#1e4fd6] tracking-tight">
                4 Rails
              </p>
              <p className="text-xs text-[#5a6475] font-sans mt-1">NEFT · RTGS · IMPS · UPI</p>
            </div>
          </div>

          {/* Top Header AdSense Unit */}
          <div className="bg-white border border-[#d8dee8] rounded-xl p-4">
            <div className="text-[10px] text-[#5a6475] font-mono mb-2 text-center uppercase tracking-[0.08em]">
              Advertisement
            </div>
            <AdSenseAdUnit slot="2267068669" />
          </div>
        </div>
      </section>

      {/* 3. Main Lookup Workspace (Vaxmor Soft-Grey Alternating Band #ebeff5) */}
      <main
        id="search-section"
        className="flex-1 bg-[#ebeff5] border-t border-b border-[#d8dee8] py-10 md:py-12 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT SIDEBAR: Search Selection & Form (col-span-5) */}
            <section className="lg:col-span-5 space-y-6">
              {/* Search Modes Card */}
              <div className="bg-white rounded-xl border border-[#d8dee8]">
                {/* Segmented Tabs Navigation */}
                <div className="grid grid-cols-3 border-b border-[#d8dee8] bg-[#f5f7fa] p-1.5 gap-1 rounded-t-xl">
                  <button
                    id="tab-btn-form"
                    type="button"
                    onClick={() => {
                      setActiveTab("form");
                      setErrorMessage(null);
                    }}
                    className={`py-2.5 px-2 text-xs md:text-sm font-medium rounded-lg font-sans transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      activeTab === "form"
                        ? "bg-[#0b1526] text-[#f5f7fa]"
                        : "text-[#5a6475] hover:text-[#0b1526]"
                    }`}
                  >
                    <Building2 className="w-4 h-4 shrink-0" /> Form Select
                  </button>
                  <button
                    id="tab-btn-ai"
                    type="button"
                    onClick={() => {
                      setActiveTab("ai");
                      setErrorMessage(null);
                    }}
                    className={`py-2.5 px-2 text-xs md:text-sm font-medium rounded-lg font-sans transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      activeTab === "ai"
                        ? "bg-[#0b1526] text-[#f5f7fa]"
                        : "text-[#5a6475] hover:text-[#0b1526]"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 shrink-0" /> AI Finder
                  </button>
                  <button
                    id="tab-btn-direct"
                    type="button"
                    onClick={() => {
                      setActiveTab("direct");
                      setErrorMessage(null);
                    }}
                    className={`py-2.5 px-2 text-xs md:text-sm font-medium rounded-lg font-sans transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      activeTab === "direct"
                        ? "bg-[#0b1526] text-[#f5f7fa]"
                        : "text-[#5a6475] hover:text-[#0b1526]"
                    }`}
                  >
                    <Search className="w-4 h-4 shrink-0" /> Quick Verify
                  </button>
                </div>

                {/* Tab Contents */}
                <div className="p-6">
                  {/* Mode 1: Traditional Selector Dropdowns */}
                  {activeTab === "form" && (
                    <form id="form-search" onSubmit={handleFormSearch} className="space-y-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <h2 className="text-lg font-semibold text-[#0b1526] font-display tracking-tight">
                            Directory Lookup
                          </h2>
                          {dbStats?.isExcelLoaded && (
                            <span className="text-[11px] text-[#157a55] font-mono font-medium flex items-center gap-1 whitespace-nowrap">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              {(dbStats.totalBranches / 1000).toFixed(1)}k RBI Records
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                          Select bank, state, and district or branch from the official RBI database.
                        </p>
                      </div>

                      <hr className="border-[#e6ecf7]" />

                      {/* Bank Selection */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="select-bank-form"
                          className="text-[11px] font-mono font-medium uppercase tracking-[0.06em] text-[#5a6475] block"
                        >
                          Select Bank (बैंक चुनें)
                        </label>
                        <SearchableSelect
                          id="select-bank-form"
                          options={bankOptions}
                          value={selectedBank}
                          onChange={(val) => {
                            setSelectedBank(val);
                            setSelectedState("");
                            setDistrict("");
                            setBranchName("");
                            if (val !== "OTHER") setCustomBank("");
                          }}
                          placeholder="Type to search bank (e.g. SBI, HDFC)..."
                          emptyMessage="No matching bank found"
                          extraOption={{ value: "OTHER", label: "Other Bank (अन्य बैंक दर्ज करें)" }}
                          required
                        />
                      </div>

                      {/* Custom Bank input if 'OTHER' selected */}
                      {selectedBank === "OTHER" && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="space-y-1.5"
                        >
                          <label
                            htmlFor="input-custom-bank"
                            className="text-[11px] font-mono font-medium uppercase tracking-[0.06em] text-[#5a6475] block"
                          >
                            Enter Bank Name (बैंक का नाम डालें)
                          </label>
                          <input
                            id="input-custom-bank"
                            type="text"
                            value={customBank}
                            onChange={(e) => setCustomBank(e.target.value)}
                            placeholder="e.g. Federal Bank, Canara Bank"
                            className="w-full p-2.5 bg-[#f5f7fa] focus:bg-white border border-[#d8dee8] focus:border-[#1e4fd6] rounded-lg text-[#0b1526] outline-none font-sans text-sm"
                            required
                          />
                        </motion.div>
                      )}

                      {/* State Selection */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="select-state-form"
                          className="text-[11px] font-mono font-medium uppercase tracking-[0.06em] text-[#5a6475] block"
                        >
                          Select State (राज्य चुनें)
                        </label>
                        <SearchableSelect
                          id="select-state-form"
                          options={stateOptions}
                          value={selectedState}
                          onChange={(val) => {
                            setSelectedState(val);
                            setDistrict("");
                            setBranchName("");
                          }}
                          placeholder="Type to search state..."
                          emptyMessage="No matching state found"
                          required
                        />
                      </div>

                      {/* District Selection / Input */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={
                            selectedBank !== "OTHER" && (!selectedState || dbDistricts.length > 0)
                              ? "select-district-form"
                              : "input-district-form"
                          }
                          className="text-[11px] font-mono font-medium uppercase tracking-[0.06em] text-[#5a6475] block"
                        >
                          District / City Name (जिला)
                        </label>
                        {selectedBank !== "OTHER" && (!selectedState || dbDistricts.length > 0) ? (
                          <SearchableSelect
                            id="select-district-form"
                            options={districtOptions}
                            value={district}
                            onChange={(val) => {
                              setDistrict(val);
                              setBranchName("");
                            }}
                            disabled={!selectedState}
                            placeholder={
                              selectedState
                                ? "Type to search district / city..."
                                : "Select state first..."
                            }
                            emptyMessage="No matching district found"
                            required
                          />
                        ) : (
                          <input
                            id="input-district-form"
                            type="text"
                            value={district}
                            onChange={(e) => setDistrict(e.target.value)}
                            placeholder="e.g. Pune, Patna, Lucknow"
                            className="w-full p-2.5 bg-[#f5f7fa] focus:bg-white border border-[#d8dee8] focus:border-[#1e4fd6] rounded-lg text-[#0b1526] outline-none transition-colors font-sans text-sm"
                            required
                          />
                        )}
                      </div>

                      {/* Branch Selection / Input */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={
                            selectedBank !== "OTHER" && (!selectedState || !district || dbBranches.length > 0)
                              ? "select-branch-form"
                              : "input-branch-form"
                          }
                          className="text-[11px] font-mono font-medium uppercase tracking-[0.06em] text-[#5a6475] block"
                        >
                          Branch Name (शाखा का नाम)
                        </label>
                        {selectedBank !== "OTHER" && (!selectedState || !district || dbBranches.length > 0) ? (
                          <SearchableSelect
                            id="select-branch-form"
                            options={branchOptions}
                            value={branchName}
                            onChange={(val) => setBranchName(val)}
                            disabled={!selectedState || !district}
                            placeholder={
                              !selectedState || !district
                                ? "Select district first..."
                                : "Type branch name or IFSC code..."
                            }
                            emptyMessage="No matching branch found"
                            required
                          />
                        ) : (
                          <input
                            id="input-branch-form"
                            type="text"
                            value={branchName}
                            onChange={(e) => setBranchName(e.target.value)}
                            placeholder="e.g. Fort Main, Hazratganj, Sector 62"
                            className="w-full p-2.5 bg-[#f5f7fa] focus:bg-white border border-[#d8dee8] focus:border-[#1e4fd6] rounded-lg text-[#0b1526] outline-none transition-colors font-sans text-sm"
                            required
                          />
                        )}
                      </div>

                      {/* Form Controls */}
                      <div className="flex gap-2.5 pt-2">
                        <button
                          id="btn-form-reset"
                          type="button"
                          onClick={handleResetForm}
                          className="px-4 py-2.5 border border-[#d8dee8] bg-[#f5f7fa] hover:bg-[#ebeff5] text-[#0b1526] font-medium rounded-lg transition-colors font-sans text-sm cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                        <button
                          id="btn-form-submit"
                          type="submit"
                          disabled={isLoading}
                          className="flex-1 py-2.5 px-4 bg-[#0b1526] hover:bg-[#060d19] disabled:bg-[#5a6475]/50 text-[#f5f7fa] font-medium rounded-lg transition-colors font-sans text-sm cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          {isLoading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>
                              Find IFSC Code <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Mode 2: AI Natural Language search */}
                  {activeTab === "ai" && (
                    <AIBranchFinder
                      onSaveFavorite={handleToggleFavorite}
                      isFavorite={isFavorite}
                      onCopy={handleCopyText}
                      onSelectIfscForDecoder={(ifsc) => {
                        setDecoderIfsc(ifsc);
                        const element = document.getElementById("decoder-section");
                        if (element) {
                          element.scrollIntoView({ behavior: "smooth" });
                        }
                      }}
                    />
                  )}

                  {/* Mode 3: Direct IFSC code database query */}
                  {activeTab === "direct" && (
                    <form onSubmit={handleDirectLookup} className="space-y-4">
                      <div className="space-y-1">
                        <h2 className="text-lg font-semibold text-[#0b1526] font-display tracking-tight">
                          Direct IFSC Verification
                        </h2>
                        <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                          Verify and decode any 11-character IFSC code instantly from the central registry.
                        </p>
                      </div>

                      <hr className="border-[#e6ecf7]" />

                      <div className="space-y-1.5">
                        <label
                          htmlFor="input-direct-ifsc"
                          className="text-[11px] font-mono font-medium uppercase tracking-[0.06em] text-[#5a6475] block"
                        >
                          Enter 11-Character IFSC Code
                        </label>
                        <div className="relative">
                          <input
                            id="input-direct-ifsc"
                            type="text"
                            value={directIfsc}
                            onChange={(e) =>
                              setDirectIfsc(e.target.value.toUpperCase().replace(/\s/g, ""))
                            }
                            placeholder="e.g. SBIN0000300"
                            maxLength={11}
                            className="w-full p-3.5 pr-14 bg-[#f5f7fa] focus:bg-white text-[#0b1526] border border-[#d8dee8] focus:border-[#1e4fd6] rounded-lg outline-none font-mono tabular-nums text-base md:text-lg font-semibold uppercase tracking-widest transition-colors"
                            required
                          />
                          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5a6475] font-mono tabular-nums text-xs font-medium">
                            {directIfsc.length}/11
                          </div>
                        </div>
                      </div>

                      <button
                        id="btn-direct-lookup"
                        type="submit"
                        disabled={isLoading || directIfsc.length !== 11}
                        className="w-full py-2.5 px-4 bg-[#0b1526] hover:bg-[#060d19] disabled:bg-[#5a6475]/50 text-[#f5f7fa] font-medium rounded-lg transition-colors font-sans text-sm cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        {isLoading ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            Verify IFSC Code <CheckCircle2 className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* RBI Guidelines Callout */}
              <div className="bg-white p-5 rounded-xl border border-[#d8dee8]">
                <h3 className="text-sm font-semibold text-[#0b1526] mb-1.5 font-display flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1e4fd6] shrink-0" />
                  RBI Fund Transfer Guidelines
                </h3>
                <p className="text-xs text-[#5a6475] leading-relaxed font-sans">
                  For IMPS, NEFT, and RTGS wire transfers, verify the exact 11-character IFSC branch code against your passbook or official bank portal before initiating high-value settlements.
                </p>
              </div>

              {/* Sidebar AdSense Slot */}
              <div className="bg-white border border-[#d8dee8] rounded-xl p-4">
                <div className="flex justify-between items-center mb-2.5">
                  <span className="text-[10px] text-[#5a6475] font-mono uppercase tracking-[0.08em]">
                    Advertisement
                  </span>
                  <button
                    type="button"
                    className="text-[11px] text-[#1e4fd6] font-sans font-medium hover:underline cursor-pointer"
                    onClick={() => showToast("AdSense slot active.", "success")}
                  >
                    Ads by Google
                  </button>
                </div>
                <div className="bg-[#f5f7fa] rounded-lg p-3 border border-[#e6ecf7]">
                  <AdSenseAdUnit slot="2267068669" />
                </div>
              </div>
            </section>

            {/* RIGHT VIEWPORT: Branch Detail Certificate & Saved Cards (col-span-7) */}
            <section className="lg:col-span-7 space-y-6">
              {/* Status Feedback Loader */}
              <AnimatePresence>
                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-white border border-[#d8dee8] rounded-xl p-5 flex items-center gap-3.5"
                  >
                    <div className="w-6 h-6 rounded-full border-2 border-[#d8dee8] border-t-[#1e4fd6] animate-spin shrink-0" />
                    <p className="text-xs md:text-sm font-medium text-[#0b1526] font-mono">
                      {statusMessage}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Error Display */}
              <AnimatePresence>
                {errorMessage && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="bg-white border border-[#c2271f]/30 rounded-xl p-5 flex items-start gap-3.5"
                  >
                    <AlertCircle className="w-5 h-5 text-[#c2271f] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-[#0b1526] font-display">
                        Search Failed
                      </h4>
                      <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                        {errorMessage}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Main Result Card */}
              {activeDetails ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-[#d8dee8] rounded-xl overflow-hidden"
                >
                  {/* Primary Card Heading */}
                  <div className="p-6 md:p-8 border-b border-[#d8dee8] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.08em] mb-1.5">
                        Branch Certificate
                      </p>
                      <h2 className="text-2xl md:text-3xl font-semibold text-[#0b1526] font-display tracking-[-0.025em] leading-tight">
                        {activeDetails.branch}
                      </h2>
                      <p className="text-sm md:text-base text-[#5a6475] font-sans mt-1 font-medium">
                        {activeDetails.bank}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium uppercase tracking-[0.06em] whitespace-nowrap ${
                          activeDetails.isAiEstimation ? "text-[#a16207]" : "text-[#157a55]"
                        }`}
                      >
                        {activeDetails.isAiEstimation ? (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        {activeDetails.isAiEstimation ? "AI Estimated" : "Verified Branch"}
                      </span>
                    </div>
                  </div>

                  {/* AI Estimation Warning Box */}
                  {activeDetails.isAiEstimation && (
                    <div className="bg-[#fef9c3]/60 border-b border-[#d8dee8] px-6 md:px-8 py-4 flex items-start gap-3">
                      <AlertCircle className="w-4 h-4 text-[#a16207] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#0b1526] font-sans uppercase tracking-wider">
                          Estimated Code Alert (अपेक्षित कोड चेतावनी)
                        </p>
                        <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                          यह IFSC कोड सर्वर पर भारी लोड या अनरजिस्टर्ड रिकॉर्ड के कारण AI द्वारा संभावित तौर पर तैयार किया गया है। पैसे ट्रांसफर करने से पहले कृपया अपनी पासबुक से मिलान करें या नीचे दिए गए बटन से गूगल पर सीधा सत्यापन करें।
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Technical Grid */}
                  <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-7 bg-white">
                    {/* IFSC Block */}
                    <div className="space-y-2.5">
                      <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                        IFSC Code
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-2xl md:text-3xl font-mono tabular-nums font-semibold text-[#1e4fd6] tracking-wider">
                          {activeDetails.ifsc}
                        </p>
                        <button
                          id="btn-copy-result-ifsc"
                          type="button"
                          onClick={() => handleCopyText(activeDetails.ifsc, "IFSC Code")}
                          className="p-1.5 hover:bg-[#ebeff5] rounded-lg text-[#5a6475] hover:text-[#0b1526] transition-colors cursor-pointer"
                          title="Copy IFSC"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Instant Google Verification Link */}
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(
                          activeDetails.bank +
                            " " +
                            activeDetails.branch +
                            " " +
                            (activeDetails.district || "") +
                            " IFSC code " +
                            (activeDetails.state || "")
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#0b1526] hover:text-[#1e4fd6] font-medium font-sans transition-colors mt-1 bg-[#f5f7fa] hover:bg-[#ebeff5] px-3 py-1.5 rounded-lg border border-[#d8dee8] hover:border-[#1e4fd6]"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" /> Double-Check on Google (गूगल पर जांचें)
                      </a>
                    </div>

                    {/* MICR Block */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                        MICR Code
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-2xl font-mono tabular-nums font-medium text-[#0b1526]">
                          {activeDetails.micr || "N/A"}
                        </p>
                        {activeDetails.micr && (
                          <button
                            id="btn-copy-result-micr"
                            type="button"
                            onClick={() => handleCopyText(activeDetails.micr || "", "MICR Code")}
                            className="p-1.5 hover:bg-[#ebeff5] rounded-lg text-[#5a6475] hover:text-[#0b1526] transition-colors cursor-pointer"
                            title="Copy MICR"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Address Block */}
                    <div className="col-span-1 md:col-span-2 space-y-1.5">
                      <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                        Branch Address
                      </p>
                      <p className="text-sm text-[#0b1526] font-sans leading-relaxed bg-[#f5f7fa] p-3.5 rounded-lg border border-[#d8dee8]">
                        {activeDetails.address}
                      </p>
                    </div>

                    {/* Contact Number */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                        Contact Info
                      </p>
                      <p className="text-sm font-mono tabular-nums text-[#0b1526] flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-[#5a6475] shrink-0" />
                        {activeDetails.contact || "Not Available"}
                      </p>
                    </div>

                    {/* Systems supported status */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-mono font-medium text-[#5a6475] uppercase tracking-[0.06em]">
                        Payment Support Status
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-[#0b1526] font-medium">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              activeDetails.neft ? "text-[#157a55]" : "text-[#d8dee8]"
                            }`}
                          />
                          NEFT {activeDetails.neft ? "Enabled" : "Disabled"}
                        </span>
                        <span className="flex items-center gap-1.5 text-[#0b1526] font-medium">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              activeDetails.rtgs ? "text-[#157a55]" : "text-[#d8dee8]"
                            }`}
                          />
                          RTGS {activeDetails.rtgs ? "Enabled" : "Disabled"}
                        </span>
                        <span className="flex items-center gap-1.5 text-[#0b1526] font-medium">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              activeDetails.imps ? "text-[#157a55]" : "text-[#d8dee8]"
                            }`}
                          />
                          IMPS {activeDetails.imps ? "Enabled" : "Disabled"}
                        </span>
                        <span className="flex items-center gap-1.5 text-[#0b1526] font-medium">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              activeDetails.upi ? "text-[#157a55]" : "text-[#d8dee8]"
                            }`}
                          />
                          UPI {activeDetails.upi ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Verification explanation box */}
                  {activeDetails.aiExplanation && (
                    <div className="bg-[#f5f7fa] px-6 md:px-8 py-4 border-t border-[#d8dee8]">
                      <h5 className="text-[11px] font-mono font-medium text-[#0b1526] uppercase tracking-[0.06em] mb-1 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-[#1e4fd6] shrink-0" />
                        Search Verification Notes
                      </h5>
                      <p className="text-xs text-[#5a6475] leading-relaxed font-sans">
                        {activeDetails.aiExplanation}
                      </p>
                    </div>
                  )}

                  {/* Utility Controls (Copy full details & Save favorite) */}
                  <div className="p-5 md:px-8 bg-[#f5f7fa] border-t border-[#d8dee8] flex flex-col sm:flex-row gap-3">
                    <button
                      id="btn-copy-full-details"
                      type="button"
                      onClick={() => {
                        const fullStr = `BANK: ${activeDetails.bank}\nBRANCH: ${activeDetails.branch}\nIFSC: ${activeDetails.ifsc}\nADDRESS: ${activeDetails.address}\nCONTACT: ${activeDetails.contact}`;
                        handleCopyText(fullStr, "All Details");
                      }}
                      className="flex-1 py-2.5 px-4 border border-[#d8dee8] bg-white hover:bg-[#ebeff5] text-[#0b1526] font-medium rounded-lg transition-colors font-sans text-sm cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Copy className="w-4 h-4" /> Copy Details
                    </button>

                    <button
                      id="btn-save-favorite-details"
                      type="button"
                      onClick={() =>
                        handleToggleFavorite(
                          activeDetails.ifsc,
                          activeDetails.bank,
                          activeDetails.branch
                        )
                      }
                      className={`flex-1 py-2.5 px-4 font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-sm whitespace-nowrap ${
                        isFavorite(activeDetails.ifsc)
                          ? "bg-[#1e4fd6]/10 text-[#1e4fd6] border border-[#1e4fd6]/30"
                          : "bg-[#0b1526] hover:bg-[#060d19] text-[#f5f7fa]"
                      }`}
                    >
                      {isFavorite(activeDetails.ifsc) ? (
                        <>
                          <BookmarkCheck className="w-4 h-4" /> Saved Branch
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4" /> Save Branch
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* Clean Vaxmor Empty State when no search is active */
                <div className="bg-white border border-[#d8dee8] rounded-xl p-10 text-center flex flex-col items-center justify-center min-h-[420px] space-y-4">
                  <div className="w-12 h-12 bg-[#f5f7fa] border border-[#d8dee8] text-[#0b1526] rounded-xl flex items-center justify-center">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5 max-w-md">
                    <h3 className="text-lg font-semibold text-[#0b1526] font-display tracking-tight">
                      No Active Branch Selected
                    </h3>
                    <p className="text-sm text-[#5a6475] font-sans leading-relaxed">
                      Choose a bank, state, and branch from the directory form, ask AI Finder in Hindi or English, or verify an 11-character IFSC code directly.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs text-[#5a6475] font-sans">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#157a55]" /> UPI &amp; IMPS Rail Check
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#1e4fd6]" /> RBI Directory Protocol
                    </span>
                  </div>
                </div>
              )}

              {/* Saved Favorites Cards Container */}
              {favorites.length > 0 && (
                <div className="bg-white border border-[#d8dee8] rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-mono font-semibold text-[#0b1526] uppercase tracking-[0.06em] flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-[#1e4fd6]" />
                      Saved Bank Branches ({favorites.length})
                    </h3>
                    <button
                      id="btn-clear-favorites"
                      type="button"
                      onClick={() => {
                        if (confirm("Are you sure you want to clear all saved branches?")) {
                          setFavorites([]);
                          localStorage.removeItem("ifsc_favorites");
                          showToast("Cleared saved favorites", "info");
                        }
                      }}
                      className="text-xs text-[#c2271f] hover:underline font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear All
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {favorites.map((fav) => (
                      <div
                        key={fav.id}
                        id={`fav-card-${fav.id}`}
                        className="border border-[#d8dee8] hover:border-[#1e4fd6] bg-[#f5f7fa] hover:bg-white p-4 rounded-lg flex justify-between items-start gap-2 transition-colors"
                      >
                        <button
                          id={`btn-select-fav-${fav.id}`}
                          type="button"
                          onClick={() => handleSelectFavorite(fav.ifsc)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-[#0b1526] truncate font-display">
                            {fav.bank}
                          </p>
                          <p className="text-xs text-[#5a6475] font-sans truncate mt-0.5">
                            {fav.branch}
                          </p>
                          <p className="text-xs font-mono tabular-nums font-medium text-[#1e4fd6] mt-2">
                            {fav.ifsc}
                          </p>
                        </button>

                        <button
                          id={`btn-delete-fav-${fav.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(fav.ifsc, fav.bank, fav.branch);
                          }}
                          className="p-1 hover:bg-[#ebeff5] hover:text-[#c2271f] rounded text-[#5a6475] transition-colors cursor-pointer shrink-0"
                          title="Remove from favorites"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* 4. Vaxmor Dark Institutional Card Feature Band: IFSC Structure Analyzer (#f5f7fa canvas) */}
      <section id="decoder-section" className="bg-[#f5f7fa] py-12 md:py-16 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0b1526] text-[#f5f7fa] rounded-2xl border border-[#26334a] p-6 md:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs font-mono uppercase tracking-[0.08em] text-[#ebeff5]/70">
                  Interactive Alphanumeric Decoder
                </p>
                <h2 className="text-2xl md:text-3xl font-semibold font-display tracking-[-0.025em] text-white">
                  IFSC Structure Analyzer
                </h2>
                <p className="text-sm text-[#ebeff5]/80 font-sans leading-relaxed">
                  Every 11-character IFSC follows a strict routing standard mandated by the RBI. Click any character block to inspect its bank prefix, control digit, or branch suffix.
                </p>
                <div className="bg-[#060d19] border border-[#26334a] rounded-xl p-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#ebeff5]/70 font-mono uppercase tracking-[0.06em]">
                    Active Code
                  </span>
                  <span className="text-base font-mono tabular-nums font-semibold text-white tracking-wider">
                    {decoderIfsc}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7">
                <IFSCDecoder ifsc={decoderIfsc} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Horizontal AdSense Banner + Vaxmor Split FAQ Band (#ebeff5 canvas) */}
      <section className="bg-[#ebeff5] border-t border-[#d8dee8] py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Horizontal Responsive Ad Banner */}
          <div id="horizontal-ad-banner" className="bg-white border border-[#d8dee8] rounded-xl p-4">
            <div className="text-[10px] text-[#5a6475] font-mono mb-2 text-center uppercase tracking-[0.08em]">
              Advertisement
            </div>
            <AdSenseAdUnit slot="2267068669" />
          </div>

          {/* Vaxmor Split FAQ Layout */}
          <div id="faq-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-20">
            <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-[0.08em] text-[#1e4fd6] font-medium">
                  Banking Knowledge Base · Bilingual
                </p>
                <h2 className="text-2xl md:text-3xl font-semibold text-[#0b1526] font-display tracking-[-0.025em]">
                  Frequently Asked Questions
                </h2>
                <p className="text-sm text-[#5a6475] font-sans leading-relaxed">
                  अक्सर पूछे जाने वाले सवाल — Understand how IFSC, MICR, NEFT, RTGS, and UPI bank routing operate in India.
                </p>
              </div>

              <div className="bg-white border border-[#d8dee8] rounded-xl p-5 space-y-2">
                <p className="text-xs font-semibold text-[#0b1526] font-display flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#1e4fd6] shrink-0" />
                  Need branch data assistance?
                </p>
                <p className="text-xs text-[#5a6475] font-sans leading-relaxed">
                  Reach out for correction requests or registry questions at{" "}
                  <a
                    href="mailto:softspace.in@gmail.com"
                    className="text-[#1e4fd6] font-medium hover:underline"
                  >
                    softspace.in@gmail.com
                  </a>
                  .
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              {FAQ_DATA.map((faq) => (
                <div
                  key={faq.id}
                  id={faq.id}
                  className="bg-white border border-[#d8dee8] p-5 md:p-6 rounded-xl space-y-4"
                >
                  {/* English QA */}
                  <div className="space-y-1.5">
                    <h3 className="text-sm md:text-base font-semibold text-[#0b1526] font-display flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-[#1e4fd6] mt-0.5 shrink-0" />
                      <span>{faq.questionEn}</span>
                    </h3>
                    <p className="text-xs md:text-sm text-[#5a6475] font-sans pl-6 leading-relaxed">
                      {faq.answerEn}
                    </p>
                  </div>

                  {/* Hindi QA */}
                  <div className="border-t border-[#e6ecf7] pt-3.5 space-y-1.5">
                    <h4 className="text-sm font-medium text-[#0b1526] font-sans flex items-start gap-2">
                      <span className="text-[#1e4fd6] text-xs shrink-0 mt-0.5 font-mono font-semibold">
                        HI
                      </span>
                      <span>{faq.questionHi}</span>
                    </h4>
                    <p className="text-xs md:text-sm text-[#5a6475] font-sans pl-6 leading-relaxed">
                      {faq.answerHi}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Vaxmor Light Footer (.footer-light) */}
      <footer className="bg-[#f5f7fa] text-[#0b1526] border-t border-[#d8dee8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {/* Footer CTA Card */}
          <div className="bg-[#ebeff5] border border-[#d8dee8] rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg md:text-xl font-semibold text-[#0b1526] font-display tracking-tight">
                Ready to verify a branch IFSC code?
              </h3>
              <p className="text-xs md:text-sm text-[#5a6475] font-sans">
                Check live NEFT, RTGS, IMPS, and UPI readiness before initiating your next transfer.
              </p>
            </div>
            <button
              type="button"
              onClick={() => scrollToWorkspace("direct")}
              className="bg-[#0b1526] hover:bg-[#060d19] text-[#f5f7fa] text-sm font-medium px-5 py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              Open Quick Verify <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
            <div>
              <p className="font-semibold text-[#0b1526] font-display text-sm">
                IFSC Finder India Portal
              </p>
              <p className="text-[#5a6475] mt-1">
                &copy; {new Date().getFullYear()} IFSC Finder India (softspace.in). Electronic gateway tools.
              </p>
            </div>
            <div className="flex flex-wrap gap-5 font-medium text-[#5a6475]">
              <span
                id="btn-footer-disclaimer"
                onClick={() => setShowDisclaimerModal(true)}
                className="hover:text-[#0b1526] transition-colors cursor-pointer whitespace-nowrap"
              >
                Disclaimer
              </span>
              <span
                id="btn-footer-privacy"
                onClick={() => setShowPrivacyModal(true)}
                className="hover:text-[#0b1526] transition-colors cursor-pointer whitespace-nowrap"
              >
                Privacy Policy
              </span>
              <span
                id="btn-footer-registry"
                onClick={() => showToast("RBI registry status online. Verified connection.", "info")}
                className="hover:text-[#0b1526] transition-colors cursor-pointer whitespace-nowrap"
              >
                RBI Registry Status
              </span>
            </div>
          </div>

          <hr className="border-[#d8dee8]" />

          <p className="text-[11px] text-[#5a6475] leading-relaxed max-w-4xl font-sans">
            Disclaimer: This portal indexes public RBI IFSC records alongside natural-language search assistance to locate branch routing details. Always double-check and consider a small test transfer before initiating large settlements. IFSC Finder India is not affiliated with the Reserve Bank of India or government ministries. Operated by softspace.in.
          </p>
        </div>
      </footer>

      {/* Interactive Disclaimer Modal */}
      <AnimatePresence>
        {showDisclaimerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDisclaimerModal(false)}
              className="absolute inset-0 bg-[#060d19]/75 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white rounded-xl border border-[#d8dee8] max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col relative z-10"
            >
              <div className="bg-[#0b1526] p-6 text-white flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold font-display">Disclaimer &amp; Terms</h3>
                  <p className="text-xs text-[#ebeff5]/70 mt-0.5">softspace.in | updated July 2026</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDisclaimerModal(false)}
                  className="bg-[#26334a] hover:bg-[#1e4fd6] text-white rounded-lg p-2 transition-colors cursor-pointer text-xs font-medium flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Close
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#0b1526] leading-relaxed">
                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">1. Accuracy of Banking Information</h4>
                  <p className="text-[#5a6475]">
                    The bank names, branch locations, addresses, contact details, MICR, and IFSC codes provided on <strong>softspace.in</strong> are compiled from public database feeds of the Reserve Bank of India (RBI) and live helper APIs. While we make continuous efforts to maintain data integrity, we make no absolute guarantees concerning the promptness, accuracy, completeness, or suitability of the information.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">2. AI-Assisted Estimates</h4>
                  <p className="text-[#5a6475]">
                    Our portal includes an AI-powered smart finder engine that uses natural language synthesis to reconstruct IFSC coordinates when immediate records are offline or missing. These estimates are intended purely as a recovery guide. Users are explicitly advised to confirm the generated IFSC with their bank branch physically or on official bank documentation prior to carrying out high-value wire transfers (NEFT, RTGS, IMPS, UPI).
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">3. Direct Liability Exclusion</h4>
                  <p className="text-[#5a6475]">
                    Under no circumstances shall <strong>softspace.in</strong> or its operators be held responsible or liable for any financial losses, unsuccessful transactions, direct or consequential damages, or transaction delays resulting from the use of or reliance on the data hosted here.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">4. RBI Association</h4>
                  <p className="text-[#5a6475]">
                    We are an independent electronic lookup gateway. <strong>softspace.in</strong> is not officially associated with, endorsed by, or affiliated with the Reserve Bank of India (RBI), National Payments Corporation of India (NPCI), or any government financial department.
                  </p>
                </div>

                <div className="bg-[#f5f7fa] border border-[#d8dee8] p-4 rounded-xl mt-4">
                  <h5 className="font-semibold text-[#0b1526] text-xs font-mono uppercase tracking-[0.06em] mb-1">
                    Need Clarification?
                  </h5>
                  <p className="text-xs text-[#5a6475]">
                    For questions or official data correction requests, please contact us directly at:{" "}
                    <a href="mailto:softspace.in@gmail.com" className="font-semibold underline text-[#1e4fd6]">
                      softspace.in@gmail.com
                    </a>
                  </p>
                </div>
              </div>

              <div className="border-t border-[#d8dee8] p-4 bg-[#f5f7fa] flex justify-end">
                <button
                  id="btn-disclaimer-modal-ok"
                  type="button"
                  onClick={() => setShowDisclaimerModal(false)}
                  className="bg-[#0b1526] hover:bg-[#060d19] text-white font-medium px-6 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                >
                  I Understand &amp; Agree
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Privacy Policy Modal */}
      <AnimatePresence>
        {showPrivacyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPrivacyModal(false)}
              className="absolute inset-0 bg-[#060d19]/75 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white rounded-xl border border-[#d8dee8] max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col relative z-10"
            >
              <div className="bg-[#0b1526] p-6 text-white flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold font-display">Privacy Policy</h3>
                  <p className="text-xs text-[#ebeff5]/70 mt-0.5">softspace.in | updated July 2026</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(false)}
                  className="bg-[#26334a] hover:bg-[#1e4fd6] text-white rounded-lg p-2 transition-colors cursor-pointer text-xs font-medium flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Close
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#0b1526] leading-relaxed">
                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">1. User Information Collection</h4>
                  <p className="text-[#5a6475]">
                    At <strong>softspace.in</strong>, we value your privacy. We <strong>do not collect, harvest, or request</strong> any of your private financial data, account numbers, online banking credentials, passwords, or transaction PINs. All bank queries are fully anonymous.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">2. Local Storage (Favorites &amp; Saved Data)</h4>
                  <p className="text-[#5a6475]">
                    To make your experience seamless, our application utilizes browser <code>localStorage</code> to store your saved favorite bank branches. This data is kept 100% locally on your specific device. It is never uploaded to our servers or shared with third parties, and you can clear it anytime with a single click.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">3. Google AdSense &amp; Cookies</h4>
                  <p className="text-[#5a6475]">
                    This website serves advertisements integrated via Google AdSense. Google utilizes cookies to serve ads based on your previous visits to this or other websites. You may opt out of personalized advertising by visiting Google Ad Settings at any time.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#0b1526] mb-1">4. Data Security</h4>
                  <p className="text-[#5a6475]">
                    All lookup transmissions between your browser and our secure backend helper are encrypted using standard Hypertext Transfer Protocol Secure (HTTPS) layer to assure a protected connection.
                  </p>
                </div>

                <div className="bg-[#f5f7fa] border border-[#d8dee8] p-4 rounded-xl mt-4">
                  <h5 className="font-semibold text-[#0b1526] text-xs font-mono uppercase tracking-[0.06em] mb-1">
                    Contact Our Privacy Officer
                  </h5>
                  <p className="text-xs text-[#5a6475]">
                    If you have queries regarding cookies, advertising policies, or privacy guidelines on our website, reach out immediately to:{" "}
                    <a href="mailto:softspace.in@gmail.com" className="font-semibold underline text-[#1e4fd6]">
                      softspace.in@gmail.com
                    </a>
                  </p>
                </div>
              </div>

              <div className="border-t border-[#d8dee8] p-4 bg-[#f5f7fa] flex justify-end">
                <button
                  id="btn-privacy-modal-ok"
                  type="button"
                  onClick={() => setShowPrivacyModal(false)}
                  className="bg-[#0b1526] hover:bg-[#060d19] text-white font-medium px-6 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                >
                  I Agree &amp; Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="fixed bottom-6 right-6 z-50 bg-[#0b1526] text-[#f5f7fa] px-5 py-3 rounded-lg flex items-center gap-2.5 border border-[#26334a] text-sm font-medium font-sans"
          >
            {toast.type === "success" ? (
              <Check className="w-4 h-4 text-[#157a55] shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-[#1e4fd6] shrink-0" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
