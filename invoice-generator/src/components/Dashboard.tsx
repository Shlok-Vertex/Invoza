import React, { useState, useMemo } from 'react';
import { Invoice, InvoiceStatus, CURRENCIES } from '../types';
import { calculateInvoice, formatCurrency, getRelativeDateString } from '../utils';
import { 
  Plus, Search, Trash2, Copy, FileEdit, CheckCircle, 
  Clock, AlertCircle, FileText, RotateCcw,
  ArrowUpRight, TrendingUp, BarChart3, CreditCard,
  Users, Landmark, Percent, Calendar
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  invoices: Invoice[];
  onSelectInvoice: (invoiceId: string) => void;
  onEditInvoice: (invoiceId: string) => void;
  onDeleteInvoice: (invoiceId: string) => void;
  onCloneInvoice: (invoiceId: string) => void;
  onUpdateStatus: (invoiceId: string, status: InvoiceStatus) => void;
  onCreateNew: () => void;
  onResetDemo: () => void;
}

export default function Dashboard({
  invoices,
  onSelectInvoice,
  onEditInvoice,
  onDeleteInvoice,
  onCloneInvoice,
  onUpdateStatus,
  onCreateNew,
  onResetDemo
}: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'ledger' | 'analytics'>('ledger');

  // Calculates stats across ALL invoices
  const stats = useMemo(() => {
    let totalPaid = 0;
    let totalOutstanding = 0;
    let totalDraft = 0;
    let totalInvoiceVolume = 0;

    invoices.forEach((inv) => {
      const { total } = calculateInvoice(inv);
      if (inv.status === 'paid') {
        totalPaid += total;
      } else if (inv.status === 'sent' || inv.status === 'overdue') {
        totalOutstanding += total;
      } else {
        totalDraft += total;
      }
      totalInvoiceVolume += total;
    });

    return {
      totalPaid,
      totalOutstanding,
      totalDraft,
      totalInvoiceVolume,
      count: invoices.length,
      paidCount: invoices.filter((i) => i.status === 'paid').length,
      outstandingCount: invoices.filter((i) => i.status === 'sent' || i.status === 'overdue').length,
      draftCount: invoices.filter((i) => i.status === 'draft').length,
    };
  }, [invoices]);

  // Compute advanced analytics metrics
  const analyticsData = useMemo(() => {
    const clientsMap: { 
      [key: string]: { name: string; email: string; billed: number; count: number; paidCount: number } 
    } = {};
    const monthlyMap: { 
      [key: string]: { billed: number; paid: number; outstanding: number } 
    } = {};

    invoices.forEach((inv) => {
      const { total } = calculateInvoice(inv);
      
      // Client segmentation
      const clientKey = (inv.clientInfo.email || inv.clientInfo.name || 'Anonymous client').trim().toLowerCase();
      if (!clientsMap[clientKey]) {
        clientsMap[clientKey] = {
          name: inv.clientInfo.name || 'Anonymous Client',
          email: inv.clientInfo.email || '--',
          billed: 0,
          count: 0,
          paidCount: 0
        };
      }
      clientsMap[clientKey].billed += total;
      clientsMap[clientKey].count += 1;
      if (inv.status === 'paid') {
        clientsMap[clientKey].paidCount += 1;
      }

      // Parse invoice month grouping (e.g. "Jun 2026")
      let monthKey = 'Pending';
      try {
        const dateObj = new Date(inv.date || getRelativeDateString(0));
        if (!isNaN(dateObj.getTime())) {
          const year = dateObj.getFullYear();
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          monthKey = `${monthNames[dateObj.getMonth()]} ${year}`;
        }
      } catch (e) {
        monthKey = 'Jun 2026';
      }

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { billed: 0, paid: 0, outstanding: 0 };
      }
      monthlyMap[monthKey].billed += total;
      if (inv.status === 'paid') {
        monthlyMap[monthKey].paid += total;
      } else if (inv.status === 'sent' || inv.status === 'overdue') {
        monthlyMap[monthKey].outstanding += total;
      }
    });

    // Sort clients leaderboard in descending order of total billings
    const sortedClients = Object.values(clientsMap).sort((a, b) => b.billed - a.billed).slice(0, 5);

    // Timeline array
    const monthlyTrend = Object.entries(monthlyMap).map(([month, data]) => ({
      month,
      ...data
    })).sort((a, b) => {
      // Sort months chronologically if possible
      const ad = new Date(a.month);
      const bd = new Date(b.month);
      if (isNaN(ad.getTime()) || isNaN(bd.getTime())) return 0;
      return ad.getTime() - bd.getTime();
    });

    const averageInvoiceVal = invoices.length > 0 ? (stats.totalInvoiceVolume / invoices.length) : 0;
    const paymentRateProgress = invoices.length > 0 ? (stats.paidCount / invoices.length) * 100 : 0;

    return {
      sortedClients,
      monthlyTrend,
      averageInvoiceVal,
      paymentRateProgress
    };
  }, [invoices, stats]);

  // Filter & Search logic for Statements Ledger
  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const clientMatch = invoice.clientInfo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          invoice.clientInfo.email.toLowerCase().includes(searchTerm.toLowerCase());
      const numberMatch = invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSearch = clientMatch || numberMatch;

      const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchTerm, statusFilter]);

  const getStatusBadgeClass = (status: InvoiceStatus) => {
    switch (status) {
      case 'paid':
        return 'bg-emerald-50 text-emerald-700 border-emerald-110 hover:bg-emerald-100';
      case 'sent':
        return 'bg-indigo-50 text-indigo-700 border-indigo-110 hover:bg-indigo-100';
      case 'overdue':
        return 'bg-rose-50 text-rose-700 border-rose-110 hover:bg-rose-100';
      case 'draft':
      default:
        return 'bg-zinc-50 text-zinc-650 border-zinc-150 hover:bg-zinc-100';
    }
  };

  const getStatusIcon = (status: InvoiceStatus) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-3.5 h-3.5 mr-1" />;
      case 'sent':
        return <ArrowUpRight className="w-3.5 h-3.5 mr-1" />;
      case 'overdue':
        return <AlertCircle className="w-3.5 h-3.5 mr-1" />;
      case 'draft':
      default:
        return <FileText className="w-3.5 h-3.5 mr-1" />;
    }
  };

  // Find maximum billed value for SVG chart scaling safely
  const maxTrendVal = useMemo(() => {
    const vals = analyticsData.monthlyTrend.map(t => t.billed);
    if (vals.length === 0) return 1000;
    const max = Math.max(...vals);
    return max > 0 ? max : 1000;
  }, [analyticsData.monthlyTrend]);

  return (
    <div className="space-y-6" id="dashboard-root">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4" id="dashboard-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans">Billing & Analytics Dashboard</h2>
          <p className="text-sm text-zinc-500 mt-1">Monitor real-time cash flow indexes, client statements, and commercial performance.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            id="btn-reset-demo"
            onClick={onResetDemo}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-zinc-600 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg shadow-xs transition-colors duration-200 cursor-pointer"
            title="Restore original demo invoices"
          >
            <RotateCcw className="w-4 h-4 text-zinc-400" />
            <span>Reset Demo</span>
          </button>
          
          <button
            id="btn-create-invoice-new"
            onClick={onCreateNew}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-all duration-200 cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* Advanced Quick Stats Cards with Stagger Animations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="stats-grid">
        
        {/* Card 1: Collected Revenues */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, delay: 0.05 }}
          className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-xs"
          id="stat-paid-card"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Collected Income</span>
            <span className="bg-emerald-50 text-emerald-800 text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border border-emerald-100 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              {stats.paidCount} cleared
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-zinc-950">
              {formatCurrency(stats.totalPaid, 'USD')}
            </span>
            <span className="text-xs text-zinc-500 font-medium font-mono">USD</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">Aggregate total received from client clearings.</p>
        </motion.div>

        {/* Card 2: Outstanding Receivables */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, delay: 0.1 }}
          className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-xs"
          id="stat-outstanding-card"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Awaiting Clearing</span>
            <span className="bg-amber-50 text-amber-800 text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border border-amber-100 flex items-center gap-0.5">
              <Clock className="w-3 h-3" />
              {stats.outstandingCount} active
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-amber-600">
              {formatCurrency(stats.totalOutstanding, 'USD')}
            </span>
            <span className="text-xs text-zinc-500 font-medium font-mono">USD</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">Accrued credit awaiting payment approval.</p>
        </motion.div>

        {/* Card 3: Average Statement Value */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, delay: 0.15 }}
          className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-xs"
          id="stat-avg-card"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Average Deal Contract</span>
            <span className="bg-indigo-50 text-indigo-800 text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border border-indigo-100 flex items-center gap-0.5">
              <Landmark className="w-3.5 h-3.5" />
              Contract Size
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-zinc-800 animate-pulse">
              {formatCurrency(analyticsData.averageInvoiceVal, 'USD')}
            </span>
            <span className="text-xs text-zinc-500 font-medium font-mono">USD</span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-2">Average value of invoices created by this account.</p>
        </motion.div>

        {/* Card 4: Total Billed Volume */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, delay: 0.2 }}
          className="bg-indigo-950 border border-indigo-900 p-5 rounded-2xl shadow-md text-white"
          id="stat-volume-card"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Gross Billing Pool</span>
            <span className="bg-indigo-900 text-indigo-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-indigo-800 uppercase">
              {stats.count} total
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-white">
              {formatCurrency(stats.totalInvoiceVolume, 'USD')}
            </span>
            <span className="text-xs text-indigo-300 font-medium font-mono">USD</span>
          </div>
          <p className="text-[11px] text-indigo-200 mt-2">Summary volume recorded in user instance partition.</p>
        </motion.div>
      </div>

      {/* Modern High-Fidelity Tab Selector */}
      <div className="flex border-b border-zinc-200 bg-zinc-50/50 p-1.5 rounded-xl border mt-6" id="dashboard-view-tabs">
        <button
          onClick={() => setActiveTab('ledger')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            activeTab === 'ledger'
              ? 'bg-zinc-900 text-white shadow-md'
              : 'text-zinc-500 hover:text-zinc-900 hover:bg-white'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Statement Ledger Register ({filteredInvoices.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-zinc-900 text-white shadow-md'
              : 'text-zinc-500 hover:text-zinc-900 hover:bg-white'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          <span>Business Analytics CRM</span>
        </button>
      </div>

      {/* Conditionally Render: LEDGER REGISTER TAB vs BUSINESS ANALYTICS CRM TAB */}
      {activeTab === 'ledger' ? (
        <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden" id="invoice-registry">
          
          {/* Table Filters Header */}
          <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex flex-col md:flex-row md:items-center md:justify-between gap-4" id="registry-filters">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold text-zinc-900 font-sans">Statement List Ledger</h3>
              <span className="bg-zinc-200 text-zinc-700 text-xs px-2 py-0.5 rounded-md font-mono font-bold">
                {filteredInvoices.length} entries
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Search Input */}
              <div className="relative flex-1 sm:w-64">
                <span className="absolute inset-y-0 left-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  id="search-registry-input"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search code/client party..."
                  className="w-full pl-9 pr-4 py-1.5 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* Status Tabs Filter */}
              <div className="flex border border-zinc-200 rounded-lg bg-white overflow-hidden p-0.5 shrink-0" id="filter-tabs">
                {(['all', 'paid', 'sent', 'overdue', 'draft'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer capitalize ${
                      statusFilter === tab
                        ? 'bg-zinc-900 text-white shadow-xs'
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Invoice Listing Table */}
          <div className="overflow-x-auto" id="table-container">
            {filteredInvoices.length > 0 ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 tracking-wider uppercase bg-zinc-50/50">
                    <th className="px-6 py-3.5">Invoice Code</th>
                    <th className="px-6 py-3.5">Issued To</th>
                    <th className="px-6 py-3.5">Dates</th>
                    <th className="px-6 py-3.5 leading-none">Status</th>
                    <th className="px-6 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5 text-center">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filteredInvoices.map((invoice) => {
                    const { total } = calculateInvoice(invoice);
                    return (
                      <tr 
                        key={invoice.id}
                        className="hover:bg-zinc-50/70 transition-colors group"
                        id={`invoice-row-${invoice.id}`}
                      >
                        {/* Invoice Code */}
                        <td className="px-6 py-4.5 font-medium whitespace-nowrap">
                          <div className="flex flex-col">
                            <button
                              onClick={() => onSelectInvoice(invoice.id)}
                              className="text-indigo-650 hover:text-indigo-850 font-bold font-mono tracking-tight text-left focus:outline-hidden hover:underline cursor-pointer"
                            >
                              {invoice.invoiceNumber}
                            </button>
                            <span className="text-[11px] text-zinc-400 font-mono mt-0.5">UID: {invoice.id}</span>
                          </div>
                        </td>

                        {/* Issued To */}
                        <td className="px-6 py-4.5 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-semibold text-zinc-850">{invoice.clientInfo.name}</span>
                            <span className="text-xs text-zinc-400">{invoice.clientInfo.email || '--'}</span>
                          </div>
                        </td>

                        {/* Dates */}
                        <td className="px-6 py-4.5 whitespace-nowrap">
                          <div className="flex flex-col text-xs">
                            <span className="text-zinc-650 flex items-center gap-1.5">
                              <span className="text-[10px] uppercase font-bold text-zinc-400 w-8">Issued:</span>
                              <span className="font-mono">{invoice.date}</span>
                            </span>
                            <span className="text-zinc-650 flex items-center gap-1.5 mt-1">
                              <span className="text-[10px] uppercase font-bold text-zinc-400 w-8">Due:</span>
                              <span className="font-mono antialiased">{invoice.dueDate}</span>
                            </span>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <span className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full border shadow-xs leading-none capitalize transition-all ${getStatusBadgeClass(invoice.status)}`}>
                              {getStatusIcon(invoice.status)}
                              {invoice.status}
                            </span>
                          </div>
                        </td>

                        {/* Amount */}
                        <td className="px-6 py-4.5 text-right whitespace-nowrap font-medium">
                          <div className="flex flex-col items-end">
                            <span className="font-mono text-zinc-900 font-bold">
                              {formatCurrency(total, invoice.currencyCode)}
                            </span>
                            <span className="text-[10px] text-zinc-400 font-bold uppercase">{invoice.currencyCode}</span>
                          </div>
                        </td>

                        {/* Quick Actions */}
                        <td className="px-6 py-4.5 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Set status pop-up */}
                            <div className="relative group/toggle">
                              <button
                                id={`toggle-${invoice.id}`}
                                className="text-xs px-2 py-1 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-650 rounded-md font-semibold font-sans cursor-pointer transition"
                                title="Update billing status"
                              >
                                Set Status
                              </button>
                              <div className="absolute right-0 bottom-full mb-1.5 hidden group-hover/toggle:block bg-zinc-900 text-white rounded-lg shadow-xl p-1 z-35 border border-zinc-700 min-w-32 text-left">
                                <p className="text-[9px] uppercase font-bold text-zinc-450 px-2 py-1">Set status to:</p>
                                {(['draft', 'sent', 'paid', 'overdue'] as const).map((st) => (
                                  <button
                                    key={st}
                                    onClick={() => onUpdateStatus(invoice.id, st)}
                                    className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-zinc-800 rounded-md transition capitalize font-semibold flex items-center justify-between cursor-pointer"
                                  >
                                    {st}
                                    {invoice.status === st && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* View Button */}
                            <button
                              onClick={() => onSelectInvoice(invoice.id)}
                              className="p-1 text-zinc-650 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent rounded-lg transition cursor-pointer"
                              title="Interactive Preview"
                            >
                              <FileText className="w-4 h-4" />
                            </button>

                            {/* Edit Button */}
                            <button
                              onClick={() => onEditInvoice(invoice.id)}
                              className="p-1 text-zinc-650 hover:text-amber-600 hover:bg-amber-50 border border-transparent rounded-lg transition cursor-pointer"
                              title="Edit Invoice"
                            >
                              <FileEdit className="w-4 h-4" />
                            </button>

                            {/* Clone Button */}
                            <button
                              onClick={() => onCloneInvoice(invoice.id)}
                              className="p-1 text-zinc-650 hover:text-sky-600 hover:bg-sky-50 border border-transparent rounded-lg transition cursor-pointer"
                              title="Clone/Duplicate"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => onDeleteInvoice(invoice.id)}
                              className="p-1 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent rounded-lg transition cursor-pointer"
                              title="Delete Statement"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="text-center py-16 px-4" id="empty-state">
                <div className="w-12 h-12 rounded-lg bg-zinc-100 flex items-center justify-center mx-auto text-zinc-400 mb-4">
                  <FileText className="w-6 h-6" />
                </div>
                <h4 className="text-base font-semibold text-zinc-900 font-sans">No statements found</h4>
                <p className="text-sm text-zinc-400 mt-1 max-w-sm mx-auto">
                  No invoices correspond to search keyword "{searchTerm}" or status tab filter "{statusFilter}".
                </p>
                <button
                  onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}
                  className="mt-4 px-3.5 py-1.5 text-xs text-indigo-600 hover:bg-indigo-100 border border-indigo-200 rounded-md font-semibold transition cursor-pointer"
                >
                  Reset register filters
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CRM BUSINESS INSIGHTS TAB */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="insights-analytics-view">
          
          {/* Left Column: Interactive Cashflow Graph */}
          <div className="lg:col-span-12 xl:col-span-8 bg-white border border-zinc-200 p-6 rounded-2xl shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-zinc-900 flex items-center gap-2">
                  <TrendingUp className="w-4.5 h-4.5 text-emerald-505" />
                  <span>Gross Billings & Collections Trend</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">Interactive billing summary segmented chronologically by month.</p>
              </div>
              
              <div className="flex items-center gap-4 text-xs font-semibold">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-amber-400 block" />
                  <span className="text-zinc-500">Gross Billed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-emerald-500 block" />
                  <span className="text-zinc-500">Cleared/Paid</span>
                </div>
              </div>
            </div>

            {/* Custom Responsive SVG Chart */}
            <div className="h-64 flex items-center justify-center border-t border-zinc-100 pt-6 select-none">
              {analyticsData.monthlyTrend.length > 0 ? (
                <div className="w-full h-full max-h-[220px]">
                  <svg viewBox="0 0 600 200" className="w-full h-full overflow-visible">
                    {/* Y-Axis Guidelines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
                      <g key={i}>
                        <line
                          x1="45"
                          y1={160 * (1 - ratio) + 10}
                          x2="580"
                          y2={160 * (1 - ratio) + 10}
                          stroke="#e4e4e7"
                          strokeWidth="0.75"
                          strokeDasharray="4 4"
                        />
                        <text
                          x="38"
                          y={160 * (1 - ratio) + 14}
                          className="text-[9px] fill-zinc-400 font-mono text-right"
                          textAnchor="end"
                        >
                          {formatCurrency(maxTrendVal * ratio, 'USD').replace('.00', '')}
                        </text>
                      </g>
                    ))}

                    {/* Plot Bars */}
                    {analyticsData.monthlyTrend.map((data, index) => {
                      const trendLen = analyticsData.monthlyTrend.length;
                      const bucketWidth = (500 / trendLen);
                      const xOffset = 50 + bucketWidth * index + (bucketWidth - 40) / 2;
                      const barWidth = Math.min(bucketWidth - 10, 32);

                      const totalHeight = (data.billed / maxTrendVal) * 160;
                      const paidHeight = (data.paid / maxTrendVal) * 160;

                      return (
                        <g key={data.month} className="group">
                          {/* Invisible hover area */}
                          <rect
                            x={xOffset - 4}
                            y="10"
                            width={barWidth + 8}
                            height="160"
                            fill="transparent"
                            className="hover:fill-zinc-50/50 transition duration-150 cursor-pointer"
                          />

                          {/* Outer Gross Bar (Billed) - Amber */}
                          <rect
                            x={xOffset}
                            y={170 - totalHeight}
                            width={barWidth}
                            height={totalHeight}
                            fill="#fbbf24"
                            rx="3"
                            className="transition duration-150 group-hover:brightness-95"
                          />

                          {/* Inner Paid Bar (Cleared) - Emerald */}
                          <rect
                            x={xOffset}
                            y={170 - paidHeight}
                            width={barWidth}
                            height={paidHeight}
                            fill="#10b981"
                            rx="3"
                            className="transition duration-150 group-hover:brightness-95"
                          />

                          {/* Month Name */}
                          <text
                            x={xOffset + barWidth / 2}
                            y="186"
                            textAnchor="middle"
                            className="text-[9px] font-bold fill-zinc-500 font-sans"
                          >
                            {data.month}
                          </text>

                          {/* Float Value tooltip on hover */}
                          <title>{`${data.month}\nBilled Pool: ${formatCurrency(data.billed, 'USD')}\nPaid Clearings: ${formatCurrency(data.paid, 'USD')}`}</title>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              ) : (
                <div className="text-zinc-400 text-xs font-medium py-10">
                  Insufficient monthly statements to construct temporal progression diagram. Create invoices to calibrate graphs.
                </div>
              )}
            </div>
          </div>

          {/* Right Column CRM Stats: Collection efficiency Doughnut map */}
          <div className="lg:col-span-12 xl:col-span-4 bg-white border border-zinc-200 p-6 rounded-2xl shadow-xs space-y-6">
            <div>
              <h4 className="font-bold text-zinc-900 flex items-center gap-2">
                <Percent className="w-4.5 h-4.5 text-indigo-500" />
                <span>Clearing Velocity Index</span>
              </h4>
              <p className="text-xs text-zinc-400 mt-0.5">Proportion of total statements cleared versus pending balance.</p>
            </div>

            {/* Circular Progress Indicator */}
            <div className="flex flex-col items-center justify-center py-4 space-y-4">
              <div className="relative w-36 h-36">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r="60"
                    stroke="#f4f4f5"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="72"
                    cy="72"
                    r="60"
                    stroke="#4f46e5"
                    strokeWidth="12"
                    strokeDasharray={2 * Math.PI * 60}
                    strokeDashoffset={2 * Math.PI * 60 * (1 - (analyticsData.paymentRateProgress / 100))}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-zinc-900 font-mono tracking-tight">
                    {analyticsData.paymentRateProgress.toFixed(0)}%
                  </span>
                  <span className="text-[9px] uppercase tracking-wider font-extrabold text-zinc-400">Clearing rate</span>
                </div>
              </div>

              <div className="w-full grid grid-cols-2 gap-4 text-center divide-x divide-zinc-150">
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Cleared Receipts</p>
                  <p className="text-sm font-bold text-emerald-600 mt-0.5 font-mono">{stats.paidCount} / {stats.count}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Pending Balance</p>
                  <p className="text-sm font-bold text-amber-600 mt-0.5 font-mono">{stats.outstandingCount} active</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Leaderboard: Key Client leaderboards CRM list */}
          <div className="lg:col-span-12 bg-white border border-zinc-200 p-6 rounded-2xl shadow-xs space-y-4">
            <div>
              <h4 className="font-bold text-zinc-900 flex items-center gap-2">
                <Users className="w-4.5 h-4.5 text-indigo-500" />
                <span>Prime Billed Receivers (CRM Leaderboard)</span>
              </h4>
              <p className="text-xs text-zinc-400 mt-0.5">Top billing accounts sorted by aggregate client volume values.</p>
            </div>

            {analyticsData.sortedClients.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-100 text-[10px] font-bold uppercase text-zinc-400 tracking-wider">
                      <th className="py-2.5 px-4">Client Name / Email</th>
                      <th className="py-2.5 px-4 text-center">Issue Count</th>
                      <th className="py-2.5 px-4 text-center">Clearance Status</th>
                      <th className="py-2.5 px-4 text-right">Aggregate Billings Pool</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 font-medium">
                    {analyticsData.sortedClients.map((cl, idx) => (
                      <tr key={cl.email + idx} className="hover:bg-zinc-50/50 transition">
                        <td className="py-3.5 px-4 leading-normal">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black font-sans text-[11px]">
                              {idx + 1}
                            </span>
                            <div>
                              <p className="font-bold text-zinc-850">{cl.name}</p>
                              <p className="text-[10px] text-zinc-400 font-mono mt-0.5">{cl.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">
                          {cl.count} invoices
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex px-2 py-0.5 text-[10px] rounded font-bold uppercase font-mono bg-zinc-100 text-zinc-650">
                            {cl.paidCount} of {cl.count} Cleared
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-zinc-900 font-mono text-xs">
                          {formatCurrency(cl.billed, 'USD')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-6 text-zinc-400 text-xs">
                No active client statements found to display leaderboard stats.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
