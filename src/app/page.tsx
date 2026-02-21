"use client";

import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Project, TimeEntry } from "@/lib/types";
import {
  getProjects, addProject, getEntries, getActiveTimer, startTimer, stopTimer,
  addManualEntry, deleteEntry, getWeekSummary, formatDuration,
} from "@/lib/storage";

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [activeTimer, setActiveTimer] = useState<ReturnType<typeof getActiveTimer>>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showAddProject, setShowAddProject] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [timerProject, setTimerProject] = useState("");
  const [timerDesc, setTimerDesc] = useState("");
  const [manualProject, setManualProject] = useState("");
  const [manualDesc, setManualDesc] = useState("");
  const [manualDate, setManualDate] = useState(new Date().toISOString().slice(0, 10));
  const [manualHours, setManualHours] = useState("");
  const [manualMinutes, setManualMinutes] = useState("");

  const refresh = useCallback(() => {
    setProjects(getProjects());
    setEntries(getEntries());
    setActiveTimer(getActiveTimer());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Timer tick
  useEffect(() => {
    if (!activeTimer) { setElapsed(0); return; }
    const tick = () => {
      setElapsed(Math.round((Date.now() - new Date(activeTimer.startTime).getTime()) / 1000));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    addProject(projectName.trim());
    setProjectName("");
    setShowAddProject(false);
    refresh();
  };

  const handleStart = () => {
    if (!timerProject) return;
    startTimer(timerProject, timerDesc);
    setTimerDesc("");
    refresh();
  };

  const handleStop = () => {
    stopTimer();
    refresh();
  };

  const handleManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualProject) return;
    const dur = (parseInt(manualHours) || 0) * 60 + (parseInt(manualMinutes) || 0);
    if (dur <= 0) return;
    addManualEntry(manualProject, manualDesc, manualDate, dur);
    setManualDesc(""); setManualHours(""); setManualMinutes("");
    setShowManual(false);
    refresh();
  };

  const weekData = getWeekSummary(entries);
  const todayTotal = weekData[weekData.length - 1]?.totalMinutes || 0;
  const weekTotal = weekData.reduce((s, d) => s + d.totalMinutes, 0);

  const formatElapsed = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h > 0 ? h + ":" : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Time Tracker</h1>
            <p className="text-gray-500">Track time across your projects</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowManual(true)} className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg">
              + Manual Entry
            </button>
            <button onClick={() => setShowAddProject(true)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg">
              + Project
            </button>
          </div>
        </div>

        {/* Timer */}
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
          {activeTimer ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Tracking: {projects.find((p) => p.id === activeTimer.projectId)?.name}
                  {activeTimer.description && ` - ${activeTimer.description}`}
                </p>
                <p className="text-4xl font-mono font-bold text-green-600">{formatElapsed(elapsed)}</p>
              </div>
              <button onClick={handleStop} className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 text-lg font-medium">
                ⏹ Stop
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <select value={timerProject} onChange={(e) => setTimerProject(e.target.value)}
                className="rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 dark:bg-gray-800 flex-shrink-0">
                <option value="">Select project...</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input type="text" value={timerDesc} onChange={(e) => setTimerDesc(e.target.value)}
                placeholder="What are you working on?"
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 dark:bg-gray-800" />
              <button onClick={handleStart} disabled={!timerProject}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-lg font-medium">
                ▶ Start
              </button>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <p className="text-xs text-gray-500">Today</p>
            <p className="text-2xl font-bold text-blue-600">{formatDuration(todayTotal)}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <p className="text-xs text-gray-500">This Week</p>
            <p className="text-2xl font-bold text-green-600">{formatDuration(weekTotal)}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <p className="text-xs text-gray-500">Projects</p>
            <p className="text-2xl font-bold text-purple-600">{projects.length}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <p className="text-xs text-gray-500">Entries</p>
            <p className="text-2xl font-bold text-orange-600">{entries.length}</p>
          </div>
        </div>

        {/* Week Chart */}
        {weekData.some((d) => d.totalMinutes > 0) && (
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-semibold mb-4">This Week</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weekData.map((d) => ({ date: d.date.slice(5), hours: +(d.totalMinutes / 60).toFixed(1) }))}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="date" />
                <YAxis tickFormatter={(v) => `${v}h`} />
                <Tooltip formatter={(v: number) => `${v}h`} />
                <Bar dataKey="hours" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Project breakdown */}
        {projects.length > 0 && (
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-semibold mb-3">Projects</h2>
            <div className="space-y-2">
              {projects.sort((a, b) => b.totalMinutes - a.totalMinutes).map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="font-medium flex-1">{p.name}</span>
                  <span className="text-sm text-gray-500">{formatDuration(p.totalMinutes)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent entries */}
        {entries.length > 0 && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
            <div className="p-4 border-b border-gray-200 dark:border-gray-800">
              <h2 className="font-semibold">Recent Entries</h2>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {[...entries].sort((a, b) => b.startTime.localeCompare(a.startTime)).slice(0, 15).map((e) => {
                const project = projects.find((p) => p.id === e.projectId);
                return (
                  <div key={e.id} className="px-4 py-3 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: project?.color || "#ccc" }} />
                      <div>
                        <p className="text-sm font-medium">{project?.name} {e.description && `- ${e.description}`}</p>
                        <p className="text-xs text-gray-400">{e.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-mono">{formatDuration(e.durationMinutes)}</span>
                      <button onClick={() => { deleteEntry(e.id); refresh(); }} className="text-xs text-red-500">✕</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Add Project Modal */}
        {showAddProject && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowAddProject(false)}>
            <form onSubmit={handleAddProject} onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-900 rounded-xl p-6 w-full max-w-md shadow-xl space-y-4">
              <h2 className="text-xl font-bold">Add Project</h2>
              <input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Project name *"
                className="w-full rounded-lg border px-3 py-2 dark:bg-gray-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddProject(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Add</button>
              </div>
            </form>
          </div>
        )}

        {/* Manual Entry Modal */}
        {showManual && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowManual(false)}>
            <form onSubmit={handleManual} onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-900 rounded-xl p-6 w-full max-w-md shadow-xl space-y-4">
              <h2 className="text-xl font-bold">Manual Entry</h2>
              <select value={manualProject} onChange={(e) => setManualProject(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 dark:bg-gray-800">
                <option value="">Select project...</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input type="text" value={manualDesc} onChange={(e) => setManualDesc(e.target.value)} placeholder="Description"
                className="w-full rounded-lg border px-3 py-2 dark:bg-gray-800" />
              <input type="date" value={manualDate} onChange={(e) => setManualDate(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 dark:bg-gray-800" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" value={manualHours} onChange={(e) => setManualHours(e.target.value)} placeholder="Hours"
                  className="rounded-lg border px-3 py-2 dark:bg-gray-800" />
                <input type="number" value={manualMinutes} onChange={(e) => setManualMinutes(e.target.value)} placeholder="Minutes"
                  className="rounded-lg border px-3 py-2 dark:bg-gray-800" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowManual(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Add</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
