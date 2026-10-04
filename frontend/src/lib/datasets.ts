import apiClient from "./apiClient";

export type DatasetStatus = "uploaded" | "processing" | "ready" | "error";

export interface Dataset {
  id: string;
  name: string;
  original_filename: string;
  file_type: "xlsx" | "xls" | "csv" | string;
  size_bytes: number;
  status: DatasetStatus;
  row_count: number | null;
  column_count: number | null;
  created_at: string;
}

export interface DatasetDetail extends Dataset {
  file_key: string;
  download_url: string | null;
}

export interface ColumnProfile {
  name: string;
  dtype: string;
  null_count: number;
  null_pct: number;
  unique_count: number;
  min_value: string | null;
  max_value: string | null;
  top_values: string[];
  is_likely_id: boolean;
  is_likely_date: boolean;
  is_likely_numeric_metric: boolean;
}

export interface DataProfile {
  dataset_id: string;
  row_count: number;
  column_count: number;
  duplicate_rows: number;
  columns: ColumnProfile[];
  warnings: string[];
}

export type SemanticColumnType = "metric" | "dimension" | "identifier" | "date" | "text" | "unknown";
export type AggregationType = "sum" | "avg" | "count" | "max" | "min" | "none";

export interface SemanticColumn {
  name: string;
  label: string;
  description: string;
  column_type: SemanticColumnType;
  aggregation: AggregationType;
  aliases?: string[];
  is_verified: boolean;
}

export interface SemanticLayer {
  dataset_id: string;
  columns: SemanticColumn[];
  sample_questions?: string[];
}

export interface MessageResponse {
  message: string;
}

/**
 * Fetch semantic layer business definitions for a dataset.
 */
export async function getSemanticLayer(datasetId: string): Promise<SemanticLayer> {
  const { data } = await apiClient.get<SemanticLayer>(`/datasets/${datasetId}/semantic-layer`);
  return data;
}

/**
 * Auto-enrich semantic layer using OpenAI Copilot.
 */
export async function aiEnrichSemanticLayer(datasetId: string): Promise<SemanticLayer> {
  const { data } = await apiClient.post<SemanticLayer>(
    `/datasets/${datasetId}/semantic-layer/ai-enrich`
  );
  return data;
}

/**
 * Update and verify semantic layer definitions for a dataset.
 */
export async function updateSemanticLayer(
  datasetId: string,
  columns: SemanticColumn[],
  sample_questions?: string[]
): Promise<SemanticLayer> {
  const { data } = await apiClient.put<SemanticLayer>(
    `/datasets/${datasetId}/semantic-layer`,
    { columns, sample_questions: sample_questions || [] }
  );
  return data;
}

/**
 * List all datasets for the authenticated user.
 */
export async function getDatasets(): Promise<Dataset[]> {
  const { data } = await apiClient.get<Dataset[]>("/datasets");
  return data;
}

/**
 * Fetch detailed metadata and presigned download URL for a dataset.
 */
export async function getDatasetDetail(datasetId: string): Promise<DatasetDetail> {
  const { data } = await apiClient.get<DatasetDetail>(`/datasets/${datasetId}`);
  return data;
}

/**
 * Fetch automated statistical data quality profile for a dataset.
 */
export async function getDatasetProfile(datasetId: string): Promise<DataProfile> {
  const { data } = await apiClient.get<DataProfile>(`/datasets/${datasetId}/profile`);
  return data;
}

/**
 * Upload an Excel (.xlsx, .xls) or CSV (.csv) file.
 */
export async function uploadDataset(
  file: File,
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void
): Promise<Dataset> {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await apiClient.post<Dataset>("/datasets/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress && progressEvent.total) {
        onUploadProgress({
          loaded: progressEvent.loaded,
          total: progressEvent.total,
        });
      }
    },
  });

  return data;
}

/**
 * Delete a dataset by ID.
 */
export async function deleteDataset(datasetId: string): Promise<MessageResponse> {
  const { data } = await apiClient.delete<MessageResponse>(`/datasets/${datasetId}`);
  return data;
}
