"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Lock, Mail, Eye, EyeOff, Loader2, AlertCircle, ArrowRight } from "lucide-react";
import axios from "axios";
import AskItLogo from "@/components/common/AskItLogo";

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState && e.getModifierState("CapsLock")) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Invalid email or password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] mx-auto">
      {/* Header */}
      <div className="mb-8 text-left">
        <Link href="/" className="inline-block mb-6">
          <AskItLogo height={32} className="h-8 w-auto hover:opacity-90 transition" />
        </Link>
        <h1 className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm text-[#5f6663] dark:text-[#9ca5af] mt-1.5 leading-relaxed">
          Sign in to access your analytics workspace & databases.
        </p>
      </div>

      {/* Error notification */}
      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-[#fdebed] dark:bg-[#2c1416] border border-[#fbd5d9] dark:border-[#4d1f23] text-[#c63b43] dark:text-[#f87171] text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#c63b43] dark:text-[#f87171]" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1.5">
            Work Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#858c89] dark:text-[#9ca5af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={emailInputRef}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full bg-white dark:bg-[#161a1f] border border-[#dce0de] dark:border-[#2c333b] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] focus:outline-none focus:border-[#10a37f] focus:ring-2 focus:ring-[#10a37f]/15 transition shadow-2xs"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6]">
              Password
            </label>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#858c89] dark:text-[#9ca5af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyDown}
              placeholder="••••••••"
              className="w-full bg-white dark:bg-[#161a1f] border border-[#dce0de] dark:border-[#2c333b] rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] focus:outline-none focus:border-[#10a37f] focus:ring-2 focus:ring-[#10a37f]/15 transition shadow-2xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858c89] dark:text-[#9ca5af] hover:text-[#5f6663] dark:hover:text-[#f2f4f6] p-1 cursor-pointer"
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {capsLockActive && (
            <p className="text-[11px] text-[#b8741a] dark:text-[#f5a742] mt-1 flex items-center gap-1 font-medium">
              <span>⚠️ Caps Lock is on</span>
            </p>
          )}
        </div>

        {/* Remember me */}
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-3.5 h-3.5 text-[#10a37f] rounded border-[#dce0de] dark:border-[#2c333b] focus:ring-[#10a37f] accent-[#10a37f]"
            />
            <span>Remember this device</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-2.5 px-4 bg-[#10a37f] hover:bg-[#0b8f70] text-white text-sm font-medium rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:shadow-sm active:scale-[0.99]"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign in to Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer */}
      <div className="mt-8 pt-6 border-t border-[#e6e8e7] dark:border-[#20252b] text-center text-xs text-[#5f6663] dark:text-[#9ca5af]">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-[#10a37f] dark:text-[#34d399] hover:underline"
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}
