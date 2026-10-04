import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AuthInitializer from "@/components/auth/AuthInitializer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AskIt — Multi-Agent AI Data Intelligence Platform",
  description:
    "Query Excel, CSV, and SQL databases using natural language with multi-agent AI and interactive visualizations.",
  icons: {
    icon: "/askit_icon.png?v=3",
    shortcut: "/askit_icon.png?v=3",
    apple: "/askit_icon.png?v=3",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f7f8f8] text-[#17191c]">
        <AuthInitializer />
        {children}
      </body>
    </html>
  );
}
