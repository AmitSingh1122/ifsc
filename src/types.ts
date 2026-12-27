export interface IfscDetails {
  BANK: string;
  BRANCH: string;
  CENTRE?: string;
  DISTRICT: string;
  STATE: string;
  ADDRESS: string;
  CONTACT?: string;
  CITY: string;
  IFSC: string;
  UPI?: boolean;
  NEFT?: boolean;
  RTGS?: boolean;
  IMPS?: boolean;
  MICR?: string;
  SWIFT?: string;
}

export interface AISearchResult {
  success: boolean;
  ifsc: string;
  bank: string;
  branch: string;
  address: string;
  city: string;
  district: string;
  state: string;
  contact: string;
  upi: boolean;
  neft: boolean;
  rtgs: boolean;
  imps: boolean;
  explanation: string;
}

export interface SavedIfsc {
  id: string;
  ifsc: string;
  bank: string;
  branch: string;
  savedAt: string;
}
