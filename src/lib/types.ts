export interface Project {
  id: string;
  name: string;
  color: string;
  totalMinutes: number;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  description: string;
  startTime: string; // ISO
  endTime?: string; // ISO
  durationMinutes: number;
  date: string; // YYYY-MM-DD
}

export interface DailySummary {
  date: string;
  entries: TimeEntry[];
  totalMinutes: number;
  byProject: Record<string, number>;
}

export const DEFAULT_COLORS = [
  "#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#a855f7",
  "#06b6d4", "#ec4899", "#14b8a6", "#f97316", "#8b5cf6",
];
