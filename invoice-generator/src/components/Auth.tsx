import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { ReceiptText, KeyRound, Mail, User, ArrowRight, Eye, EyeOff, AlertCircle, RefreshCw } from 'lucide-react';

interface AuthProps {
  onLoginSuccess: (email: string, name: string) => void; // Kept for compatibility
}

export default function Auth({ onLoginSuccess }: AuthProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Email and Password Submission Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const emailNormalized = email.trim().toLowerCase();

    if (!emailNormalized || !password) {
      setErrorMsg('Please specify both email and password details.');
      setIsLoading(false);
      return;
    }

    if (isSignUp && !name.trim()) {
      setErrorMsg('Please provide your name for credentials setup.');
      setIsLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        // Create user
        const userCredential = await createUserWithEmailAndPassword(auth, emailNormalized, password);
        const user = userCredential.user;
        
        // Update Firebase profile
        await updateProfile(user, { displayName: name.trim() });
        
        // Seed user profile inside Firestore
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: emailNormalized,
          name: name.trim(),
          createdAt: new Date().toISOString()
        });

        onLoginSuccess(emailNormalized, name.trim());
      } else {
        // Sign in
        const userCredential = await signInWithEmailAndPassword(auth, emailNormalized, password);
        const user = userCredential.user;
        
        onLoginSuccess(emailNormalized, user.displayName || user.email?.split('@')[0] || 'User');
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      let friendlyMessage = 'Authentication failed. Please verify your connection & inputs.';
      if (error && error.code) {
        switch (error.code) {
          case 'auth/invalid-email':
            friendlyMessage = 'Invalid email address syntax.';
            break;
          case 'auth/user-disabled':
            friendlyMessage = 'This account has been administratively disabled.';
            break;
          case 'auth/user-not-found':
          case 'auth/wrong-password':
          case 'auth/invalid-credential':
            friendlyMessage = 'Incorrect email or password. Please verify credentials.';
            break;
          case 'auth/email-already-in-use':
            friendlyMessage = 'This email address is already registered on Invoza.';
            break;
          case 'auth/weak-password':
            friendlyMessage = 'Password is weak. Use at least 6 characters.';
            break;
        }
      }
      setErrorMsg(friendlyMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12" id="auth-view-container">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-2xl border border-zinc-200 shadow-xl" id="auth-card-panel">
        
        {/* Brand visual header */}
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md mx-auto">
            <ReceiptText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 font-sans">
              {isSignUp ? 'Create Invoza Account' : 'Welcome to Invoza'}
            </h2>
            <p className="text-sm text-zinc-400 mt-1 max-w-xs mx-auto">
              {isSignUp 
                ? 'Create a secure billing partition to manage client statements.'
                : 'Sign in to access your secure Cloud-synced statements.'}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-lg flex items-start gap-2" id="auth-error-banner">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4" id="auth-input-form">
          {isSignUp && (
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Your Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  disabled={isLoading}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aris Thorne"
                  className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium disabled:bg-zinc-50 disabled:text-zinc-400"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                disabled={isLoading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono disabled:bg-zinc-50 disabled:text-zinc-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center pr-1 pointer-events-none text-zinc-400">
                <KeyRound className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                disabled={isLoading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-zinc-200 rounded-lg placeholder-zinc-400 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono disabled:bg-zinc-50 disabled:text-zinc-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-3 flex items-center text-zinc-400 hover:text-zinc-650 transition cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 px-4 mt-6 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-lg shadow-xs hover:shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-zinc-300 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{isSignUp ? 'Register & Begin' : 'Sign In Securely'}</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-500 font-medium select-none pt-4">
          {isSignUp ? (
            <>
              Already have an Invoza account?{' '}
              <button
                disabled={isLoading}
                onClick={() => { setIsSignUp(false); setErrorMsg(''); }}
                className="text-indigo-600 hover:text-indigo-800 hover:underline font-bold transition cursor-pointer"
              >
                Log In
              </button>
            </>
          ) : (
            <>
              First time generating invoices?{' '}
              <button
                disabled={isLoading}
                onClick={() => { setIsSignUp(true); setErrorMsg(''); }}
                className="text-indigo-655 hover:text-indigo-855 hover:underline font-bold transition cursor-pointer"
              >
                Create an Account
              </button>
            </>
          )}
        </p>

      </div>
    </div>
  );
}
