import fetch from "node-fetch";

const CLOCKIFY_API_URL =
  process.env.CLOCKIFY_API_URL || "https://api.clockify.me/api/v1";
const CLOCKIFY_API_TOKEN = process.env.CLOCKIFY_API_TOKEN || "";

interface RequestOptions {
  method?: string;
  body?: Record<string, unknown>;
  params?: Record<string, string>;
}

export async function clockifyRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, params } = options;

  let url = `${CLOCKIFY_API_URL}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }

  const headers: Record<string, string> = {
    "X-Api-Key": CLOCKIFY_API_TOKEN,
    "Content-Type": "application/json",
  };

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Clockify API error (${response.status}): ${errorText}`
    );
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

export interface ClockifyUser {
  id: string;
  name: string;
  email: string;
  activeWorkspace: string;
  defaultWorkspace: string;
  status: string;
}

export async function getCurrentUser(): Promise<ClockifyUser> {
  return clockifyRequest<ClockifyUser>("/user");
}

export interface ClockifyWorkspace {
  id: string;
  name: string;
}

export async function getWorkspaces(): Promise<ClockifyWorkspace[]> {
  return clockifyRequest<ClockifyWorkspace[]>("/workspaces");
}

export interface ClockifyProject {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  billable: boolean;
  archived: boolean;
  color: string;
}

export async function getProjects(
  workspaceId: string
): Promise<ClockifyProject[]> {
  return clockifyRequest<ClockifyProject[]>(
    `/workspaces/${workspaceId}/projects`,
    { params: { "page-size": "200" } }
  );
}

export interface ClockifyTask {
  id: string;
  name: string;
  projectId: string;
  status: string;
}

export async function getTasks(
  workspaceId: string,
  projectId: string
): Promise<ClockifyTask[]> {
  return clockifyRequest<ClockifyTask[]>(
    `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
    { params: { "page-size": "200" } }
  );
}

export interface ClockifyTag {
  id: string;
  name: string;
  workspaceId: string;
}

export async function getTags(workspaceId: string): Promise<ClockifyTag[]> {
  return clockifyRequest<ClockifyTag[]>(
    `/workspaces/${workspaceId}/tags`,
    { params: { "page-size": "200" } }
  );
}

export interface ClockifyTimeInterval {
  start: string;
  end: string | null;
  duration: string | null;
}

export interface ClockifyTimeEntry {
  id: string;
  description: string;
  billable: boolean;
  projectId: string | null;
  taskId: string | null;
  tagIds: string[];
  timeInterval: ClockifyTimeInterval;
}

export interface CreateTimeEntryPayload {
  start: string;
  end?: string;
  description?: string;
  projectId?: string;
  taskId?: string;
  tagIds?: string[];
  billable?: boolean;
}

export async function getTimeEntries(
  workspaceId: string,
  userId: string,
  options?: { start?: string; end?: string; pageSize?: string }
): Promise<ClockifyTimeEntry[]> {
  const params: Record<string, string> = {
    "page-size": options?.pageSize || "50",
  };
  if (options?.start) params.start = options.start;
  if (options?.end) params.end = options.end;

  return clockifyRequest<ClockifyTimeEntry[]>(
    `/workspaces/${workspaceId}/user/${userId}/time-entries`,
    { params }
  );
}

export async function createTimeEntry(
  workspaceId: string,
  entry: CreateTimeEntryPayload
): Promise<ClockifyTimeEntry> {
  return clockifyRequest<ClockifyTimeEntry>(
    `/workspaces/${workspaceId}/time-entries`,
    { method: "POST", body: entry as unknown as Record<string, unknown> }
  );
}

export async function updateTimeEntry(
  workspaceId: string,
  entryId: string,
  entry: Partial<CreateTimeEntryPayload>
): Promise<ClockifyTimeEntry> {
  return clockifyRequest<ClockifyTimeEntry>(
    `/workspaces/${workspaceId}/time-entries/${entryId}`,
    { method: "PUT", body: entry as unknown as Record<string, unknown> }
  );
}

export async function deleteTimeEntry(
  workspaceId: string,
  entryId: string
): Promise<void> {
  await clockifyRequest(
    `/workspaces/${workspaceId}/time-entries/${entryId}`,
    { method: "DELETE" }
  );
}
