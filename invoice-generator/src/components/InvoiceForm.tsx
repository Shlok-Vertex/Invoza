import React, { useState, useEffect } from 'react';
import { Invoice, InvoiceItem, CompanyInfo, ClientInfo, CURRENCIES, THEMES, ThemePreset } from '../types';
import { generateId, generateInvoiceNumber, getRelativeDateString } from '../utils';
import { 
  Plus, Trash2, ArrowLeft, Save, Sparkles, AlertCircle,
  HelpCircle, CircleCheck, Info, CreditCard, ChevronDown
} from 'lucide-react';

interface InvoiceFormProps {
  initialInvoice?: Invoice | null;
  onSave: (invoice: Invoice) => void;
  onCancel: () => void;
}

export default function InvoiceForm({ initialInvoice, onSave, onCancel }: InvoiceFormProps) {
  // Set up local state for the draft invoice
  const [invoice, setInvoice] = useState<Invoice>(() => {
    if (initialInvoice) {
      return { ...initialInvoice };
    }
    // Return standard empty billing skeleton
    return {
      id: generateId(),
      invoiceNumber: generateInvoiceNumber(),
      date: getRelativeDateString(0),
      dueDate: getRelativeDateString(30),
      status: 'draft',
      companyInfo: {
        name: '',
        email: '',
        phone: '',
        address: '',
        taxId: '',
        bankName: '',
        accountNo: '',
        routingNo: '',
        paymentDetails: '',
      },
      clientInfo: {
        name: '',
        email: '',
        phone: '',
        address: '',
        taxId: '',
      },
      items: [
        { id: generateId(), name: '', description: '', quantity: 1, rate: 0, taxRate: 0 }
      ],
      discount: 0,
      discountType: 'percentage',
      shipping: 0,
      notes: 'Thank you for your business!',
      paymentTerms: 'Payment due 30 days from date of issue.',
      currencyCode: 'USD',
      themeId: 'slate',
      signatureText: '',
      signatureStyle: 'signature-caveat',
    };
  });

  const [savingStatus, setSavingStatus] = useState<'idle' | 'saved'>('idle');

  // Load last saved Company Info to save time for recurring invoices
  useEffect(() => {
    if (!initialInvoice) {
      const storedCompany = localStorage.getItem('invoice_generator_last_company');
      if (storedCompany) {
        try {
          const companyInfoObj = JSON.parse(storedCompany);
          setInvoice((prev) => ({
            ...prev,
            companyInfo: { ...prev.companyInfo, ...companyInfoObj },
          }));
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [initialInvoice]);

  // Handler to update deep top-level fields
  const updateInvoiceField = (field: keyof Invoice, value: any) => {
    setInvoice((prev) => ({ ...prev, [field]: value }));
  };

  // Safe handler to update company fields
  const updateCompanyField = (companyField: keyof CompanyInfo, value: string) => {
    setInvoice((prev) => {
      const updatedCompany = { ...prev.companyInfo, [companyField]: value };
      // Keep cached in local storage for upcoming edits
      if (!initialInvoice) {
        localStorage.setItem('invoice_generator_last_company', JSON.stringify(updatedCompany));
      }
      return {
        ...prev,
        companyInfo: updatedCompany,
      };
    });
  };

  // Safe handler to update client fields
  const updateClientField = (clientField: keyof ClientInfo, value: string) => {
    setInvoice((prev) => ({
      ...prev,
      clientInfo: { ...prev.clientInfo, [clientField]: value },
    }));
  };

  // Handler for item modifications
  const handleItemChange = (itemId: string, itemField: keyof InvoiceItem, value: any) => {
    setInvoice((prev) => {
      const updatedItems = prev.items.map((item) => {
        if (item.id === itemId) {
          // Coerce numbers
          let finalVal = value;
          if (itemField === 'quantity' || itemField === 'rate' || itemField === 'taxRate') {
            finalVal = value === '' ? '' : parseFloat(value);
          }
          return { ...item, [itemField]: finalVal };
        }
        return item;
      });
      return { ...prev, items: updatedItems };
    });
  };

  // Add new item row
  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      id: generateId(),
      name: '',
      description: '',
      quantity: 1,
      rate: 0,
      taxRate: 0,
    };
    setInvoice((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  // Remove specific item row
  const handleRemoveItem = (itemId: string) => {
    setInvoice((prev) => {
      // Keep at least one empty item row
      const filtered = prev.items.filter((item) => item.id !== itemId);
      return {
        ...prev,
        items: filtered.length > 0 ? filtered : [{ id: generateId(), name: '', description: '', quantity: 1, rate: 0, taxRate: 0 }],
      };
    });
  };

  // Form submit wrapper
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice.clientInfo.name.trim()) {
      alert("Please provide at least a Client Name.");
      return;
    }
    // Clean up numerical blanks
    const cleanItems = invoice.items.map(item => ({
      ...item,
      quantity: typeof item.quantity === 'number' && !isNaN(item.quantity) ? item.quantity : 0,
      rate: typeof item.rate === 'number' && !isNaN(item.rate) ? item.rate : 0,
      taxRate: typeof item.taxRate === 'number' && !isNaN(item.taxRate) ? item.taxRate : 0,
    }));

    const finalInvoice: Invoice = {
      ...invoice,
      items: cleanItems,
      discount: typeof invoice.discount === 'number' && !isNaN(invoice.discount) ? invoice.discount : 0,
      shipping: typeof invoice.shipping === 'number' && !isNaN(invoice.shipping) ? invoice.shipping : 0,
    };

    onSave(finalInvoice);
    setSavingStatus('saved');
    setTimeout(() => {
      setSavingStatus('idle');
    }, 1500);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-8" id="invoice-builder-form">
      
      {/* Upper Navigation Row */}
      <div className="flex items-center justify-between border-b border-zinc-100 pb-5" id="form-nav">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-1 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900 font-sans">
              {initialInvoice ? 'Edit Statement' : 'New Invoice Statement'}
            </h2>
            <p className="text-xs text-zinc-500">Configure parameters, issue dates, itemized fees, and custom styling presets.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-all duration-200 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Invoice</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="form-grid">
        
        {/* Left 2 Columns: Structured Details Form */}
        <div className="lg:col-span-2 space-y-6" id="form-left-col">
          
          {/* Card 1: My Brand / Sender Details */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <h3 className="font-semibold text-zinc-900 font-sans text-sm">1. Issuer / Business Profile (From)</h3>
              </div>
              <span className="text-[10px] text-indigo-600 font-bold uppercase bg-indigo-50 px-2 py-0.5 rounded">Auto-Saved</span>
            </div>
            
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Company / Legal Name *</label>
                <input
                  type="text"
                  required
                  value={invoice.companyInfo.name}
                  onChange={(e) => updateCompanyField('name', e.target.value)}
                  placeholder="e.g. Acme Agency LLC or Your Full Name"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Business E-mail Address</label>
                <input
                  type="email"
                  value={invoice.companyInfo.email}
                  onChange={(e) => updateCompanyField('email', e.target.value)}
                  placeholder="name@business.com"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={invoice.companyInfo.phone}
                  onChange={(e) => updateCompanyField('phone', e.target.value)}
                  placeholder="+1 (555) 012-3456"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Physical Mailing Address</label>
                <textarea
                  rows={2}
                  value={invoice.companyInfo.address}
                  onChange={(e) => updateCompanyField('address', e.target.value)}
                  placeholder="Street details, PO Box, Suite, City, ZIP, Country"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Tax Registration / EIN / VAT ID</label>
                <input
                  type="text"
                  value={invoice.companyInfo.taxId}
                  onChange={(e) => updateCompanyField('taxId', e.target.value)}
                  placeholder="e.g. VAT EU12345678 or US-882091"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Client / Billed Party Details */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <h3 className="font-semibold text-zinc-900 font-sans text-sm">2. Client / Billed-to Profile (To)</h3>
            </div>
            
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Client Business / Client Name *</label>
                <input
                  type="text"
                  required
                  value={invoice.clientInfo.name}
                  onChange={(e) => updateClientField('name', e.target.value)}
                  placeholder="e.g. Acme Laboratories or Jane Smith"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Recipient Business E-mail</label>
                <input
                  type="email"
                  value={invoice.clientInfo.email}
                  onChange={(e) => updateClientField('email', e.target.value)}
                  placeholder="finance@clientcompany.com"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Recipient Phone</label>
                <input
                  type="text"
                  value={invoice.clientInfo.phone}
                  onChange={(e) => updateClientField('phone', e.target.value)}
                  placeholder="e.g. +1 (555) 992-0032"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Recipient Office / Mailing Address</label>
                <textarea
                  rows={2}
                  value={invoice.clientInfo.address}
                  onChange={(e) => updateClientField('address', e.target.value)}
                  placeholder="Street details, PO Box, Suite, City, ZIP, Country"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Client VAT ID / Tax code</label>
                <input
                  type="text"
                  value={invoice.clientInfo.taxId}
                  onChange={(e) => updateClientField('taxId', e.target.value)}
                  placeholder="e.g. VAT EU990022"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Line Items Editor */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden" id="items-editor">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h3 className="font-semibold text-zinc-900 font-sans text-sm">3. Line Items & Service Schedule</h3>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-md transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="hidden md:grid md:grid-cols-12 gap-3 text-xs font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-100 pb-2">
                <div className="col-span-5">Item / Service Details</div>
                <div className="col-span-2 text-right">Quantity</div>
                <div className="col-span-2 text-right">Unit Rate</div>
                <div className="col-span-2 text-right">Tax (%)</div>
                <div className="col-span-1 text-center">Delete</div>
              </div>

              <div id="itemized-lines" className="space-y-4">
                {invoice.items.map((item, idx) => (
                  <div 
                    key={item.id} 
                    className="p-4 md:p-0 border border-zinc-100 md:border-transparent rounded-xl bg-zinc-50/50 md:bg-transparent grid grid-cols-1 md:grid-cols-12 gap-3 items-start relative group"
                    id={`row-${item.id}`}
                  >
                    {/* Details: Name and Description */}
                    <div className="col-span-1 md:col-span-5 space-y-2">
                      <input
                        type="text"
                        required
                        value={item.name}
                        onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                        placeholder="Item / Task Name"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-md placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-semibold"
                      />
                      <textarea
                        rows={1}
                        value={item.description}
                        onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                        placeholder="Task details or specific line notes"
                        className="w-full px-3 py-1 text-xs bg-white border border-zinc-200 rounded-md placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-zinc-505"
                      />
                    </div>

                    {/* Quantity */}
                    <div className="col-span-1 md:col-span-2">
                      <label className="block md:hidden text-[10px] uppercase font-bold text-zinc-400 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={item.quantity === 0 && item.rate === 0 ? '' : item.quantity}
                        onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                        placeholder="1"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-md focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-right font-mono"
                      />
                    </div>

                    {/* Unit Rate */}
                    <div className="col-span-1 md:col-span-2">
                      <label className="block md:hidden text-[10px] uppercase font-bold text-zinc-400 mb-1">Rate</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={item.rate === 0 && item.quantity === 1 ? '' : item.rate}
                        onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)}
                        placeholder="0.00"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-md focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-right font-mono"
                      />
                    </div>

                    {/* Tax Rate */}
                    <div className="col-span-1 md:col-span-2">
                      <label className="block md:hidden text-[10px] uppercase font-bold text-zinc-400 mb-1">Tax (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        value={item.taxRate}
                        onChange={(e) => handleItemChange(item.id, 'taxRate', e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-md focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-right font-mono text-zinc-600"
                      />
                    </div>

                    {/* Delete action */}
                    <div className="col-span-1 md:col-span-1 text-center flex items-center justify-center pt-2 md:pt-1.5">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1 px-2 md:px-1 hover:bg-rose-50 hover:text-rose-600 border border-transparent md:border-transparent rounded-lg transition text-zinc-400 flex items-center md:inline-flex"
                        title="Remove item row"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="md:hidden text-xs ml-1 font-bold">Remove Item Row</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-start">
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 focus:outline-hidden"
                >
                  <Plus className="w-4 h-4" />
                  <span>Insert another line item</span>
                </button>
              </div>
            </div>
          </div>

          {/* Card 4: Signature & Memo Block */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400" />
              <h3 className="font-semibold text-zinc-900 font-sans text-sm">4. Custom Notes & Signature Verification</h3>
            </div>
            
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Invoice Notes / Legal Disclaimer</label>
                <textarea
                  rows={3}
                  value={invoice.notes}
                  onChange={(e) => updateInvoiceField('notes', e.target.value)}
                  placeholder="Specify notes, e.g. thank you message or contract details..."
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Standard Payment / Bank Instructions</label>
                <textarea
                  rows={3}
                  value={invoice.companyInfo.paymentDetails}
                  onChange={(e) => updateCompanyField('paymentDetails', e.target.value)}
                  placeholder="e.g. Wire transfer routing, Stripe keys, Paypal links, or UPI ID..."
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Digital Signature */}
              <div className="md:col-span-2 border-t border-zinc-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Authorized Digital Signee (Name)</label>
                  <input
                    type="text"
                    value={invoice.signatureText || ''}
                    onChange={(e) => updateInvoiceField('signatureText', e.target.value)}
                    placeholder="Type name to sign, e.g. Aris Thorne"
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                  <span className="text-[10px] text-zinc-400 mt-1 block">Typing standardizes an elegant digital hand-signature on the final document PDF.</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Digital Signature Typography Style</label>
                  <div className="relative">
                    <select
                      value={invoice.signatureStyle || 'signature-caveat'}
                      onChange={(e) => updateInvoiceField('signatureStyle', e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 appearance-none cursor-pointer pr-10"
                    >
                      <option value="signature-caveat">Caveat Style (Casual Playful)</option>
                      <option value="signature-satisfy">Satisfy Style (Formal Script)</option>
                      <option value="signature-alex">Alex Brush Style (Luxury Calligraphy)</option>
                    </select>
                    <span className="absolute inset-y-0 right-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </div>
                  
                  {invoice.signatureText && (
                    <div className="mt-2.5 p-2 bg-zinc-50 rounded-lg border border-dashed border-zinc-250 flex items-center justify-center text-xl">
                      <span className={`
                        text-indigo-600 select-none
                        ${invoice.signatureStyle === 'signature-caveat' ? 'font-signature-caveat text-2xl font-bold' : ''}
                        ${invoice.signatureStyle === 'signature-satisfy' ? 'font-signature-satisfy text-xl' : ''}
                        ${invoice.signatureStyle === 'signature-alex' ? 'font-signature-alex text-3xl' : ''}
                      `}>
                        {invoice.signatureText}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Column: Meta Settings, Color Preset & Ledger */}
        <div className="space-y-6" id="form-right-col">
          
          {/* Card: Invoice Code, Dates & Currency */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-zinc-800" />
              <h3 className="font-semibold text-zinc-900 font-sans text-sm">Statement Ledger Meta</h3>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Invoice Statement Code *</label>
                <input
                  type="text"
                  required
                  value={invoice.invoiceNumber}
                  onChange={(e) => updateInvoiceField('invoiceNumber', e.target.value)}
                  placeholder="e.g. INV-10294"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={invoice.date}
                    onChange={(e) => updateInvoiceField('date', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={invoice.dueDate}
                    onChange={(e) => updateInvoiceField('dueDate', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Billing Currency Code</label>
                <div className="relative">
                  <select
                    value={invoice.currencyCode}
                    onChange={(e) => updateInvoiceField('currencyCode', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 appearance-none cursor-pointer pr-10"
                  >
                    {CURRENCIES.map((cur) => (
                      <option key={cur.code} value={cur.code}>
                        {cur.code} ({cur.symbol}) - {cur.name}
                      </option>
                    ))}
                  </select>
                  <span className="absolute inset-y-0 right-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Payment / Credit Terms</label>
                <input
                  type="text"
                  value={invoice.paymentTerms}
                  onChange={(e) => updateInvoiceField('paymentTerms', e.target.value)}
                  placeholder="e.g. Net 30, Due on Receipt"
                  className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Document Status</label>
                <div className="relative">
                  <select
                    value={invoice.status}
                    onChange={(e) => updateInvoiceField('status', e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 appearance-none cursor-pointer pr-10 capitalize font-bold text-zinc-700"
                  >
                    <option value="draft">Draft (Work-in-Progress)</option>
                    <option value="sent">Sent (Awaiting Payment)</option>
                    <option value="paid">Paid (Cleared Ledger)</option>
                    <option value="overdue">Overdue (Unsettled Grace)</option>
                  </select>
                  <span className="absolute inset-y-0 right-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Calculations Adjusters */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <h3 className="font-semibold text-zinc-900 font-sans text-sm">Taxes, Discounts & Shipping</h3>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Discount Type</label>
                  <div className="flex border border-zinc-200 rounded-lg overflow-hidden p-0.5 bg-zinc-50">
                    <button
                      type="button"
                      onClick={() => updateInvoiceField('discountType', 'percentage')}
                      className={`flex-1 text-center py-1 text-xs font-bold rounded-md transition ${
                        invoice.discountType === 'percentage'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                    >
                      Percentage (%)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateInvoiceField('discountType', 'flat')}
                      className={`flex-1 text-center py-1 text-xs font-bold rounded-md transition ${
                        invoice.discountType === 'flat'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                    >
                      Flat Amount
                    </button>
                  </div>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Discount Value</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={invoice.discount === 0 ? '' : invoice.discount}
                      onChange={(e) => updateInvoiceField('discount', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-right pr-9 font-mono"
                    />
                    <span className="absolute inset-y-0 right-3.5 flex items-center pr-1 pointer-events-none text-zinc-400 font-bold text-xs capitalize">
                      {invoice.discountType === 'percentage' ? '%' : invoice.currencyCode}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Shipping & Logistics Fee</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={invoice.shipping === 0 ? '' : invoice.shipping}
                    onChange={(e) => updateInvoiceField('shipping', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-right pr-12 font-mono"
                  />
                  <span className="absolute inset-y-0 right-3.5 flex items-center pr-1 pointer-events-none text-zinc-400 text-xs font-bold uppercase">
                    {invoice.currencyCode}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Color Styling Options */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              <h3 className="font-semibold text-zinc-900 font-sans text-sm">Visual Theme Palette</h3>
            </div>
            
            <div className="p-5 space-y-3">
              <p className="text-xs text-zinc-400 mb-2">Configure primary visual highlight, contrast values, and print borders.</p>
              
              <div className="grid grid-cols-1 gap-2" id="theme-selectors-grid">
                {THEMES.map((th) => {
                  const isSelected = invoice.themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => updateInvoiceField('themeId', th.id)}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                        isSelected 
                          ? 'border-indigo-600 ring-1 ring-indigo-500 bg-indigo-50/30' 
                          : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-3.5 h-3.5 rounded-full ${th.primaryColor.split(' ')[0]}`} />
                        <span className="text-xs font-semibold text-zinc-700">{th.name}</span>
                      </div>
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </form>
  );
}
