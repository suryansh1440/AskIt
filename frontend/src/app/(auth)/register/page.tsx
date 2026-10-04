"use client";

import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import RegisterForm from "@/components/auth/RegisterForm";
import AuthShowcase from "@/components/auth/AuthShowcase";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function RegisterPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/dashboard");
    }
  }, [user, isLoading, router]);

  if (isLoading || user) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center p-6 bg-[#f7f8f8]">
        <div className="flex flex-col items-center gap-2 text-xs text-[#5f6663]">
          <Loader2 className="w-4 h-4 animate-spin text-[#10a37f]" />
          <span>Verifying session...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Column - Form Container */}
      <div className="flex flex-col justify-between p-6 sm:p-12 xl:p-16 relative bg-[#fcfdfd]">
        {/* Top Navigation */}
        <div className="flex items-center justify-between w-full mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#5f6663] hover:text-[#17191c] bg-white hover:bg-[#f7f8f8] border border-[#e6e8e7] px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Center Form */}
        <div className="flex-1 flex items-center justify-center py-6">
          <RegisterForm />
        </div>
      </div>

      {/* Right Column - Product Feature & Value Showcase */}
      <AuthShowcase />
    </main>
  );
}
