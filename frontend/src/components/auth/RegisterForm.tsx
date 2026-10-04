"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Lock, Mail, User, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import axios from "axios";
import AskItLogo from "@/components/common/AskItLogo";

export default function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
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
    <div className="w-full max-w-[400px] p-8 rounded-xl bg-white border border-[#e6e8e7] shadow-sm">
      {/* Header */}
      <div className="mb-6 text-left">
        <div className="mb-4">
          <AskItLogo height={32} className="h-8 w-auto" />
        </div>
        <h1 className="text-xl font-semibold text-[#17191c] tracking-tight">
          Create an account
        </h1>
        <p className="text-sm text-[#5f6663] mt-1">
          Get started with AI data querying and visualization
        </p>
      </div>

      {/* Error notification */}
      {error && (
        <div className="mb-5 p-3 rounded-lg bg-[#fdebed] border border-[#fbd5d9] text-[#c63b43] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#c63b43]" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#17191c] mb-1.5">
            Full name <span className="text-[#858c89] font-normal">(optional)</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#858c89] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Johnson"
              className="w-full bg-white border border-[#e6e8e7] rounded-lg pl-9 pr-3 py-2 text-sm text-[#17191c] placeholder-[#858c89] focus:outline-none focus:border-[#10a37f] focus:ring-1 focus:ring-[#10a37f] transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17191c] mb-1.5">
            Work email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#858c89] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full bg-white border border-[#e6e8e7] rounded-lg pl-9 pr-3 py-2 text-sm text-[#17191c] placeholder-[#858c89] focus:outline-none focus:border-[#10a37f] focus:ring-1 focus:ring-[#10a37f] transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#17191c] mb-1.5">
            Password <span className="text-[#858c89] font-normal">(min. 8 characters)</span>
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#858c89] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white border border-[#e6e8e7] rounded-lg pl-9 pr-9 py-2 text-sm text-[#17191c] placeholder-[#858c89] focus:outline-none focus:border-[#10a37f] focus:ring-1 focus:ring-[#10a37f] transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858c89] hover:text-[#5f6663] p-1"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-2.5 px-4 bg-[#10a37f] hover:bg-[#0b8f70] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <span>Create workspace account</span>
          )}
        </button>
      </form>

      {/* Footer */}
      <div className="mt-6 pt-5 border-t border-[#e6e8e7] text-center text-xs text-[#5f6663]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[#10a37f] hover:underline"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
