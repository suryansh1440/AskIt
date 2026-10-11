import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AuthInitializer from "@/components/auth/AuthInitializer";
import ThemeInitializer from "@/components/common/ThemeInitializer";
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
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('askit-theme');
                  var supportDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (stored === 'dark' || (!stored && supportDark) || (stored === 'system' && supportDark)) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.style.colorScheme = 'dark';
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.style.colorScheme = 'light';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f7f8f8] dark:bg-[#0c0e10] text-[#17191c] dark:text-[#f2f4f6] transition-colors duration-150">
        <ThemeInitializer />
        <AuthInitializer />
        {children}
      </body>
    </html>
  );
}
