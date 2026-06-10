import { Invoice, CURRENCIES, InvoiceItem } from './types';

// Format currency amount based on selected currency code
export function formatCurrency(amount: number, currencyCode: string): string {
  const currencyObj = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat(currencyObj.format, {
      style: 'currency',
      currency: currencyCode,
    }).format(amount);
  } catch (error) {
    return `${currencyObj.symbol}${amount.toFixed(2)}`;
  }
}

// Complete calculation outputs for an Invoice
export interface InvoiceCalculations {
  subtotal: number;
  totalTax: number;
  discountAmount: number;
  total: number;
  itemsWithTotals: Array<InvoiceItem & { total: number; tax: number }>;
}

export function calculateInvoice(invoice: Invoice): InvoiceCalculations {
  let subtotal = 0;
  let totalTax = 0;

  const itemsWithTotals = invoice.items.map((item) => {
    const itemSubtotal = (item.quantity || 0) * (item.rate || 0);
    const itemTax = itemSubtotal * ((item.taxRate || 0) / 100);
    subtotal += itemSubtotal;
    totalTax += itemTax;
    return {
      ...item,
      total: itemSubtotal,
      tax: itemTax,
    };
  });

  // Calculate discount
  let discountAmount = 0;
  if (invoice.discountType === 'percentage') {
    discountAmount = subtotal * ((invoice.discount || 0) / 100);
  } else {
    discountAmount = invoice.discount || 0;
  }

  // Final Total
  const total = Math.max(0, subtotal + totalTax - discountAmount + (invoice.shipping || 0));

  return {
    subtotal,
    totalTax,
    discountAmount,
    total,
    itemsWithTotals,
  };
}

// Generate unique ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9).toUpperCase();
}

// Generate human-friendly serial number for Invoice
export function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(1000 + Math.random() * 9000);
  return `INV-${year}${month}-${random}`;
}

// Get standard date values as ISO strings
export function getRelativeDateString(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

// Sample invoice for demonstration and fallback
export const SAMPLE_INVOICE: Invoice = {
  id: 'DEMO-8092',
  invoiceNumber: 'INV-2606-8801',
  date: getRelativeDateString(0),
  dueDate: getRelativeDateString(14),
  status: 'sent',
  companyInfo: {
    name: 'Aether Design Studio Ltd.',
    email: 'billing@aetherdesign.io',
    phone: '+1 (555) 392-8091',
    address: '404 Grid Circle, Suite 700\nSan Francisco, CA 94103',
    taxId: 'US-882-990-112',
    bankName: 'Silicon Valley Trust',
    accountNo: '•••• •••• 9820',
    routingNo: '121100248',
    paymentDetails: 'ACH Transfer or Stripe Direct Payment accepted. Net-14 terms.',
  },
  clientInfo: {
    name: 'Acme Laboratories Inc.',
    email: 'finance@acmelabs.com',
    phone: '+1 (415) 880-2010',
    address: '101 Industrial Parkway, Building B\nSouth San Francisco, CA 94080',
    taxId: 'US-991-002-334',
  },
  items: [
    {
      id: 'item-1',
      name: 'Brand Identity Strategy & System',
      description: 'Comprehensive design sprint including brand positioning, complete logo mark, grid-systems, color harmony palettes, typography stack setup, and full 48-page brand guidelines document.',
      quantity: 1,
      rate: 4500.0,
      taxRate: 8.5,
    },
    {
      id: 'item-2',
      name: 'SaaS Platform Dashboard Design (Figma UI/UX)',
      description: 'High-fidelity design assets for 12 primary responsive screens including custom light/dark color tokens, dynamic interactive components, user analytics widgets, and verified typography styles.',
      quantity: 120,
      rate: 45.0,
      taxRate: 8.5,
    },
    {
      id: 'item-3',
      name: 'Tailwind CSS Development Engineering',
      description: 'Implementation of custom-branded web interfaces with pixel-perfect responsive layouts, standard performance auditing, and full micro-interaction motion support.',
      quantity: 25,
      rate: 75.0,
      taxRate: 0,
    },
  ],
  discount: 10,
  discountType: 'percentage',
  shipping: 120.0,
  notes: 'We sincerely appreciate your business! Please pay within 14 days of invoice receipt. Support at billing@aetherdesign.io.',
  paymentTerms: 'Payment due 14 days from date of issue.',
  currencyCode: 'USD',
  themeId: 'slate',
  signatureText: 'Aris Thorne',
  signatureStyle: 'signature-caveat',
};
