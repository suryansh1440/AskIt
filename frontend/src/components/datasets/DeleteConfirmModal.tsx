"use client";

import React from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

interface DeleteConfirmModalProps {
  isOpen: boolean;
  datasetName: string;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmModal({
  isOpen,
  datasetName,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#121518] rounded-2xl shadow-xl border border-[#e6e8e7] dark:border-[#20252b] w-full max-w-md overflow-hidden flex flex-col p-6 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#fdebed] dark:bg-[#381418] text-[#c63b43] dark:text-[#f87171] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              Delete Dataset
            </h3>
            <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-0.5">
              This action cannot be undone.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] leading-relaxed bg-[#f7f8f8] dark:bg-[#161a1f] p-3 rounded-xl border border-[#e6e8e7] dark:border-[#20252b]">
          Are you sure you want to permanently delete{" "}
          <strong className="text-[#17191c] dark:text-[#f2f4f6] font-medium">{datasetName}</strong>? All
          raw spreadsheet files, parquet tables, and metadata will be permanently removed.
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1c2127] border border-[#d4d8d6] dark:border-[#2c333b] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-[#c63b43] hover:bg-[#a82d34] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <span>Delete Permanently</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
