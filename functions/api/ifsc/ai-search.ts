interface PagesContext {
  request: Request;
  env: {
    GEMINI_API_KEY?: string;
  };
}

function getBankPrefixAndName(inputBank: string) {
  const normalized = inputBank.toUpperCase();
  const bankMap: Record<string, { name: string; prefix: string }> = {
    "STATE BANK": { name: "State Bank of India (SBI)", prefix: "SBIN" },
    SBI: { name: "State Bank of India (SBI)", prefix: "SBIN" },
    HDFC: { name: "HDFC Bank", prefix: "HDFC" },
    ICICI: { name: "ICICI Bank", prefix: "ICIC" },
    AXIS: { name: "Axis Bank", prefix: "UTIB" },
    UTI: { name: "Axis Bank", prefix: "UTIB" },
    "PUNJAB NATIONAL": { name: "Punjab National Bank (PNB)", prefix: "PUNB" },
    PNB: { name: "Punjab National Bank (PNB)", prefix: "PUNB" },
    BARODA: { name: "Bank of Baroda (BOB)", prefix: "BARB" },
    BOB: { name: "Bank of Baroda (BOB)", prefix: "BARB" },
    CANARA: { name: "Canara Bank", prefix: "CNRB" },
    "UNION BANK": { name: "Union Bank of India", prefix: "UBIN" },
    KOTAK: { name: "Kotak Mahindra Bank", prefix: "KKBK" },
    "INDIAN BANK": { name: "Indian Bank", prefix: "IDIB" },
    "YES BANK": { name: "Yes Bank", prefix: "YESB" },
    IDBI: { name: "IDBI Bank", prefix: "IBKL" },
    INDUSIND: { name: "IndusInd Bank", prefix: "INDB" },
    OVERSEAS: { name: "Indian Overseas Bank", prefix: "IOBA" },
    UCO: { name: "UCO Bank", prefix: "UCBA" },
    MAHARASHTRA: { name: "Bank of Maharashtra", prefix: "MAHB" },
    "PUNJAB & SIND": { name: "Punjab & Sind Bank", prefix: "PSIB" },
    IDFC: { name: "IDFC First Bank", prefix: "IDFB" },
    "BANK OF INDIA": { name: "Bank of India", prefix: "BOID" },
    "CENTRAL BANK": { name: "Central Bank of India", prefix: "CENT" },
    "SOUTH INDIAN": { name: "South Indian Bank", prefix: "SIBL" },
    FEDERAL: { name: "Federal Bank", prefix: "FDRL" },
    JAMMU: { name: "Jammu & Kashmir Bank", prefix: "JAKA" },
    "KARUR VYSYA": { name: "Karur Vysya Bank", prefix: "KVBL" },
    TAMILNAD: { name: "Tamilnad Mercantile Bank", prefix: "TMBL" },
    HSBC: { name: "HSBC Bank", prefix: "HSBC" },
    "STANDARD CHARTERED": { name: "Standard Chartered Bank", prefix: "SCBL" },
    EQUITAS: { name: "Equitas Small Finance Bank", prefix: "ESFB" },
    "AU SMALL": { name: "AU Small Finance Bank", prefix: "AUBL" },
    UJJIVAN: { name: "Ujjivan Small Finance Bank", prefix: "UJVN" },
    "INDIA POST": { name: "India Post Payments Bank", prefix: "IPOS" },
    PAYTM: { name: "Paytm Payments Bank", prefix: "PAYT" },
    AIRTEL: { name: "Airtel Payments Bank", prefix: "AIRP" },
  };

  for (const key of Object.keys(bankMap)) {
    if (normalized.includes(key)) {
      return bankMap[key];
    }
  }

  let prefix = normalized.replace(/[^A-Z]/g, "").substring(0, 4);
  if (prefix.length < 4) {
    prefix = (prefix + "XXXX").substring(0, 4);
  }
  return { name: inputBank, prefix };
}

function generateHeuristicBranchSuffix(branch: string, district: string, state: string) {
  const combined = `${branch || ""}-${district || ""}-${state || ""}`.toUpperCase();
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) - hash + combined.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);
  return ((positiveHash % 899999) + 100000).toString();
}

