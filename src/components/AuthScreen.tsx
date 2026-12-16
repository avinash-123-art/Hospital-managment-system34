import React, {useState} from 'react';
import {signInWithPopup} from 'firebase/auth';
import {ShieldCheck, Stethoscope, ArrowRight, Copy, Check, ExternalLink} from 'lucide-react';
import {auth, googleProvider} from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';

interface AuthScreenProps {
  externalError?: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({externalError}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  const authSettingsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  const handleGoogleSignIn = async () => {
    setError(null);
    setUnauthorizedHost(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedHost(host);
        setError(
          `This domain (${host || 'current host'}) is not yet listed under Firebase Authorized domains.`
        );
      } else if (msg.includes('auth/popup-blocked')) {
        setError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and click Continue with Google again.'
        );
      } else if (msg.includes('auth/operation-not-allowed')) {
        setError(
          'Google sign-in provider is not enabled in Firebase Authentication → Sign-in method.'
        );
      } else if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    await navigator.clipboard.writeText(unauthorizedHost);
    setCopiedHost(true);
    setTimeout(() => setCopiedHost(false), 1800);
  };

  const displayError = error || externalError;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Institutional Panel */}
      <div className="lg:w-[46%] bg-blue-900 text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-blue-100" />
            </div>
            <span className="text-xl font-semibold tracking-tight">MediCare</span>
          </div>

          <div className="mt-14 max-w-md">
            <p className="text-sm font-medium text-blue-200">
              Hospital Management System
            </p>
            <h1 className="mt-3 text-3xl lg:text-4xl font-bold leading-tight text-white">
              Coordinated clinical care, scheduling, and billing in one workspace.
            </h1>
            <p className="mt-4 text-base text-blue-100/90 leading-relaxed">
              Backed by Cloud Firestore persistence and role-based access control for hospital
              administrators, physicians, and front-desk reception teams.
            </p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-white/15">
          <div>
            <p className="text-sm font-semibold text-white">Administrator</p>
            <p className="mt-1 text-xs text-blue-200 leading-relaxed">
              Full oversight of staff, doctors, departments, records, and invoicing.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Doctor</p>
            <p className="mt-1 text-xs text-blue-200 leading-relaxed">
              Consultation schedule, visit diagnoses, clinical notes, and prescriptions.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Receptionist</p>
            <p className="mt-1 text-xs text-blue-200 leading-relaxed">
              Patient intake, conflict-free appointment booking, and payment collection.
            </p>
          </div>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-2 text-blue-700 text-sm font-medium">
            <Stethoscope className="w-4 h-4" />
            <span>MediCare Cloud Workspace</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">Sign in to MediCare</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Authenticate with your Google account to connect to the live hospital database.
          </p>

          {displayError && (
            <div className="mt-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-900 space-y-2.5">
              <p className="font-medium">{displayError}</p>
              {unauthorizedHost && (
                <div className="pt-2 border-t border-rose-200 space-y-2 text-xs text-rose-800">
                  <p>
                    1. Open Firebase Authentication Settings and select{' '}
                    <strong>Authorized domains → Add domain</strong>.
                  </p>
                  <div className="flex items-center gap-2 bg-white border border-rose-200 rounded-md px-2.5 py-1.5">
                    <code className="font-mono text-[11px] text-slate-800 truncate flex-1">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded shrink-0"
                    >
                      {copiedHost ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={authSettingsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-blue-700 hover:underline"
                  >
                    <span>Open Firebase Authorized Domains</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{loading ? 'Connecting to Firebase...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              Primary administrator access is automatically granted to the workspace owner. Other
              staff accounts begin as Receptionist and can be promoted under Staff &amp; Access.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
