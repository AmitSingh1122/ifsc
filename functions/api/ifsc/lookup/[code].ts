interface PagesContext {
  params: { code?: string };
}

function normalizeToRazorpayFormat(data: any, cleanCode: string) {
  if (!data) return null;
  const target = data.data || data.result || data;
  const getVal = (keys: string[]): any => {
    for (const key of keys) {
      if (target[key] !== undefined && target[key] !== null) return target[key];
      const lower = key.toLowerCase();
      if (target[lower] !== undefined && target[lower] !== null) return target[lower];
      const upper = key.toUpperCase();
      if (target[upper] !== undefined && target[upper] !== null) return target[upper];
    }
    return null;
  };

  return {
    IFSC: getVal(["IFSC", "ifsc"]) || cleanCode,
    BANK: getVal(["BANK", "bank", "bank_name", "bankName"]) || "Unknown Bank",
    BRANCH: getVal(["BRANCH", "branch", "branch_name", "branchName"]) || "Unknown Branch",
    ADDRESS: getVal(["ADDRESS", "address"]) || "Not Available",
    CENTRE: getVal(["CENTRE", "centre", "CITY", "city", "town"]) || "Not Available",
    DISTRICT: getVal(["DISTRICT", "district"]) || "Not Available",
    STATE: getVal(["STATE", "state"]) || "Not Available",
    CONTACT: getVal(["CONTACT", "contact", "phone"]) || "Not Available",
    MICR: getVal(["MICR", "micr"]) || "Not Available",
    SWIFT: getVal(["SWIFT", "swift"]) || "Not Available",
    UPI: getVal(["UPI", "upi"]) !== null ? getVal(["UPI", "upi"]) : true,
    NEFT: getVal(["NEFT", "neft"]) !== null ? getVal(["NEFT", "neft"]) : true,
    RTGS: getVal(["RTGS", "rtgs"]) !== null ? getVal(["RTGS", "rtgs"]) : true,
    IMPS: getVal(["IMPS", "imps"]) !== null ? getVal(["IMPS", "imps"]) : true,
  };
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const cleanCode = (context.params.code || "").trim().toUpperCase();

  if (!cleanCode || cleanCode.length !== 11) {
    return Response.json(
      { error: "Invalid IFSC format. Must be 11 characters long." },
      { status: 400 }
    );
  }

  const providers = [
    `https://ifsc.razorpay.com/${cleanCode}`,
    `https://api.techm.co.in/api/v1/ifsc/${cleanCode}`,
    `https://ifsc.bankapi.in/${cleanCode}`,
  ];

  let lastStatus = 404;
  for (const url of providers) {
    try {
      const resp = await fetch(url);
      if (resp.ok) {
        const raw = await resp.json();
        const normalized = normalizeToRazorpayFormat(raw, cleanCode);
        if (normalized && normalized.BANK && normalized.BANK !== "Unknown Bank") {
          return Response.json(normalized, { status: 200 });
        }
      } else {
        lastStatus = resp.status;
      }
    } catch {
      // Try next provider
    }
  }

  return Response.json(
    {
      error:
        "IFSC code was not found or is unregistered in any of our central databases. Please verify the branch suffix.",
    },
    { status: lastStatus === 200 ? 404 : lastStatus }
  );
}
