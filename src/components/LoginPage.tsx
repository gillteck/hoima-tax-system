import React, { useState } from "react";
import { Landmark, Lock, User, ShieldAlert, ArrowRight } from "lucide-react";
import { signIn } from "../services/authService";

interface LoginPageProps {
  onLogin: (user: any) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError("Please specify a valid municipal username.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const user = await signIn(username, password);
      onLogin(user);
    } catch (err: any) {
      setError(err.message || "An unexpected network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 md:p-8 font-sans selection:bg-emerald-500/25 relative overflow-hidden">
      
      {/* Decorative backdrop graphics */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-[140px] pointer-events-none"></div>

      <div className="max-w-md w-full flex flex-col items-center gap-8 relative z-10">
        
        {/* Centered Branding / Municipal Context */}
        <div className="flex flex-col items-center text-center text-white space-y-4">
          {/* Municipal Badge */}
          <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 p-3.5 rounded-2xl border border-emerald-400/30 shadow-md">
            <Landmark className="w-7 h-7 text-white" />
          </div>
          <div className="space-y-1">
            <span className="font-mono text-[9px] text-emerald-400 font-extrabold uppercase tracking-widest block leading-none">REPUBLIC OF UGANDA</span>
            <span className="text-sm font-black tracking-tight block">Hoima City Council</span>
          </div>

          {/* Title Description */}
          <div className="space-y-3 pt-2">
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
              POS Revenue System
            </h2>
            <div className="w-12 h-1 bg-emerald-500 rounded-full mx-auto"></div>
            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Centralized gateway coordinating real-time Smart POS handheld terminals, local hotel tax assessments, and the Uganda Integrated Revenue Administration System (IRAS) synchronized registry.
            </p>
          </div>
        </div>

        {/* Centered Credential Input & Login Card */}
        <div className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden p-6 md:p-8 flex flex-col gap-6">
          
          <div className="space-y-6">
            <div className="text-center">
              <span className="text-emerald-600 font-mono text-[10px] font-extrabold uppercase tracking-wider block mb-1">MUNICIPAL STAFF CONSOLE</span>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Sign In to Your Workspace</h3>
              <p className="text-slate-500 text-xs mt-1">Enter your municipal domain credentials to log in.</p>
            </div>

            {/* Error Message Box */}
            {error && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex gap-3 items-start animate-shake text-left">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-rose-950">Authentication Failure</h4>
                  <p className="text-rose-700 text-xxs mt-0.5 leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Municipal Username</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError(null);
                    }}
                    placeholder="e.g. admin or kato_moses"
                    className="w-full py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100/70 focus:bg-white rounded-xl border border-slate-200 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 transition shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Security Password</label>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100/70 focus:bg-white rounded-xl border border-slate-200 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 transition shadow-2xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-700 text-white font-black rounded-xl text-xs transition border border-slate-800 flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-slate-900/10 active:scale-98"
              >
                {loading ? "Authenticating security credentials..." : "Decrypt & Enter System Terminal"}
                {!loading && <ArrowRight className="w-4 h-4 text-emerald-400" />}
              </button>
            </form>

          </div>

          <div className="text-center pt-2 text-[10px] text-slate-400 font-mono">
            Hoima City Council Revenue Gateway v1.2.4 © 2026
          </div>

        </div>

      </div>

    </div>
  );
}
