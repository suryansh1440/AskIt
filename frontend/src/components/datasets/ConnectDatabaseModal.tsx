"use client";

import React, { useState } from "react";
import {
  X,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
  Eye,
  EyeOff,
  Server,
} from "lucide-react";
import {
  connectDataSource,
  testConnection,
  ConnectDataSourceParams,
  DataSource,
} from "@/lib/sources";

interface ConnectDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnected: (source: DataSource) => void;
}

export function ConnectDatabaseModal({
  isOpen,
  onClose,
  onConnected,
}: ConnectDatabaseModalProps) {
  const [sourceType, setSourceType] = useState<"postgresql" | "mysql">(
    "postgresql"
  );
  const [name, setName] = useState("");
  const [host, setHost] = useState("localhost");
  const [port, setPort] = useState<number>(5432);
  const [database, setDatabase] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTypeChange = (type: "postgresql" | "mysql") => {
    setSourceType(type);
    setPort(type === "postgresql" ? 5432 : 3306);
    setTestResult(null);
    setErrorMessage(null);
  };

  const getParams = (): ConnectDataSourceParams => ({
    name: name.trim() || `${sourceType === "postgresql" ? "PostgreSQL" : "MySQL"} Database`,
    source_type: sourceType,
    host: host.trim(),
    port: Number(port),
    database: database.trim(),
    username: username.trim(),
    password,
  });

  const handleTestConnection = async () => {
    if (!host || !database || !username || !password) {
      setErrorMessage("Please fill in host, database, username, and password.");
      return;
    }
    setIsTesting(true);
    setTestResult(null);
    setErrorMessage(null);

    try {
      const res = await testConnection(getParams());
      setTestResult({
        success: res.success,
        message: res.message,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Connection test failed";
      setTestResult({
        success: false,
        message: msg,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage("Please give this data source a name.");
      return;
    }
    if (!host || !database || !username || !password) {
      setErrorMessage("Please complete all connection fields.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const source = await connectDataSource(getParams());
      onConnected(source);
      onClose();
    } catch (err: any) {
      const detail =
        err?.response?.data?.detail || err?.message || "Failed to connect database";
      setErrorMessage(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#121518] rounded-2xl shadow-xl border border-[#e6e8e7] dark:border-[#20252b] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-[#f1f3f2] dark:border-[#20252b] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                Connect Live Database
              </h2>
              <p className="text-[11px] text-[#5f6663] dark:text-[#9ca5af]">
                Connect external PostgreSQL or MySQL databases for direct querying
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
          {/* Engine Selection */}
          <div>
            <label className="block text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] mb-1.5">
              Database Engine
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleTypeChange("postgresql")}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                  sourceType === "postgresql"
                    ? "border-[#10a37f] bg-[#e7f7f1]/50 dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] ring-1 ring-[#10a37f]"
                    : "border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
                }`}
              >
                <Server className="w-4 h-4 shrink-0" />
                <div className="text-left">
                  <div className="font-semibold leading-tight">PostgreSQL</div>
                  <div className="text-[10px] text-[#858c89] dark:text-[#656e77]">Port 5432 / asyncpg</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTypeChange("mysql")}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                  sourceType === "mysql"
                    ? "border-[#10a37f] bg-[#e7f7f1]/50 dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] ring-1 ring-[#10a37f]"
                    : "border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
                }`}
              >
                <Database className="w-4 h-4 shrink-0" />
                <div className="text-left">
                  <div className="font-semibold leading-tight">MySQL</div>
                  <div className="text-[10px] text-[#858c89] dark:text-[#656e77]">Port 3306 / aiomysql</div>
                </div>
              </button>
            </div>
          </div>

          {/* Connection Name */}
          <div>
            <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Production Analytics DB"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:bg-white dark:focus:bg-[#1c2127] focus:border-[#10a37f] focus:outline-none transition"
              required
            />
          </div>

          {/* Host & Port */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1">
                Host / IP
              </label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="localhost or 127.0.0.1"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:bg-white dark:focus:bg-[#1c2127] focus:border-[#10a37f] focus:outline-none transition font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1">
                Port
              </label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:bg-white dark:focus:bg-[#1c2127] focus:border-[#10a37f] focus:outline-none transition font-mono"
                required
              />
            </div>
          </div>

          {/* Database Name */}
          <div>
            <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1">
              Database Name
            </label>
            <input
              type="text"
              value={database}
              onChange={(e) => setDatabase(e.target.value)}
              placeholder="e.g. analytics_db"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:bg-white dark:focus:bg-[#1c2127] focus:border-[#10a37f] focus:outline-none transition font-mono"
              required
            />
          </div>

          {/* Username & Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="readonly_user"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:bg-white dark:focus:bg-[#1c2127] focus:border-[#10a37f] focus:outline-none transition font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 pr-9 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:bg-white dark:focus:bg-[#1c2127] focus:border-[#10a37f] focus:outline-none transition font-mono"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Security Banner */}
          <div className="p-3 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] flex items-start gap-2 text-[11px] text-[#5f6663] dark:text-[#9ca5af]">
            <Shield className="w-3.5 h-3.5 text-[#10a37f] shrink-0 mt-0.5" />
            <p>
              Credentials are encrypted with <strong>AES-256 (Fernet)</strong> before storage. AskIt enforces read-only queries with SQLGuard.
            </p>
          </div>

          {/* Test Connection Banner */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                testResult.success
                  ? "bg-[#eaf7ef] dark:bg-[#0d2820] border-[#bfe7cf] dark:border-[#134230] text-[#18864b] dark:text-[#34d399]"
                  : "bg-[#fdebed] dark:bg-[#381418] border-[#fbd5d9] dark:border-[#5a1a20] text-[#c63b43] dark:text-[#f87171]"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{testResult.message}</span>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-[#fdebed] dark:bg-[#381418] border border-[#fbd5d9] dark:border-[#5a1a20] text-[#c63b43] dark:text-[#f87171] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{errorMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#f1f3f2] dark:border-[#20252b]">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting || isSubmitting}
              className="py-2 px-3.5 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isTesting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10a37f]" />
              )}
              <span>Test Connection</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-3 rounded-lg text-xs font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isTesting}
                className="py-2 px-4 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white text-xs font-medium transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Database className="w-3.5 h-3.5" />
                )}
                <span>Connect & Save</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
