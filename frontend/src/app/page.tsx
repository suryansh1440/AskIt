"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import AskItLogo from "@/components/common/AskItLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import HeroSection from "@/components/home/HeroSection";
import BentoGrid from "@/components/home/BentoGrid";
import WorkflowStepper from "@/components/home/WorkflowStepper";
import ComparisonSection from "@/components/home/ComparisonSection";
import IntegrationsGrid from "@/components/home/IntegrationsGrid";
import CtaBanner from "@/components/home/CtaBanner";
import HomeFooter from "@/components/home/HomeFooter";

export default function Home() {
  const { user, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-[#ffffff] dark:bg-[#0c0e10] text-[#17191c] dark:text-[#f2f4f6] flex flex-col font-sans selection:bg-[#e7f7f1] selection:text-[#10a37f]">
      {/* Top Header */}
      <header className="border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff]/90 dark:bg-[#0c0e10]/90 backdrop-blur-md sticky top-0 z-40 transition-colors">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AskItLogo height={28} className="h-7 w-auto" />
            <span className="text-xs text-[#858c89] dark:text-[#9ca5af] hidden sm:inline-block border-l border-[#e6e8e7] dark:border-[#20252b] pl-3 ml-0.5">
              Analytics Platform
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <ThemeToggle />
            {!isLoading && user ? (
              <Link
                href="/dashboard"
                className="py-1.5 px-3 rounded-md bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium transition-colors shadow-xs"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="py-1.5 px-3 rounded-md text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] font-medium transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="py-1.5 px-3 rounded-md bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium transition-colors shadow-xs"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Interactive Sandbox Simulation */}
      <HeroSection />

      {/* Main Feature Sections */}
      <main className="flex-1 flex flex-col items-center w-full">
        {/* Bento Grid Architecture */}
        <BentoGrid />

        {/* 3-Step Workflow Stepper */}
        <WorkflowStepper />

        {/* BI Comparison Matrix */}
        <ComparisonSection />

        {/* Supported Integrations Ecosystem */}
        <IntegrationsGrid />

        {/* Final High-Converting CTA Banner */}
        <CtaBanner />
      </main>

      {/* Modern Technical Footer */}
      <HomeFooter />
    </div>
  );
}
