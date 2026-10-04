"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  MessageSquare,
  Database,
  LogOut,
  User,
} from "lucide-react";
import AskItLogo from "@/components/common/AskItLogo";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const NAV_ITEMS = [
    {
      label: "Workspace",
      href: "/workspace",
      icon: MessageSquare,
      active: pathname.startsWith("/workspace"),
    },
    {
      label: "Datasets",
      href: "/dashboard",
      icon: Database,
      active: pathname === "/dashboard",
    },
  ];

  return (
    <aside className="w-14 h-screen bg-[#ffffff] border-r border-[#e6e8e7] flex flex-col items-center justify-between py-3.5 select-none shrink-0 z-20">
      {/* Brand Logo */}
      <div className="flex flex-col items-center gap-4">
        <Link
          href="/workspace"
          className="w-8 h-8 rounded-full flex items-center justify-center shadow-xs hover:opacity-90 transition p-0.5"
          title="AskIt AI"
        >
          <AskItLogo variant="icon" size={32} className="w-full h-full object-cover rounded-full" />
        </Link>

        {/* Navigation Rail */}
        <nav className="flex flex-col items-center gap-1.5 mt-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`group relative p-2.5 rounded-lg transition-all duration-150 ${
                  item.active
                    ? "bg-[#e7f7f1] text-[#10a37f] border border-[#bfe7cf]"
                    : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {/* Tooltip */}
                <span className="absolute left-full ml-2.5 px-2 py-1 bg-[#17191c] text-white text-xs font-medium rounded shadow-md whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Avatar & Logout */}
      <div className="flex flex-col items-center gap-2.5">
        <div
          className="w-7 h-7 rounded-full bg-[#e7f7f1] text-[#10a37f] flex items-center justify-center text-[11px] font-medium border border-[#bfe7cf]"
          title={user?.email || "User Profile"}
        >
          {user?.email ? user.email.slice(0, 2).toUpperCase() : <User className="w-3.5 h-3.5" />}
        </div>

        <button
          onClick={() => logout()}
          title="Sign out"
          className="p-2 rounded-lg text-[#858c89] hover:text-[#c63b43] hover:bg-[#fdebed] transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
