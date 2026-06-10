import React, { useState, useEffect, useCallback } from 'react';
import { Invoice, InvoiceStatus } from './types';
import { generateId, generateInvoiceNumber, getRelativeDateString } from './utils';
import Dashboard from './components/Dashboard';
import InvoiceForm from './components/InvoiceForm';
import InvoicePreview from './components/InvoicePreview';
import Auth from './components/Auth';
import { ReceiptText, LogOut, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Firebase imports
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, query, where, onSnapshot, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

type AppViewState = 'dashboard' | 'create' | 'edit' | 'preview';

interface LoggedInUser {
  email: string;
  name: string;
  uid: string;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<LoggedInUser | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [currentView, setCurrentView] = useState<AppViewState>('dashboard');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);

  // Monitor Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser({
          email: user.email || '',
          name: user.displayName || user.email?.split('@')[0] || 'User',
          uid: user.uid
        });
      } else {
        setCurrentUser(null);
        setInvoices([]);
      }
      setIsAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  // Monitor / Retrieve user-scoped invoices from Firestore
  useEffect(() => {
    if (!currentUser) {
      setInvoices([]);
      return;
    }

    setIsDataLoading(true);
    const invoicesCollectionName = 'invoices';
    const q = query(
      collection(db, invoicesCollectionName),
      where('userId', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Invoice[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as Invoice);
      });
      // Sort chronologically (newest first comparing raw IDs or serial codes)
      list.sort((a, b) => b.id.localeCompare(a.id));
      setInvoices(list);
      setIsDataLoading(false);
    }, (error) => {
      console.error("Firestore onSnapshot error:", error);
      setIsDataLoading(false);
      handleFirestoreError(error, OperationType.GET, invoicesCollectionName);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Compatibility Callback Handler (In case manual triggers are called)
  const handleLoginSuccess = (email: string, name: string) => {
    if (auth.currentUser) {
      setCurrentUser({
        email,
        name,
        uid: auth.currentUser.uid
      });
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setSelectedInvoiceId(null);
      setCurrentView('dashboard');
    } catch (err) {
      console.error("Failed to sign out:", err);
    }
  };

  // Create empty draft invoice and transition to edit view
  const handleCreateNew = () => {
    setSelectedInvoiceId(null);
    setCurrentView('create');
  };

  // Edit existing invoice
  const handleEditInvoice = (invoiceId: string) => {
    setSelectedInvoiceId(invoiceId);
    setCurrentView('edit');
  };

  // Preview / Detail view of an invoice
  const handleSelectInvoice = (invoiceId: string) => {
    setSelectedInvoiceId(invoiceId);
    setCurrentView('preview');
  };

  // Save handler for Form closures
  const handleSaveInvoice = async (savedInvoice: Invoice) => {
    if (!currentUser) return;
    try {
      const collectionName = 'invoices';
      const docRef = doc(db, collectionName, savedInvoice.id);
      
      const payload: Invoice & { userId: string } = {
        ...savedInvoice,
        userId: currentUser.uid // Locked to active user
      };
      
      await setDoc(docRef, payload);
      setSelectedInvoiceId(savedInvoice.id);
      setCurrentView('preview');
    } catch (error) {
      console.error("Database save failed:", error);
      alert("Failed to save and sync to Cloud Firestore: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  // Remove invoice
  const handleDeleteInvoice = async (invoiceId: string) => {
    const confirmed = window.confirm("Are you sure you want to permanently delete this billing statement from the Cloud database?");
    if (!confirmed) return;
    
    try {
      const collectionName = 'invoices';
      const docRef = doc(db, collectionName, invoiceId);
      await deleteDoc(docRef);
      
      if (selectedInvoiceId === invoiceId) {
        setSelectedInvoiceId(null);
      }
      setCurrentView('dashboard');
    } catch (error) {
      console.error("Database delete failed:", error);
      alert("Failed to remove invoice statement: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  // Clone/Duplicate current document template
  const handleCloneInvoice = async (invoiceId: string) => {
    const original = invoices.find((i) => i.id === invoiceId);
    if (!original) return;

    const cloned: Invoice = {
      ...original,
      id: generateId(),
      invoiceNumber: `${original.invoiceNumber}-CLONED`,
      date: getRelativeDateString(0),
      dueDate: getRelativeDateString(30),
      status: 'draft',
    };

    try {
      const collectionName = 'invoices';
      const docRef = doc(db, collectionName, cloned.id);
      await setDoc(docRef, {
        ...cloned,
        userId: currentUser?.uid
      });
      setSelectedInvoiceId(cloned.id);
      setCurrentView('edit'); // Open inside the builder for custom changes
    } catch (error) {
      console.error("Database clone failed:", error);
    }
  };

  // Direct status updating from registry rows or headers
  const handleUpdateStatus = async (invoiceId: string, status: InvoiceStatus) => {
    try {
      const collectionName = 'invoices';
      const docRef = doc(db, collectionName, invoiceId);
      await updateDoc(docRef, { status });
    } catch (error) {
      console.error("Database status update failed:", error);
    }
  };

  // Reset / Clear user Invoices
  const handleResetDemo = async () => {
    const confirmed = window.confirm("Are you sure you want to clear your current cloud collection? This deletes all cloud-stored invoices in your workspace.");
    if (!confirmed) return;
    
    try {
      setIsDataLoading(true);
      const collectionName = 'invoices';
      for (const inv of invoices) {
        const docRef = doc(db, collectionName, inv.id);
        await deleteDoc(docRef);
      }
      setSelectedInvoiceId(null);
      setCurrentView('dashboard');
    } catch (error) {
      console.error("Database reset failed:", error);
    } finally {
      setIsDataLoading(false);
    }
  };

  // Retrieve current active invoice
  const activeInvoice = invoices.find((i) => i.id === selectedInvoiceId) || null;

  // Render initial loading state
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="text-center space-y-4">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
          <p className="text-sm font-semibold text-zinc-500 font-sans">Checking credentials & loading Invoza...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-zinc-900 font-sans antialiased" id="app-root-container">
      
      {/* Platform Branding Ribbon Header - Hidden during system Print */}
      <header className="no-print bg-zinc-900 text-white select-none shadow-md" id="app-ribbon-branding">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-inner">
              <ReceiptText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight font-sans">Invoza</h1>
              <p className="text-[10px] text-zinc-400 font-medium">Cloud-Synced Client Statement Engine</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-zinc-300">
            {currentUser && (
              <>
                <span className="hidden sm:inline bg-zinc-800 text-zinc-300 px-3 py-1 rounded-md border border-zinc-700 font-sans">
                  Cloud Ledger: <strong className="text-indigo-400 font-mono text-xs">{invoices.length} Statements</strong>
                </span>
                <span className="hidden md:inline text-zinc-500">•</span>
                <div className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 px-3 py-1 rounded-md">
                  <span className="text-[11px] text-zinc-300 font-medium font-sans">
                    Account: <span className="text-zinc-150 font-bold" title={currentUser.email}>{currentUser.name}</span>
                  </span>
                  <button 
                    onClick={handleSignOut} 
                    className="text-zinc-400 hover:text-white transition focus:outline-hidden cursor-pointer p-0.5 ml-1"
                    title="Sign Out of Invoza"
                  >
                    <LogOut className="w-3.5 h-3.5 text-zinc-300 hover:text-rose-400" />
                  </button>
                </div>
              </>
            )}
            {!currentUser && (
              <span className="text-zinc-400 font-mono text-[11px]">System Status: <span className="text-emerald-400">● Cloud Mode Ready</span></span>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Wrapper */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8" id="view-canvas-container">
        {!currentUser ? (
          <Auth onLoginSuccess={handleLoginSuccess} />
        ) : (
          <AnimatePresence mode="wait">
            {isDataLoading && invoices.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <RefreshCw className="w-6 h-6 animate-spin text-zinc-400 mx-auto" />
                <p className="text-xs text-zinc-400 font-mono">Loading statements from Cloud Firestore...</p>
              </div>
            ) : (
              <>
                {currentView === 'dashboard' && (
                  <motion.div
                    key="dashboard"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Dashboard
                      invoices={invoices}
                      onSelectInvoice={handleSelectInvoice}
                      onEditInvoice={handleEditInvoice}
                      onDeleteInvoice={handleDeleteInvoice}
                      onCloneInvoice={handleCloneInvoice}
                      onUpdateStatus={handleUpdateStatus}
                      onCreateNew={handleCreateNew}
                      onResetDemo={handleResetDemo}
                    />
                  </motion.div>
                )}

                {(currentView === 'create' || currentView === 'edit') && (
                  <motion.div
                    key="form-editor"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.15 }}
                  >
                    <InvoiceForm
                      initialInvoice={currentView === 'edit' ? activeInvoice : null}
                      onSave={handleSaveInvoice}
                      onCancel={() => setCurrentView('dashboard')}
                    />
                  </motion.div>
                )}

                {currentView === 'preview' && activeInvoice && (
                  <motion.div
                    key="previewer"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.15 }}
                  >
                    <InvoicePreview
                      invoice={activeInvoice}
                      onBack={() => setCurrentView('dashboard')}
                      onEdit={handleEditInvoice}
                      onClone={handleCloneInvoice}
                      onUpdateStatus={handleUpdateStatus}
                    />
                  </motion.div>
                )}
              </>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Modern Compact Floating Brand Signature bar - Hidden on Print */}
      <footer className="no-print py-8 border-t border-zinc-200 mt-12 bg-white text-center text-xs text-zinc-400" id="application-system-footer">
        <div className="max-w-7xl mx-auto px-6">
          <p className="font-bold text-zinc-500 uppercase tracking-widest text-[11px]">Invoza Cloud Suite</p>
          <p className="text-[10px] text-zinc-400 mt-1.5 font-sans">All statements are verified, secured, and safely synchronized to the Cloud database workspace in real time.</p>
        </div>
      </footer>

    </div>
  );
}
