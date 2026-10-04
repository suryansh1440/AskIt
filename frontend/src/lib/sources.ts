import apiClient from "./apiClient";

export interface DataSource {
  id: string;
  user_id: string;
  name: string;
  source_type: "postgresql" | "mysql";
  host: string;
  port: number;
  database_name: string;
  username: string;
  status: "connected" | "error" | "disconnected";
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConnectDataSourceParams {
  name: string;
  source_type: "postgresql" | "mysql";
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export interface SchemaColumn {
  table_name: string;
  column_name: string;
  data_type: string;
}

export interface DataSourceSchema {
  source_id: string;
  source_name: string;
  database_name: string;
  schema: SchemaColumn[];
}

export async function getDataSources(): Promise<DataSource[]> {
  const res = await apiClient.get("/sources");
  return res.data;
}

export async function testConnection(
  params: ConnectDataSourceParams
): Promise<{ success: boolean; message: string; error?: string }> {
  const res = await apiClient.post("/sources/test", params);
  return res.data;
}

export async function connectDataSource(
  params: ConnectDataSourceParams
): Promise<DataSource> {
  const res = await apiClient.post("/sources/connect", params);
  return res.data;
}

export async function getDataSourceSchema(
  sourceId: string
): Promise<DataSourceSchema> {
  const res = await apiClient.get(`/sources/${sourceId}/schema`);
  return res.data;
}

export async function deleteDataSource(sourceId: string): Promise<void> {
  await apiClient.delete(`/sources/${sourceId}`);
}
