import { create } from "zustand";
import {
  Dataset,
  DatasetDetail,
  getDatasets,
  getDatasetDetail,
  uploadDataset,
  deleteDataset,
} from "@/lib/datasets";

interface DatasetState {
  datasets: Dataset[];
  selectedDataset: DatasetDetail | null;
  isLoading: boolean;
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;

  fetchDatasets: () => Promise<void>;
  fetchDatasetDetail: (id: string) => Promise<DatasetDetail | null>;
  upload: (file: File) => Promise<Dataset>;
  removeDataset: (id: string) => Promise<void>;
  clearSelectedDataset: () => void;
  setError: (error: string | null) => void;
}

export const useDatasetStore = create<DatasetState>((set, get) => ({
  datasets: [],
  selectedDataset: null,
  isLoading: false,
  isUploading: false,
  uploadProgress: 0,
  error: null,

  fetchDatasets: async () => {
    // Only set loading on initial fetch if empty
    if (get().datasets.length === 0) {
      set({ isLoading: true, error: null });
    }
    try {
      const datasets = await getDatasets();
      set({ datasets, isLoading: false, error: null });
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to load datasets";
      set({ error: errorMsg, isLoading: false });
    }
  },

  fetchDatasetDetail: async (id: string) => {
    try {
      const detail = await getDatasetDetail(id);
      set({ selectedDataset: detail, error: null });
      return detail;
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to fetch dataset details";
      set({ error: errorMsg });
      return null;
    }
  },

  upload: async (file: File) => {
    set({ isUploading: true, uploadProgress: 0, error: null });
    try {
      const newDataset = await uploadDataset(file, (progress) => {
        if (progress.total) {
          const pct = Math.round((progress.loaded / progress.total) * 100);
          set({ uploadProgress: pct });
        }
      });
      // Prepend the new dataset to the list
      set((state) => ({
        datasets: [newDataset, ...state.datasets.filter((d) => d.id !== newDataset.id)],
        isUploading: false,
        uploadProgress: 100,
      }));
      return newDataset;
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Upload failed";
      set({ error: errorMsg, isUploading: false, uploadProgress: 0 });
      throw err;
    }
  },

  removeDataset: async (id: string) => {
    try {
      await deleteDataset(id);
      set((state) => ({
        datasets: state.datasets.filter((d) => d.id !== id),
        selectedDataset:
          state.selectedDataset?.id === id ? null : state.selectedDataset,
      }));
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to delete dataset";
      set({ error: errorMsg });
      throw err;
    }
  },

  clearSelectedDataset: () => {
    set({ selectedDataset: null });
  },

  setError: (error: string | null) => {
    set({ error });
  },
}));
