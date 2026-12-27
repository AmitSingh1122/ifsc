export interface BankOption {
  code: string;
  name: string;
  popular: boolean;
  logoColor: string;
}

export const POPULAR_BANKS: BankOption[] = [
  { code: "SBIN", name: "State Bank of India (SBI)", popular: true, logoColor: "bg-sky-500" },
  { code: "HDFC", name: "HDFC Bank", popular: true, logoColor: "bg-blue-900" },
  { code: "ICIC", name: "ICICI Bank", popular: true, logoColor: "bg-orange-600" },
  { code: "UTIB", name: "Axis Bank", popular: true, logoColor: "bg-purple-800" },
  { code: "PUNB", name: "Punjab National Bank (PNB)", popular: true, logoColor: "bg-red-700" },
  { code: "BARB", name: "Bank of Baroda (BOB)", popular: true, logoColor: "bg-orange-500" },
  { code: "CNRB", name: "Canara Bank", popular: true, logoColor: "bg-cyan-600" },
  { code: "UBIN", name: "Union Bank of India", popular: true, logoColor: "bg-red-600" },
  { code: "KKBK", name: "Kotak Mahindra Bank", popular: true, logoColor: "bg-red-500" },
  { code: "IDIB", name: "Indian Bank", popular: true, logoColor: "bg-indigo-700" },
  { code: "YESB", name: "Yes Bank", popular: false, logoColor: "bg-blue-600" },
  { code: "IBKL", name: "IDBI Bank", popular: false, logoColor: "bg-emerald-700" },
  { code: "INDB", name: "IndusInd Bank", popular: false, logoColor: "bg-amber-800" },
  { code: "IOBA", name: "Indian Overseas Bank", popular: false, logoColor: "bg-blue-800" },
  { code: "UCBA", name: "UCO Bank", popular: false, logoColor: "bg-blue-500" },
  { code: "MAHB", name: "Bank of Maharashtra", popular: false, logoColor: "bg-blue-900" },
  { code: "PSIB", name: "Punjab & Sind Bank", popular: false, logoColor: "bg-amber-600" },
  { code: "IDFB", name: "IDFC First Bank", popular: false, logoColor: "bg-rose-950" },
];

export const STATES_LIST = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal"
];

export interface ExampleQuery {
  text: string;
  label: string;
}

export const EXAMPLE_QUERIES: ExampleQuery[] = [
  { text: "SBI branch near Patna Junction, Bihar", label: "SBI Patna" },
  { text: "HDFC bank branch in Indiranagar, Bangalore", label: "HDFC Bangalore" },
  { text: "ICICI branch Hazratganj Lucknow Uttar Pradesh", label: "ICICI Lucknow" },
  { text: "Axis bank Connaught Place New Delhi branch", label: "Axis Delhi" },
  { text: "Punjab National Bank branch in Sector 62 Noida", label: "PNB Noida" },
  { text: "Bank of Baroda branch at Bandra West Mumbai", label: "BOB Mumbai" }
];

export interface FAQItem {
  id: string;
  questionEn: string;
  questionHi: string;
  answerEn: string;
  answerHi: string;
}

export const FAQ_DATA: FAQItem[] = [
  {
    id: "faq-1",
    questionEn: "What is an IFSC Code?",
    questionHi: "IFSC कोड क्या होता है?",
    answerEn: "IFSC (Indian Financial System Code) is an 11-digit alphanumeric code assigned by the Reserve Bank of India (RBI) to uniquely identify bank branches participating in online fund transfer systems like NEFT, RTGS, and IMPS.",
    answerHi: "IFSC (भारतीय वित्तीय प्रणाली कोड) भारतीय रिजर्व बैंक (RBI) द्वारा दिया गया 11 अंकों का एक विशिष्ट कोड है जो ऑनलाइन फंड ट्रांसफर प्रणालियों (NEFT, RTGS, IMPS) में शामिल होने वाली बैंक शाखाओं की पहचान करता है।"
  },
  {
    id: "faq-2",
    questionEn: "How is an IFSC Code structured?",
    questionHi: "IFSC कोड की बनावट (Structure) कैसी होती है?",
    answerEn: "An IFSC has three parts: The first 4 characters represent the bank's name (e.g., 'SBIN'). The 5th character is always a zero ('0'), reserved for future use. The last 6 characters uniquely identify the specific bank branch.",
    answerHi: "IFSC के तीन हिस्से होते हैं: पहले 4 अक्षर बैंक के नाम को दर्शाते हैं (जैसे 'SBIN')। 5वां अक्षर हमेशा शून्य ('0') होता है, जो भविष्य के उपयोग के लिए आरक्षित है। अंतिम 6 अक्षर बैंक शाखा (branch) को विशिष्ट रूप से दर्शाते हैं।"
  },
  {
    id: "faq-3",
    questionEn: "Is IFSC code case-sensitive?",
    questionHi: "क्या IFSC कोड संवेदनशील (Case-sensitive) होता है?",
    answerEn: "IFSC codes are case-insensitive, but they are conventionally written in UPPERCASE. In our portal, we automatically convert all inputs to uppercase for direct lookup.",
    answerHi: "IFSC कोड आमतौर पर बड़े अक्षरों (UPPERCASE) में लिखे जाते हैं, हालांकि वे संवेदनशील नहीं होते। हमारे पोर्टल पर, आपकी सुविधा के लिए हम सभी इनपुट को स्वचालित रूप से बड़े अक्षरों में बदल देते हैं।"
  },
  {
    id: "faq-4",
    questionEn: "What happens if I transfer money to the wrong IFSC?",
    questionHi: "गलत IFSC कोड दर्ज करने पर क्या होता है?",
    answerEn: "If the IFSC corresponds to another branch of the same bank, the payment might go through if the account number matches there. If it's an invalid code, the transaction will fail and the money will be credited back. Always verify IFSC before wire transfers.",
    answerHi: "यदि दर्ज किया गया IFSC उसी बैंक की दूसरी शाखा का है और खाता संख्या मेल खाती है, तो पेमेंट ट्रांसफर हो सकती है। अगर कोड अमान्य है, तो ट्रांजेक्शन फेल हो जाएगी और पैसा वापस मिल जाएगा। पैसा भेजने से पहले हमेशा IFSC जरूर जांच लें।"
  }
];
