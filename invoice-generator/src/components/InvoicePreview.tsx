import React, { useMemo } from 'react';
import { Invoice, THEMES, InvoiceStatus } from '../types';
import { calculateInvoice, formatCurrency } from '../utils';
import { 
  Printer, ArrowLeft, FileEdit, CheckCircle2, Clock, 
  AlertTriangle, Copy, Banknote, ReceiptText, ShieldAlert,
  Download, FileJson
} from 'lucide-react';

interface InvoicePreviewProps {
  invoice: Invoice;
  onBack: () => void;
  onEdit: (invoiceId: string) => void;
  onClone: (invoiceId: string) => void;
  onUpdateStatus: (invoiceId: string, status: InvoiceStatus) => void;
}

export default function InvoicePreview({
  invoice,
  onBack,
  onEdit,
  onClone,
  onUpdateStatus
}: InvoicePreviewProps) {
  // Compute prices dynamically
  const { subtotal, totalTax, discountAmount, total, itemsWithTotals } = useMemo(() => {
    return calculateInvoice(invoice);
  }, [invoice]);

  // Load selected theme details
  const currentTheme = useMemo(() => {
    return THEMES.find((t) => t.id === invoice.themeId) || THEMES[0];
  }, [invoice.themeId]);

  // Status mapping
  const statusConfig = {
    paid: {
      color: 'bg-emerald-500 text-white border-emerald-600',
      text: 'PAID & SETTLED',
      labelColor: 'text-emerald-700',
      icon: <CheckCircle2 className="w-5 h-5" />
    },
    sent: {
      color: 'bg-indigo-600 text-white border-indigo-700',
      text: 'OUTSTANDING / SENT',
      labelColor: 'text-indigo-700',
      icon: <Clock className="w-5 h-5" />
    },
    overdue: {
      color: 'bg-rose-600 text-white border-rose-700',
      text: 'OVERDUE NOTICE',
      labelColor: 'text-rose-700',
      icon: <ShieldAlert className="w-5 h-5" />
    },
    draft: {
      color: 'bg-zinc-500 text-white border-zinc-650',
      text: 'DRAFT ESTIMATE',
      labelColor: 'text-zinc-600',
      icon: <ReceiptText className="w-5 h-5" />
    }
  };

  const currentStatus = statusConfig[invoice.status] || statusConfig.draft;

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Download beautifully styled portable HTML invoice offline client copy
  const handleDownloadHTML = () => {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice Statement - ${invoice.invoiceNumber}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;550;600;700;800&family=JetBrains+Mono:wght@400;550;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', system-ui, -apple-system, sans-serif; }
    .mono { font-family: 'JetBrains Mono', monospace; }
  </style>
</head>
<body class="bg-zinc-100 text-zinc-900 p-4 sm:p-10 min-h-screen">
  <div class="max-w-4xl mx-auto bg-white p-8 md:p-12 border border-zinc-200 rounded-2xl shadow-xl space-y-8">
    
    <div class="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-zinc-100 pb-8">
      <div class="space-y-2">
        <h1 class="text-2xl font-extrabold tracking-tight text-zinc-900">${invoice.companyInfo.name || 'Company Name'}</h1>
        <p class="text-xs uppercase tracking-widest font-extrabold text-zinc-400">Digital Account Invoice</p>
        <p class="text-xs text-zinc-500 whitespace-pre-line leading-relaxed mt-2">${invoice.companyInfo.address || ''}</p>
        ${invoice.companyInfo.phone ? `<p class="text-xs text-zinc-500">Tel: ${invoice.companyInfo.phone}</p>` : ''}
        ${invoice.companyInfo.email ? `<p class="text-xs text-zinc-500">E-mail: ${invoice.companyInfo.email}</p>` : ''}
      </div>
      
      <div class="text-left sm:text-right space-y-3">
        <span class="inline-flex items-center px-3 py-1 text-xs font-bold font-mono tracking-wider rounded uppercase bg-indigo-600 text-white">
          ${invoice.status}
        </span>
        <h2 class="text-lg font-bold font-mono text-zinc-900">${invoice.invoiceNumber}</h2>
        <div class="text-xs text-zinc-500 space-y-1">
          <p>Issued Code: <span class="mono text-zinc-900">${invoice.date}</span></p>
          <p>Limit Term: <span class="text-zinc-900">${invoice.paymentTerms || 'Net 30'}</span></p>
          <p class="font-bold text-rose-600">Pay Due: <span class="mono">${invoice.dueDate}</span></p>
        </div>
      </div>
    </div>

    <div class="bg-zinc-50 border border-zinc-200 p-6 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-6">
      <div>
        <span class="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Billed Recipient / Client Party</span>
        <p class="font-extrabold text-sm mt-1 text-zinc-900">${invoice.clientInfo.name}</p>
        <p class="text-xs text-zinc-500 whitespace-pre-line leading-relaxed mt-1">${invoice.clientInfo.address || ''}</p>
        <p class="text-xs text-zinc-500 mt-1">${invoice.clientInfo.email || ''} ${invoice.clientInfo.phone || ''}</p>
      </div>
      <div class="flex flex-col justify-center sm:items-end">
        <span class="text-[9px] font-mono bg-zinc-200 text-zinc-700 px-2 py-1 rounded">OFFLINE SYSTEM STAMP</span>
        <p class="text-[11px] text-zinc-400 mt-2 sm:text-right">This offline invoice was saved on progress for portable offline clearing.</p>
      </div>
    </div>

    <div>
      <table class="w-full text-left text-xs border-collapse">
        <thead>
          <tr class="border-b-2 border-zinc-200 text-[10px] font-bold uppercase text-zinc-400">
            <th class="py-3 pr-4">Description</th>
            <th class="py-3 px-3 text-right">Qty</th>
            <th class="py-3 px-3 text-right">Rate</th>
            <th class="py-3 pl-4 text-right">Total</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-150">
          ${itemsWithTotals.map(item => `
            <tr class="align-top">
              <td class="py-4 pr-10">
                <p class="font-bold text-zinc-900">${item.name || '(Untitled Item)'}</p>
                ${item.description ? `<p class="text-[11px] text-zinc-450 whitespace-pre-line leading-relaxed mt-1">${item.description}</p>` : ''}
              </td>
              <td class="py-4 px-3 text-right mono text-zinc-600">${item.quantity}</td>
              <td class="py-4 px-3 text-right mono text-zinc-600">${formatCurrency(item.rate, invoice.currencyCode)}</td>
              <td class="py-4 pl-4 text-right mono font-extrabold text-zinc-900">${formatCurrency(item.total, invoice.currencyCode)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-zinc-150">
      <div class="col-span-7 space-y-4">
        ${invoice.companyInfo.paymentDetails ? `
          <div class="bg-zinc-50 border border-zinc-200 p-4 rounded-lg">
            <span class="text-[9px] text-zinc-400 font-extrabold uppercase tracking-wider block mb-1">Remittance Instructions</span>
            <p class="text-xs text-zinc-600 whitespace-pre-line leading-relaxed">${invoice.companyInfo.paymentDetails}</p>
          </div>
        ` : ''}
        ${invoice.notes ? `<p class="text-xs text-zinc-400 italic font-medium">Remarks: ${invoice.notes}</p>` : ''}
      </div>
      
      <div class="col-span-1 md:col-span-5 text-right text-xs space-y-2">
        <div class="flex justify-between text-zinc-500 py-1 border-b border-zinc-100">
          <span>Subtotal:</span>
          <span class="mono font-semibold">${formatCurrency(subtotal, invoice.currencyCode)}</span>
        </div>
        ${totalTax > 0 ? `
          <div class="flex justify-between text-zinc-500 py-1 border-b border-zinc-100">
            <span>Tax sum:</span>
            <span class="mono font-semibold">${formatCurrency(totalTax, invoice.currencyCode)}</span>
          </div>
        ` : ''}
        ${discountAmount > 0 ? `
          <div class="flex justify-between text-emerald-600 font-bold py-1 border-b border-zinc-100">
            <span>Discount:</span>
            <span class="mono">-${formatCurrency(discountAmount, invoice.currencyCode)}</span>
          </div>
        ` : ''}
        ${invoice.shipping > 0 ? `
          <div class="flex justify-between text-zinc-500 py-1 border-b border-zinc-100">
            <span>Shipping:</span>
            <span class="mono font-semibold">${formatCurrency(invoice.shipping, invoice.currencyCode)}</span>
          </div>
        ` : ''}
        <div class="flex justify-between font-extrabold text-sm text-zinc-900 pt-3 mt-2">
          <span>GRAND TOTAL:</span>
          <span class="mono text-base font-extrabold text-indigo-700">${formatCurrency(total, invoice.currencyCode)}</span>
        </div>
      </div>
    </div>

    ${invoice.signatureText ? `
      <div class="border-t border-zinc-100 pt-8 mt-12 flex justify-end">
        <div class="text-right">
          <p class="text-xl text-indigo-650 font-bold italic select-none" style="font-family: Georgia, serif;">${invoice.signatureText}</p>
          <div class="w-32 border-t border-zinc-200 my-1 ml-auto"></div>
          <p class="text-[9px] uppercase font-bold text-zinc-400 tracking-wider">Authorized Endorsement</p>
        </div>
      </div>
    ` : ''}

  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice_${invoice.invoiceNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Download raw database structural JSON
  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(invoice, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Invoice_Record_${invoice.invoiceNumber}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6" id="invoice-preview-root">
      
      {/* Top Controls Action Bar - Hidden during system Print */}
      <div className="no-print bg-white border border-zinc-200 p-4 rounded-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4 select-none shadow-xs">
        
        {/* Navigation Return */}
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
            title="Go Back to Analytics"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-zinc-900 font-mono text-base">{invoice.invoiceNumber}</span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] uppercase font-bold rounded-full ${currentStatus.color}`}>
                {invoice.status}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">UID: {invoice.id} • Issued to {invoice.clientInfo.name}</p>
          </div>
        </div>

        {/* Action Controls Group */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Status Quick-Updater */}
          <div className="relative group/status-menu shrink-0">
            <button className="px-3 py-1.5 text-xs font-semibold text-zinc-700 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer">
              <span>Change Status</span>
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            </button>
            <div className="absolute right-0 top-full mt-1 hidden group-hover/status-menu:block bg-zinc-900 text-white rounded-lg shadow-xl p-1 z-35 border border-zinc-700 min-w-32 text-left">
              {(['draft', 'sent', 'paid', 'overdue'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => onUpdateStatus(invoice.id, st)}
                  className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-zinc-800 rounded-md transition capitalize font-semibold flex items-center justify-between"
                >
                  {st}
                  {invoice.status === st && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => onEdit(invoice.id)}
            className="px-3.5 py-1.5 text-xs font-semibold text-zinc-700 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg shadow-xs transition duration-200 flex items-center gap-1.5 cursor-pointer"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => onClone(invoice.id)}
            className="px-3.5 py-1.5 text-xs font-semibold text-zinc-700 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg shadow-xs transition duration-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Clone</span>
          </button>

          {/* Action 1: Download client offline interactive sheet (HTML) */}
          <button
            onClick={handleDownloadHTML}
            className="px-4 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-205 rounded-lg shadow-xs transition duration-200 flex items-center gap-1.5 cursor-pointer"
            title="Saves standalone beautifully styled offline invoice page"
          >
            <Download className="w-4 h-4" />
            <span>Download client HTML copy</span>
          </button>

          {/* Action 2: Download system backup payload (JSON) */}
          <button
            onClick={handleDownloadJSON}
            className="px-3 py-1.5 text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg shadow-xs transition duration-200 flex items-center gap-1.5 cursor-pointer text-left"
            title="Download full structural database JSON backup payload"
          >
            <FileJson className="w-4 h-4 text-zinc-505" />
            <span>Download JSON</span>
          </button>

          {/* Action 3: Launch Native Operating System print pipeline (can save as native vector PDF as well!) */}
          <button
            onClick={handlePrint}
            className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-xs transition duration-200 flex items-center gap-1.5 cursor-pointer"
            title="Saves instantly as vector PDF via system print menu"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF Copy</span>
          </button>

        </div>
      </div>

      {/* PDF Generation Quick Guide - Safe & Clean */}
      <div className="no-print bg-amber-50/70 border border-amber-200 p-3 rounded-lg flex items-center gap-3 text-amber-900 select-none text-xs">
        <div className="bg-amber-100 rounded-sm p-1">
          <svg className="w-4 h-4 text-amber-800" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
          </svg>
        </div>
        <div className="flex-1">
          <span className="font-semibold text-amber-950">PDF Export Guide:</span> When the print dialog opens, set <span className="font-semibold underline">Destination</span> to <span className="font-semibold">"Save as PDF"</span>. Ensure background graphics are enabled under "More settings" for perfect professional branding.
        </div>
      </div>

      {/* Invoice Document Centering Canvas */}
      <div className="flex justify-center p-0 md:p-4 bg-zinc-50/50 rounded-2xl border border-zinc-150 no-print">
        
        {/* Printable Document Sheet (Letter/A4 Look) */}
        <div 
          id="invoice-print-sheet"
          className="w-full max-w-[800px] bg-white text-zinc-900 p-8 md:p-12 shadow-md outline-1 outline-zinc-150 rounded-lg min-h-[1050px] flex flex-col justify-between"
        >
          {/* Main Area */}
          <div className="space-y-8">
            
            {/* Header Block: Logo & Reference */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b border-zinc-100 pb-8">
              
              {/* Brand Logo Initials / Business Name */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl font-bold flex items-center justify-center text-lg select-none uppercase shadow-xs ${currentTheme.primaryColor}`}>
                    {invoice.companyInfo.name ? invoice.companyInfo.name.charAt(0) : 'I'}
                  </div>
                  <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-zinc-900 font-sans leading-none">
                      {invoice.companyInfo.name || 'Your Company LLC'}
                    </h1>
                    <span className="text-[10px] tracking-wider uppercase font-extrabold text-zinc-400 mt-1 block">Commercial Invoice</span>
                  </div>
                </div>

                <div className="text-xs text-zinc-500 leading-relaxed font-sans max-w-sm">
                  {invoice.companyInfo.address && <p className="whitespace-pre-line">{invoice.companyInfo.address}</p>}
                  {invoice.companyInfo.phone && <p className="mt-1">Tel: {invoice.companyInfo.phone}</p>}
                  {invoice.companyInfo.email && <p>E-mail: {invoice.companyInfo.email}</p>}
                  {invoice.companyInfo.taxId && <p className="mt-1 bg-zinc-100 text-zinc-650 px-1.5 py-0.5 rounded inline-block font-mono text-[10px]">VAT ID: {invoice.companyInfo.taxId}</p>}
                </div>
              </div>

              {/* Reference ID and Dates Panel */}
              <div className="text-left md:text-right space-y-4 min-w-[200px]">
                
                {/* Visual Status Seal for printout */}
                <div className="inline-block md:block">
                  <div className={`inline-flex items-center gap-1 text-[11px] font-extrabold tracking-widest px-3 py-1 rounded-sm border ${currentTheme.borderColor} ${currentTheme.accentBg} ${currentTheme.textColor} font-mono`}>
                    {invoice.status === 'paid' ? 'DOCUMENT UNCONDITIONAL RELEASE' : 'PAYMENT DEMAND ENCLOSED REGISTERED'}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Statement Serial Code</span>
                  <p className="text-lg font-bold font-mono text-zinc-900 tracking-tight">{invoice.invoiceNumber}</p>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-sans md:justify-items-end justify-items-start pt-1">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-zinc-400 block md:text-right">Issued Date</span>
                    <span className="font-mono font-semibold md:text-right block">{invoice.date}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-zinc-400 block md:text-right">Term Limit</span>
                    <span className="font-semibold block text-zinc-650 md:text-right">{invoice.paymentTerms || 'Net 30'}</span>
                  </div>
                  <div className="col-span-2 mt-1 border-t border-zinc-100 pt-1.5">
                    <span className="text-[9px] uppercase font-extrabold text-rose-500 block md:text-right">Settlement Deadline</span>
                    <span className="font-mono font-bold text-rose-600 block md:text-right">{invoice.dueDate}</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Client Section & Payment Header */}
            <div className={`grid grid-cols-1 md:grid-cols-12 gap-6 p-6 rounded-xl border ${currentTheme.borderColor} ${currentTheme.accentBg}`}>
              
              {/* Billed To */}
              <div className="col-span-7 space-y-2 font-sans">
                <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-wider block">Billed Recipient / Client Party</span>
                <p className="font-extrabold text-sm text-zinc-900">{invoice.clientInfo.name || '(Business client name)'}</p>
                <div className="text-xs text-zinc-550 leading-relaxed max-w-sm whitespace-pre-line">
                  {invoice.clientInfo.address || 'Address detail pending.'}
                </div>
                {(invoice.clientInfo.email || invoice.clientInfo.phone) && (
                  <div className="text-xs text-zinc-500 space-y-0.5 pt-1">
                    {invoice.clientInfo.email && <p>Email: {invoice.clientInfo.email}</p>}
                    {invoice.clientInfo.phone && <p>Tel: {invoice.clientInfo.phone}</p>}
                  </div>
                )}
                {invoice.clientInfo.taxId && (
                  <p className="text-[10px] font-mono text-zinc-400 mt-2">VAT / Tax ID: {invoice.clientInfo.taxId}</p>
                )}
              </div>

              {/* Status Header Indicator */}
              <div className="col-span-5 md:border-l border-zinc-200 md:pl-6 flex flex-col justify-center space-y-3">
                <div className="flex items-center gap-2">
                  <span className={currentStatus.labelColor}>{currentStatus.icon}</span>
                  <span className={`text-xs font-bold tracking-wider font-sans ${currentStatus.labelColor}`}>{currentStatus.text}</span>
                </div>
                <div className="text-xs text-zinc-500">
                  {invoice.status === 'paid' ? (
                    <p>This statement has been fully processed and cleared. Thank you for your partnership with us.</p>
                  ) : invoice.status === 'overdue' ? (
                    <p className="text-rose-600 font-medium">This statement has exceeded its terms of contract. Direct immediate clearance requested.</p>
                  ) : (
                    <p>Payment should be finalized cleanly through the instructions specified on this sheet during contract limits.</p>
                  )}
                </div>
              </div>

            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <table className="w-full text-left font-sans text-xs border-collapse">
                <thead>
                  <tr className={`border-b-2 text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 ${currentTheme.borderColor}`}>
                    <th className="py-3 pr-4">Description of Works / Line Items</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    <th className="py-3 px-3 text-right">Rate</th>
                    <th className="py-3 px-3 text-right">Tax</th>
                    <th className="py-3 pl-4 text-right">Sum Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-150">
                  {itemsWithTotals.map((item, idx) => {
                    const hasDetail = !!item.description;
                    return (
                      <tr key={item.id} className="align-top group">
                        
                        {/* Title and Detail description */}
                        <td className="py-4 pr-4">
                          <p className="font-semibold text-zinc-900">{item.name || '(Untitled Task)'}</p>
                          {hasDetail && (
                            <p className="text-[11px] text-zinc-400 leading-relaxed mt-1 max-w-md whitespace-pre-line">{item.description}</p>
                          )}
                        </td>

                        {/* Qty */}
                        <td className="py-4 px-3 text-right font-mono font-medium text-zinc-650">
                          {item.quantity}
                        </td>

                        {/* Rate */}
                        <td className="py-4 px-3 text-right font-mono font-medium text-zinc-650">
                          {formatCurrency(item.rate, invoice.currencyCode)}
                        </td>

                        {/* Tax Rate */}
                        <td className="py-4 px-3 text-right font-mono text-zinc-400 text-[11px]">
                          {item.taxRate > 0 ? `${item.taxRate}%` : '0%'}
                        </td>

                        {/* Total Sum */}
                        <td className="py-4 pl-4 text-right font-bold text-zinc-900 font-mono">
                          {formatCurrency(item.total, invoice.currencyCode)}
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Invoicing Breakdown and Totals Section */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-zinc-150">
              
              {/* Payment Details Remittances on Left */}
              <div className="col-span-7 space-y-4">
                
                {/* Bank / Transfer Details */}
                {invoice.companyInfo.paymentDetails && (
                  <div className="space-y-1 bg-zinc-50 border border-zinc-200/60 p-4 rounded-lg">
                    <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <Banknote className="w-3.5 h-3.5" />
                      Remittance / Wire routing info
                    </span>
                    <p className="text-xs text-zinc-600 leading-relaxed whitespace-pre-line font-sans pt-1">
                      {invoice.companyInfo.paymentDetails}
                    </p>
                  </div>
                )}

                {/* Terms / Client notes block */}
                {invoice.notes && (
                  <div className="space-y-1">
                    <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider block">Additional Reference / Legal Remarks</span>
                    <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-line italic">
                      {invoice.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Aggregates Breakdown Block on Right */}
              <div className="col-span-5 space-y-2 text-xs font-sans">
                
                {/* Subtotal */}
                <div className="flex justify-between items-center text-zinc-500 py-1 border-b border-zinc-100">
                  <span>Subtotal</span>
                  <span className="font-mono font-semibold">{formatCurrency(subtotal, invoice.currencyCode)}</span>
                </div>

                {/* Taxes aggregate */}
                {totalTax > 0 && (
                  <div className="flex justify-between items-center text-zinc-500 py-1 border-b border-zinc-100">
                    <span>Tax Surcharge Sum</span>
                    <span className="font-mono font-semibold">{formatCurrency(totalTax, invoice.currencyCode)}</span>
                  </div>
                )}

                {/* Discount */}
                {discountAmount > 0 && (
                  <div className="flex justify-between items-center text-emerald-600 py-1 border-b border-zinc-100">
                    <span className="flex items-center gap-1.5 font-semibold">
                      Discount
                      {invoice.discountType === 'percentage' && <span className="bg-emerald-50 text-[10px] px-1 py-0.2 rounded font-normal">-{invoice.discount}%</span>}
                    </span>
                    <span className="font-mono font-bold">-{formatCurrency(discountAmount, invoice.currencyCode)}</span>
                  </div>
                )}

                {/* Shipping */}
                {invoice.shipping > 0 && (
                  <div className="flex justify-between items-center text-zinc-500 py-1 border-b border-zinc-100">
                    <span>Shipping fee</span>
                    <span className="font-mono font-semibold">{formatCurrency(invoice.shipping, invoice.currencyCode)}</span>
                  </div>
                )}

                {/* Grand Total */}
                <div className={`flex justify-between items-center p-3 rounded-lg border text-sm font-bold mt-3 ${currentTheme.borderColor} ${currentTheme.accentBg} ${currentTheme.textColor}`}>
                  <span className="uppercase tracking-wider font-extrabold">Statement Total</span>
                  <span className="font-mono text-base font-extrabold">
                    {formatCurrency(total, invoice.currencyCode)}
                  </span>
                </div>

              </div>

            </div>

          </div>

          {/* Footer area container with Signatures */}
          <div className="border-t border-zinc-100 pt-8 mt-12 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-sans text-zinc-400">
            <div>
              <p className="font-medium">Issued via Invoice Generator instance</p>
              <p className="text-[10px] mt-0.5">UID: {invoice.id} • Securify-verified statement digital stamp.</p>
            </div>

            {/* Signature Placement */}
            {invoice.signatureText ? (
              <div className="text-center sm:text-right min-w-[150px] space-y-1">
                <span className={`text-indigo-600 select-none block leading-none pb-1
                  ${invoice.signatureStyle === 'signature-caveat' ? 'font-signature-caveat text-3xl font-bold' : ''}
                  ${invoice.signatureStyle === 'signature-satisfy' ? 'font-signature-satisfy text-2xl' : ''}
                  ${invoice.signatureStyle === 'signature-alex' ? 'font-signature-alex text-4xl' : ''}
                `}>
                  {invoice.signatureText}
                </span>
                <div className="w-full border-t border-zinc-200 my-0.5" />
                <span className="text-[9px] uppercase font-bold text-zinc-400 tracking-wider">Authorized Endorsement</span>
              </div>
            ) : (
              <div className="h-10 shrink-0" />
            )}
          </div>

        </div>

      </div>

      {/* DEDICATED INVISIBLE-ON-SCREEN PRINT ONLY NODE */}
      {/* This guarantees print sizing/margins is pixel perfect to A4 paper and clean */}
      <div 
        id="invoice-print-section-hidden"
        className="hidden print:block w-full text-zinc-900 bg-white p-0"
      >
        <div className="space-y-8 flex flex-col justify-between h-[297mm]">
          <div className="space-y-8">
            {/* Header Block */}
            <div className="flex justify-between items-start pb-6 border-b border-zinc-250">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded font-bold flex items-center justify-center text-sm uppercase text-zinc-900 border border-zinc-900`}>
                    {invoice.companyInfo.name ? invoice.companyInfo.name.charAt(0) : 'I'}
                  </div>
                  <div>
                    <h1 className="text-lg font-bold tracking-tight text-zinc-950 font-sans">
                      {invoice.companyInfo.name || 'Your Company LLC'}
                    </h1>
                  </div>
                </div>
                <div className="text-[10px] text-zinc-600 leading-relaxed font-sans whitespace-pre-line">
                  {invoice.companyInfo.address}
                  {invoice.companyInfo.phone && `\nTel: ${invoice.companyInfo.phone}`}
                  {invoice.companyInfo.email && `\nE-mail: ${invoice.companyInfo.email}`}
                  {invoice.companyInfo.taxId && `\nVAT ID: ${invoice.companyInfo.taxId}`}
                </div>
              </div>

              {/* Meta */}
              <div className="text-right space-y-2">
                <p className="text-xs uppercase font-extrabold text-zinc-450 tracking-wider">Invoicing Statement</p>
                <p className="text-sm font-bold font-mono text-zinc-950">{invoice.invoiceNumber}</p>
                <div className="text-[10px] space-y-0.5">
                  <p><span className="text-zinc-400 uppercase font-bold">Issued Date:</span> {invoice.date}</p>
                  <p><span className="text-zinc-400 uppercase font-bold">Limit Term:</span> {invoice.paymentTerms}</p>
                  <p className="font-bold"><span className="text-rose-500 uppercase font-bold">Pay Due:</span> {invoice.dueDate}</p>
                </div>
              </div>
            </div>

            {/* Recipient info & Status Seal */}
            <div className="grid grid-cols-2 gap-4 p-4 rounded bg-zinc-50 border border-zinc-200">
              <div className="text-[10px] leading-relaxed">
                <span className="text-[9px] uppercase font-bold text-zinc-400 block mb-1">Billed Recipient Party</span>
                <p className="font-bold text-xs text-zinc-900">{invoice.clientInfo.name}</p>
                <p className="whitespace-pre-line">{invoice.clientInfo.address}</p>
                <p className="mt-1">{invoice.clientInfo.email} {invoice.clientInfo.phone}</p>
                {invoice.clientInfo.taxId && <p className="font-mono text-[9px] text-zinc-500">VAT / Tax ID: {invoice.clientInfo.taxId}</p>}
              </div>

              <div className="text-[10px] flex flex-col justify-center pl-4 border-l border-zinc-200 space-y-1">
                <p className="font-bold uppercase tracking-wider text-zinc-800">{invoice.status === 'paid' ? 'RELEASE: PAID IN FULL' : 'PAYMENT DUE NOTICE'}</p>
                <p className="text-zinc-500">
                  {invoice.status === 'paid' 
                    ? 'Thank you for your clearance. This statement serves as an unconditional billing proof.'
                    : 'Please routing-wire payments cleanly using the instructions featured on this sheet before the contractual deadline.'}
                </p>
              </div>
            </div>

            {/* Table */}
            <table className="w-full text-left text-[10px] border-collapse mt-4">
              <thead>
                <tr className="border-b border-zinc-400 text-[9px] font-bold uppercase text-zinc-500">
                  <th className="py-2 pr-4">Description of Works / Line Items</th>
                  <th className="py-2 text-right w-12">Qty</th>
                  <th className="py-2 text-right w-16">Rate</th>
                  <th className="py-2 text-right w-12">Tax</th>
                  <th className="py-2 text-right pr-1 w-20">Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {itemsWithTotals.map((item) => (
                  <tr key={item.id} className="align-top py-2.5">
                    <td className="py-2.5 pr-4">
                      <p className="font-semibold text-zinc-950">{item.name}</p>
                      {item.description && <p className="text-[9px] text-zinc-500 mt-0.5 leading-relaxed">{item.description}</p>}
                    </td>
                    <td className="py-2.5 text-right font-mono">{item.quantity}</td>
                    <td className="py-2.5 text-right font-mono">{formatCurrency(item.rate, invoice.currencyCode)}</td>
                    <td className="py-2.5 text-right font-mono">{item.taxRate > 0 ? `${item.taxRate}%` : '0%'}</td>
                    <td className="py-2.5 text-right font-mono font-semibold text-zinc-950">{formatCurrency(item.total, invoice.currencyCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Calculations Breakdown */}
            <div className="grid grid-cols-12 gap-4 mt-6 pt-4 border-t border-zinc-200">
              <div className="col-span-7 space-y-3 font-sans text-[9px]">
                {invoice.companyInfo.paymentDetails && (
                  <div className="p-2 border border-zinc-200 bg-zinc-50 rounded">
                    <p className="font-bold text-zinc-800 uppercase text-[8px] tracking-wide">Wire Instruction Details</p>
                    <p className="text-zinc-650 mt-0.5 whitespace-pre-line leading-relaxed">{invoice.companyInfo.paymentDetails}</p>
                  </div>
                )}
                {invoice.notes && (
                  <div>
                    <p className="font-semibold text-zinc-400 uppercase text-[8px]">Legal Disclaimer remarks</p>
                    <p className="text-zinc-400 italic mt-0.5 whitespace-pre-line leading-snug">{invoice.notes}</p>
                  </div>
                )}
              </div>

              <div className="col-span-5 text-[10px] space-y-1 text-right">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-mono">{formatCurrency(subtotal, invoice.currencyCode)}</span>
                </div>
                {totalTax > 0 && (
                  <div className="flex justify-between">
                    <span>Tax Surcharges:</span>
                    <span className="font-mono">{formatCurrency(totalTax, invoice.currencyCode)}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-zinc-700">
                    <span>Discount:</span>
                    <span className="font-mono">-{formatCurrency(discountAmount, invoice.currencyCode)}</span>
                  </div>
                )}
                {invoice.shipping > 0 && (
                  <div className="flex justify-between">
                    <span>Shipping fee:</span>
                    <span className="font-mono">{formatCurrency(invoice.shipping, invoice.currencyCode)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-xs border-t border-zinc-350 pt-1.5 mt-1.5 select-none">
                  <span>GRAND STATEMENT TOTAL:</span>
                  <span className="font-mono text-zinc-950">{formatCurrency(total, invoice.currencyCode)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer print sig */}
          <div className="border-t border-zinc-200 pt-4 flex justify-between items-center text-[9px] text-zinc-400">
            <p>Verified Statement Document • UID: {invoice.id}</p>
            {invoice.signatureText && (
              <div className="text-right">
                <span className={`text-zinc-800 select-none block leading-none pb-0.5
                  ${invoice.signatureStyle === 'signature-caveat' ? 'font-signature-caveat text-xl font-bold' : ''}
                  ${invoice.signatureStyle === 'signature-satisfy' ? 'font-signature-satisfy text-lg' : ''}
                  ${invoice.signatureStyle === 'signature-alex' ? 'font-signature-alex text-2xl' : ''}
                `}>
                  {invoice.signatureText}
                </span>
                <div className="w-24 border-t border-zinc-300 ml-auto my-0.5" />
                <p className="text-[7px] uppercase tracking-wider">Authorized Endorsement</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
