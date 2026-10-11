"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Lock, Mail, User, Eye, EyeOff, Loader2, AlertCircle, ArrowRight, Check, Sparkles } from "lucide-react";
import axios from "axios";
import AskItLogo from "@/components/common/AskItLogo";

export default function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameInputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState && e.getModifierState("CapsLock")) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  // Password strength calculation
  const hasMinLength = password.length >= 8;
  const hasNumberOrSpecial = /[0-9!@#$%^&*(),.?":{}|<>]/.test(password);
  const hasUpper = /[A-Z]/.test(password);

  const strengthScore = [hasMinLength, hasNumberOrSpecial, hasUpper].filter(Boolean).length;
  const strengthLabels = ["Weak", "Fair", "Strong"];
  const strengthColors = ["bg-[#e05252]", "bg-[#e5a038]", "bg-[#10a37f]"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!hasMinLength) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      await register(email, password, fullName);
      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Registration failed. Please try again.");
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
          Create your account
        </h1>
        <p className="text-sm text-[#5f6663] dark:text-[#9ca5af] mt-1.5 leading-relaxed">
          Start exploring your datasets and databases with natural language AI.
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
            Full Name <span className="text-[#858c89] dark:text-[#9ca5af] font-normal">(optional)</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#858c89] dark:text-[#9ca5af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={nameInputRef}
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Elena Rostova"
              className="w-full bg-white dark:bg-[#161a1f] border border-[#dce0de] dark:border-[#2c333b] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] focus:outline-none focus:border-[#10a37f] focus:ring-2 focus:ring-[#10a37f]/15 transition shadow-2xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1.5">
            Work Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#858c89] dark:text-[#9ca5af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@company.com"
              className="w-full bg-white dark:bg-[#161a1f] border border-[#dce0de] dark:border-[#2c333b] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] focus:outline-none focus:border-[#10a37f] focus:ring-2 focus:ring-[#10a37f]/15 transition shadow-2xs"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6]">
              Password
            </label>
            {password.length > 0 && (
              <span className="text-[11px] font-medium text-[#5f6663] dark:text-[#9ca5af]">
                Strength: <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">{strengthLabels[strengthScore - 1] || "Weak"}</span>
              </span>
            )}
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#858c89] dark:text-[#9ca5af] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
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

          {/* Password Strength Meter */}
          {password.length > 0 && (
            <div className="mt-2 space-y-2">
              <div className="grid grid-cols-3 gap-1.5 h-1.5">
                <div className={`rounded-full transition-colors ${strengthScore >= 1 ? strengthColors[strengthScore - 1] : "bg-[#e6e8e7] dark:bg-[#20252b]"}`} />
                <div className={`rounded-full transition-colors ${strengthScore >= 2 ? strengthColors[strengthScore - 1] : "bg-[#e6e8e7] dark:bg-[#20252b]"}`} />
                <div className={`rounded-full transition-colors ${strengthScore >= 3 ? strengthColors[strengthScore - 1] : "bg-[#e6e8e7] dark:bg-[#20252b]"}`} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5f6663] dark:text-[#9ca5af]">
                <span className={`flex items-center gap-1 ${hasMinLength ? "text-[#18864b] dark:text-[#34d399] font-medium" : "text-[#858c89] dark:text-[#9ca5af]"}`}>
                  <Check className="w-3 h-3" /> 8+ chars
                </span>
                <span className={`flex items-center gap-1 ${hasNumberOrSpecial ? "text-[#18864b] dark:text-[#34d399] font-medium" : "text-[#858c89] dark:text-[#9ca5af]"}`}>
                  <Check className="w-3 h-3" /> Number or symbol
                </span>
                <span className={`flex items-center gap-1 ${hasUpper ? "text-[#18864b] dark:text-[#34d399] font-medium" : "text-[#858c89] dark:text-[#9ca5af]"}`}>
                  <Check className="w-3 h-3" /> Uppercase letter
                </span>
              </div>
            </div>
          )}

          {capsLockActive && (
            <p className="text-[11px] text-[#b8741a] dark:text-[#f5a742] mt-1 flex items-center gap-1 font-medium">
              <span>⚠️ Caps Lock is on</span>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-2.5 px-4 bg-[#10a37f] hover:bg-[#0b8f70] text-white text-sm font-medium rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:shadow-sm active:scale-[0.99]"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Terms Notice */}
      <p className="mt-4 text-[11px] text-[#858c89] dark:text-[#9ca5af] text-center leading-relaxed">
        By creating an account, you agree to AskIt&apos;s Terms of Service and Privacy Policy.
      </p>

      {/* Footer */}
      <div className="mt-6 pt-6 border-t border-[#e6e8e7] dark:border-[#20252b] text-center text-xs text-[#5f6663] dark:text-[#9ca5af]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[#10a37f] dark:text-[#34d399] hover:underline"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
