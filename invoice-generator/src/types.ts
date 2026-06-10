export interface InvoiceItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  rate: number;
  taxRate: number; // percentage, e.g. 10 for 10%
}

export interface CompanyInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  taxId?: string; // e.g. VAT, EIN
  bankName?: string;
  accountNo?: string;
  routingNo?: string;
  paymentDetails?: string;
}

export interface ClientInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  taxId?: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export type CurrencyType = {
  code: string;
  symbol: string;
  name: string;
  format: string;
};

export const CURRENCIES: CurrencyType[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', format: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', format: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', format: 'en-GB' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', format: 'ja-JP' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', format: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', format: 'en-AU' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', format: 'en-IN' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', format: 'de-CH' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', format: 'en-SG' },
];

export type ThemePreset = 'minimalist' | 'slate' | 'emerald' | 'crimson' | 'indigo';

export interface InvoiceTheme {
  id: ThemePreset;
  name: string;
  primaryColor: string;
  textColor: string;
  accentBg: string;
  borderColor: string;
}

export const THEMES: InvoiceTheme[] = [
  {
    id: 'minimalist',
    name: 'Minimalist Black',
    primaryColor: 'bg-zinc-900 text-white hover:bg-zinc-800',
    textColor: 'text-zinc-900',
    accentBg: 'bg-zinc-50',
    borderColor: 'border-zinc-200',
  },
  {
    id: 'slate',
    name: 'Slate Professional',
    primaryColor: 'bg-slate-700 text-white hover:bg-slate-600',
    textColor: 'text-slate-700',
    accentBg: 'bg-slate-50',
    borderColor: 'border-slate-200',
  },
  {
    id: 'emerald',
    name: 'Emerald Green',
    primaryColor: 'bg-emerald-700 text-white hover:bg-emerald-600',
    textColor: 'text-emerald-700',
    accentBg: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
  },
  {
    id: 'crimson',
    name: 'Crimson Rose',
    primaryColor: 'bg-rose-700 text-white hover:bg-rose-600',
    textColor: 'text-rose-700',
    accentBg: 'bg-rose-50',
    borderColor: 'border-rose-200',
  },
  {
    id: 'indigo',
    name: 'Indigo Creative',
    primaryColor: 'bg-indigo-700 text-white hover:bg-indigo-600',
    textColor: 'text-indigo-700',
    accentBg: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
  },
];

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  status: InvoiceStatus;
  companyInfo: CompanyInfo;
  clientInfo: ClientInfo;
  items: InvoiceItem[];
  discount: number;
  discountType: 'percentage' | 'flat';
  shipping: number;
  notes: string;
  paymentTerms: string;
  currencyCode: string;
  themeId: ThemePreset;
  signatureText?: string;
  signatureStyle?: string; // name of handwriting font style
}
