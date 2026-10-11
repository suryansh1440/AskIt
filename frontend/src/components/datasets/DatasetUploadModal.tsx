"use client";

import React, { useState, useRef, DragEvent, ChangeEvent } from "react";
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useDatasetStore } from "@/store/useDatasetStore";

interface DatasetUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
const ALLOWED_EXTENSIONS = [".xlsx", ".xls", ".csv"];

export function DatasetUploadModal({
  isOpen,
  onClose,
  onSuccess,
}: DatasetUploadModalProps) {
  const { upload, isUploading, uploadProgress } = useDatasetStore();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploadComplete, setUploadComplete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const validateFile = (file: File): boolean => {
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setLocalError(
        `Unsupported format (${ext}). Please select an Excel (.xlsx, .xls) or CSV (.csv) file.`
      );
      return false;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setLocalError(
        `File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 100MB maximum limit.`
      );
      return false;
    }
    setLocalError(null);
    return true;
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;
    setLocalError(null);

    try {
      await upload(selectedFile);
      setUploadComplete(true);
      setTimeout(() => {
        setUploadComplete(false);
        setSelectedFile(null);
        if (onSuccess) onSuccess();
        onClose();
      }, 1000);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during upload.";
      setLocalError(msg);
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setLocalError(null);
    setUploadComplete(false);
    onClose();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#121518] rounded-2xl shadow-xl border border-[#e6e8e7] dark:border-[#20252b] w-full max-w-lg overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e8e7] dark:border-[#20252b]">
          <div>
            <h2 className="text-base font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              Upload New Dataset
            </h2>
            <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-0.5">
              Excel (.xlsx, .xls) and CSV (.csv) up to 100MB
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={isUploading}
            className="p-1 rounded-lg text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#161a1f] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* Dropzone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              dragActive
                ? "border-[#10a37f] bg-[#e7f7f1] dark:bg-[#0d2820]"
                : "border-[#d4d8d6] dark:border-[#2c333b] hover:border-[#10a37f] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f]"
            } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              onChange={handleChange}
              className="hidden"
              disabled={isUploading}
            />

            <div className="w-12 h-12 rounded-xl bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center mb-3 shadow-2xs">
              <UploadCloud className="w-6 h-6" />
            </div>

            <p className="text-sm font-medium text-[#17191c] dark:text-[#f2f4f6]">
              Click to select or drag and drop your spreadsheet
            </p>
            <p className="text-xs text-[#858c89] dark:text-[#9ca5af] mt-1">
              Supports .xlsx, .xls, .csv files up to 100MB
            </p>
          </div>

          {/* Selected File Card */}
          {selectedFile && (
            <div className="p-3.5 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-between">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-center text-[#10a37f] dark:text-[#34d399] shrink-0">
                  {selectedFile.name.endsWith(".csv") ? (
                    <FileText className="w-5 h-5 text-[#3568c8] dark:text-[#60a5fa]" />
                  ) : (
                    <FileSpreadsheet className="w-5 h-5 text-[#10a37f] dark:text-[#34d399]" />
                  )}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af]">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>

              {!isUploading && !uploadComplete && (
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-xs text-[#5f6663] dark:text-[#9ca5af] hover:text-[#c63b43] dark:hover:text-[#f87171] p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5f6663] dark:text-[#9ca5af]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f]" />
                  Uploading dataset to secure storage...
                </span>
                <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                  {uploadProgress}%
                </span>
              </div>
              <div className="w-full bg-[#e6e8e7] dark:bg-[#20252b] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#10a37f] h-full transition-all duration-300 rounded-full"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Upload Complete Banner */}
          {uploadComplete && (
            <div className="p-3 rounded-lg bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] text-[#18864b] dark:text-[#34d399] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Dataset uploaded successfully! Triggering background ingestion.</span>
            </div>
          )}

          {/* Error Message */}
          {localError && (
            <div className="p-3 rounded-lg bg-[#fdebed] dark:bg-[#381418] border border-[#fbd5d9] dark:border-[#5a1a20] text-[#c63b43] dark:text-[#f87171] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{localError}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#f7f8f8] dark:bg-[#161a1f] border-t border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-white dark:hover:bg-[#121518] border border-[#d4d8d6] dark:border-[#2c333b] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || isUploading || uploadComplete}
            className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-[#10a37f] hover:bg-[#0b8f70] transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload Dataset</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
