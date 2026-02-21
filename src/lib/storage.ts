import { Project, TimeEntry, DailySummary, DEFAULT_COLORS } from "./types";

const PROJECTS_KEY = "tt_projects";
const ENTRIES_KEY = "tt_entries";
const TIMER_KEY = "tt_active_timer";

export function getProjects(): Project[] {
  if (typeof window === "undefined") return [];
  return JSON.parse(localStorage.getItem(PROJECTS_KEY) || "[]");
}

export function saveProjects(projects: Project[]) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export function addProject(name: string): Project {
  const projects = getProjects();
  const project: Project = {
    id: crypto.randomUUID(),
    name,
    color: DEFAULT_COLORS[projects.length % DEFAULT_COLORS.length],
    totalMinutes: 0,
  };
  projects.push(project);
  saveProjects(projects);
  return project;
}

export function getEntries(): TimeEntry[] {
  if (typeof window === "undefined") return [];
  return JSON.parse(localStorage.getItem(ENTRIES_KEY) || "[]");
}

export function saveEntries(entries: TimeEntry[]) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

export function startTimer(projectId: string, description: string) {
  const timer = {
    projectId,
    description,
    startTime: new Date().toISOString(),
  };
  localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
}

export function getActiveTimer(): { projectId: string; description: string; startTime: string } | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(TIMER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function stopTimer(): TimeEntry | null {
  const timer = getActiveTimer();
  if (!timer) return null;

  const endTime = new Date();
  const startTime = new Date(timer.startTime);
  const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / 60000);

  const entry: TimeEntry = {
    id: crypto.randomUUID(),
    projectId: timer.projectId,
    description: timer.description,
    startTime: timer.startTime,
    endTime: endTime.toISOString(),
    durationMinutes,
    date: startTime.toISOString().slice(0, 10),
  };

  const entries = getEntries();
  entries.push(entry);
  saveEntries(entries);

  // Update project total
  const projects = getProjects();
  const project = projects.find((p) => p.id === timer.projectId);
  if (project) {
    project.totalMinutes += durationMinutes;
    saveProjects(projects);
  }

  localStorage.removeItem(TIMER_KEY);
  return entry;
}

export function addManualEntry(projectId: string, description: string, date: string, durationMinutes: number): TimeEntry {
  const entry: TimeEntry = {
    id: crypto.randomUUID(),
    projectId,
    description,
    startTime: new Date(`${date}T09:00:00`).toISOString(),
    durationMinutes,
    date,
  };
  const entries = getEntries();
  entries.push(entry);
  saveEntries(entries);

  const projects = getProjects();
  const project = projects.find((p) => p.id === projectId);
  if (project) {
    project.totalMinutes += durationMinutes;
    saveProjects(projects);
  }

  return entry;
}

export function deleteEntry(id: string) {
  const entries = getEntries();
  const entry = entries.find((e) => e.id === id);
  if (entry) {
    const projects = getProjects();
    const project = projects.find((p) => p.id === entry.projectId);
    if (project) {
      project.totalMinutes -= entry.durationMinutes;
      saveProjects(projects);
    }
  }
  saveEntries(entries.filter((e) => e.id !== id));
}

export function getWeekSummary(entries: TimeEntry[]): DailySummary[] {
  const now = new Date();
  const days: DailySummary[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const date = d.toISOString().slice(0, 10);
    const dayEntries = entries.filter((e) => e.date === date);
    const byProject: Record<string, number> = {};
    for (const e of dayEntries) {
      byProject[e.projectId] = (byProject[e.projectId] || 0) + e.durationMinutes;
    }
    days.push({
      date,
      entries: dayEntries,
      totalMinutes: dayEntries.reduce((s, e) => s + e.durationMinutes, 0),
      byProject,
    });
  }
  return days;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
