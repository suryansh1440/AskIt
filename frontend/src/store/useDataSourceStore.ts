import { create } from "zustand";
import { DataSource, getDataSources } from "@/lib/sources";

interface DataSourceState {
  dataSources: DataSource[];
  isLoading: boolean;
  error: string | null;
  fetchDataSources: () => Promise<void>;
}

export const useDataSourceStore = create<DataSourceState>((set, get) => ({
  dataSources: [],
  isLoading: false,
  error: null,

  fetchDataSources: async () => {
    if (get().dataSources.length === 0) {
      set({ isLoading: true, error: null });
    }
    try {
      const dataSources = await getDataSources();
      set({ dataSources, isLoading: false, error: null });
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to load data sources";
      set({ error: errorMsg, isLoading: false });
    }
  },
}));