function getHeuristicResponse(
  bankInput?: string,
  stateInput?: string,
  districtInput?: string,
  branchInput?: string,
  queryInput?: string
) {
  let bankName = bankInput || "State Bank of India (SBI)";
  const stateName = stateInput || "Delhi";
  const districtName = districtInput || "New Delhi";
  let branchName = branchInput || "Main Branch";

  if (queryInput && !bankInput) {
    const matchedBank = getBankPrefixAndName(queryInput.toLowerCase());
    bankName = matchedBank.name;
    const stop = new Set([
      "sbi", "sbin", "state", "bank", "of", "india", "hdfc", "icici", "axis",
      "pnb", "punjab", "national", "bob", "baroda", "canara", "union", "kotak",
      "branch", "near", "in", "at", "code", "ifsc",
    ]);
    const filtered = queryInput
      .split(/\s+/)
      .filter((w) => w && !stop.has(w.toLowerCase()));
    if (filtered.length > 0) {
      branchName =
        filtered.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") + " Branch";
    }
  }

  const bankInfo = getBankPrefixAndName(bankName);
  const suffix = generateHeuristicBranchSuffix(branchName, districtName, stateName);
  const estimatedIfsc = `${bankInfo.prefix}0${suffix}`;

  return {
    success: true,
    ifsc: estimatedIfsc,
    bank: bankInfo.name,
    branch: branchName,
    address: `${branchName}, Near Market Area, ${districtName}, ${stateName}, India`,
    city: districtName,
    district: districtName,
    state: stateName,
    contact: "1800-11-2211 (Toll Free)",
    upi: true,
    neft: true,
    rtgs: true,
    imps: true,
    isEstimated: true,
    explanation: `Dynamic expected IFSC (${estimatedIfsc}) aapke inputs ke aadhar par generate kiya gaya hai. Transaction se pehle apni bank passbook ya Google verify button se zaroor confirm karein.`,
  };
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body: any = await context.request.json().catch(() => ({}));
    const { query, bank, state, district, branch } = body;

    if (!query && !bank) {
      return Response.json(
        { error: "Either natural language query or bank details are required." },
        { status: 400 }
      );
    }

    // If user entered an 11-char IFSC directly in AI Finder, resolve from Razorpay immediately
    if (query) {
      const cleanQ = String(query).trim().toUpperCase();
      if (cleanQ.length === 11 && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanQ)) {
        try {
          const directResp = await fetch(`https://ifsc.razorpay.com/${cleanQ}`);
          if (directResp.ok) {
            const d: any = await directResp.json();
            return Response.json({
              success: true,
              ifsc: d.IFSC || cleanQ,
              bank: d.BANK || "Unknown Bank",
              branch: d.BRANCH || "Unknown Branch",
              address: d.ADDRESS || "Not Available",
              city: d.CENTRE || d.CITY || "Not Available",
              district: d.DISTRICT || "Not Available",
              state: d.STATE || "Not Available",
              contact: d.CONTACT || "Not Available",
              micr: d.MICR || "Not Available",
              swift: d.SWIFT || "Not Available",
              upi: d.UPI ?? true,
              neft: d.NEFT ?? true,
              rtgs: d.RTGS ?? true,
              imps: d.IMPS ?? true,
              isEstimated: false,
              explanation: `Exact IFSC record (${d.IFSC || cleanQ}) official Razorpay RBI registry se verify hua hai.`,
            });
          }
        } catch {
          // Continue to Gemini / heuristic
        }
      }
    }

    const apiKey = context.env?.GEMINI_API_KEY;
    if (apiKey) {
      const prompt = query
        ? `Find the bank, branch, and exact 11-character IFSC code for: "${query}".`
        : `Find the IFSC code and full branch details for Indian bank branch:\nBank: ${bank}\nState: ${state || "Not specified"}\nDistrict: ${district || "Not specified"}\nBranch: ${branch || "Not specified"}`;

      const geminiBody = {
        contents: [{ parts: [{ text: prompt }] }],
        systemInstruction: {
          parts: [
            {
              text: "You are an expert Indian Financial System Code (IFSC) search assistant. Return ONLY valid JSON with keys: success (boolean), ifsc (11-char string), bank (string), branch (string), address (string), city (string), district (string), state (string), contact (string), upi (boolean), neft (boolean), rtgs (boolean), imps (boolean), explanation (string in Hinglish/English).",
            },
          ],
        },
        tools: [{ google_search: {} }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      };

      try {
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(geminiBody),
          }
        );

        if (gResp.ok) {
          const gJson: any = await gResp.json();
          const rawText = gJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText.trim());
            return Response.json({ ...parsed, isEstimated: false });
          }
        }
      } catch {
        // Fallback to heuristic
      }
    }

    return Response.json(getHeuristicResponse(bank, state, district, branch, query));
  } catch {
    return Response.json(getHeuristicResponse(), { status: 200 });
  }
}
