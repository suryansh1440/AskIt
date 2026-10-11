"use client";

import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import RegisterForm from "@/components/auth/RegisterForm";
import AuthShowcase from "@/components/auth/AuthShowcase";
import { ThemeToggle } from "@/components/common/ThemeToggle";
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
      <main className="min-h-screen w-full flex items-center justify-center p-6 bg-[#f7f8f8] dark:bg-[#0c0e10]">
        <div className="flex flex-col items-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
          <Loader2 className="w-4 h-4 animate-spin text-[#10a37f] dark:text-[#34d399]" />
          <span>Verifying session...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-[#0c0e10] transition-colors">
      {/* Left Column - Form Container */}
      <div className="flex flex-col justify-between p-6 sm:p-12 xl:p-16 relative bg-[#fcfdfd] dark:bg-[#0c0e10]">
        {/* Top Navigation */}
        <div className="flex items-center justify-between w-full mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] bg-white dark:bg-[#121518] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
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
