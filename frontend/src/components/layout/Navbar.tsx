"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  Sparkles,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
} from "lucide-react";
import AskItLogo from "@/components/common/AskItLogo";

interface NavbarProps {
  breadcrumb?: Array<{ label: string; href?: string }>;
}

export function Navbar({}: NavbarProps = {}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const isDashboard = pathname === "/dashboard" || pathname === "/";
  const isWorkspace = pathname.startsWith("/workspace");

  return (
    <header className="h-14 border-b border-[#e6e8e7] bg-[#ffffff] sticky top-0 z-40 select-none shrink-0">
      <div className="w-full px-6 h-full flex items-center justify-between">
        {/* Left: Brand & Main Navigation Tabs */}
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center group shrink-0"
            title="AskIt Home"
          >
            <AskItLogo height={28} className="h-7 w-auto group-hover:opacity-90 transition" />
          </Link>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1 border-l border-[#e6e8e7] pl-4 shrink-0">
            <Link
              href="/dashboard"
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                isDashboard
                  ? "bg-[#e7f7f1] text-[#10a37f] font-semibold"
                  : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8]"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/workspace"
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ${
                isWorkspace
                  ? "bg-[#e7f7f1] text-[#10a37f] font-semibold"
                  : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </Link>
          </nav>
        </div>

        {/* Right: User Menu & Logout */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* User Profile Chip */}
          <div className="flex items-center gap-2 py-1 px-2.5 rounded-lg bg-[#f7f8f8] border border-[#e6e8e7]">
            <div className="w-5 h-5 rounded-full bg-[#e7f7f1] text-[#10a37f] flex items-center justify-center text-[10px] font-bold">
              {user?.full_name
                ? user.full_name[0].toUpperCase()
                : user?.email
                ? user.email[0].toUpperCase()
                : <UserIcon className="w-3 h-3" />}
            </div>
            <span className="text-xs font-medium text-[#17191c] max-w-[140px] truncate hidden sm:inline">
              {user?.full_name || (user?.email ? user.email.split("@")[0] : "User")}
            </span>
          </div>

          {/* Sign Out */}
          <button
            onClick={() => logout()}
            className="p-1.5 text-[#858c89] hover:text-[#c63b43] hover:bg-[#fdebed] rounded-lg transition cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
