"use client";

import { useState, useEffect, useCallback, useRef } from "react";

// --- Types ---
interface Entry {
  id: string;
  name: string;
  monthlyAmount: number;
}

type Tab = "expenses" | "income";

// --- Helpers ---
const SECONDS_IN_MONTH = 30.44 * 24 * 60 * 60; // avg month
const fmt = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtRate = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 6, maximumFractionDigits: 6 });
const uid = () => Math.random().toString(36).slice(2, 9);

// --- localStorage ---
function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, val: unknown) {
  localStorage.setItem(key, JSON.stringify(val));
}

// --- Ticker Component ---
function Ticker({
  perSecond,
  label,
  color,
}: {
  perSecond: number;
  label: string;
  color: "green" | "red";
}) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    startRef.current = Date.now();
    setElapsed(0);
  }, [perSecond]);

  useEffect(() => {
    if (perSecond === 0) return;
    const id = setInterval(() => {
      setElapsed((Date.now() - startRef.current) / 1000);
    }, 50);
    return () => clearInterval(id);
  }, [perSecond]);

  const accumulated = perSecond * elapsed;
  const colorClass = color === "green" ? "text-green-400 pulse-green" : "text-red-400 pulse-red";

  return (
    <div className="text-center">
      <p className="text-xs uppercase tracking-widest text-neutral-500 mb-1">{label}</p>
      <p className={`text-5xl md:text-7xl font-bold tabular-nums ${colorClass}`}>
        ${fmt(accumulated)}
      </p>
      <p className="text-sm text-neutral-500 mt-2">
        ${fmtRate(perSecond)} /sec &nbsp;·&nbsp; ${fmt(perSecond * 3600)} /hr &nbsp;·&nbsp; $
        {fmt(perSecond * SECONDS_IN_MONTH)} /mo
      </p>
    </div>
  );
}

// --- Entry Form ---
function EntryForm({
  onAdd,
  placeholder,
}: {
  onAdd: (name: string, amount: number) => void;
  placeholder: string;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const submit = () => {
    const n = parseFloat(amount);
    if (!name.trim() || isNaN(n) || n <= 0) return;
    onAdd(name.trim(), n);
    setName("");
    setAmount("");
  };

  return (
    <div className="flex gap-2">
      <input
        className="flex-1 bg-[var(--surface)] border border-[var(--border)] rounded px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
        placeholder={placeholder}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <input
        className="w-32 bg-[var(--surface)] border border-[var(--border)] rounded px-3 py-2 text-sm text-right focus:outline-none focus:border-neutral-500"
        placeholder="$/month"
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button
        onClick={submit}
        className="bg-neutral-800 hover:bg-neutral-700 border border-[var(--border)] rounded px-4 py-2 text-sm transition-colors"
      >
        +
      </button>
    </div>
  );
}

// --- Entry List ---
function EntryList({
  entries,
  onRemove,
  color,
}: {
  entries: Entry[];
  onRemove: (id: string) => void;
  color: "green" | "red";
}) {
  if (entries.length === 0)
    return <p className="text-neutral-600 text-sm text-center py-4">No entries yet</p>;

  const textColor = color === "green" ? "text-green-400" : "text-red-400";

  return (
    <div className="space-y-1">
      {entries.map((e) => (
        <div
          key={e.id}
          className="flex items-center justify-between bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] rounded px-3 py-2 text-sm group transition-colors"
        >
          <span className="text-neutral-300">{e.name}</span>
          <div className="flex items-center gap-3">
            <span className={textColor}>${fmt(e.monthlyAmount)}/mo</span>
            <span className="text-neutral-600 text-xs">
              ${fmtRate(e.monthlyAmount / SECONDS_IN_MONTH)}/s
            </span>
            <button
              onClick={() => onRemove(e.id)}
              className="text-neutral-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// --- Main ---
export default function Home() {
  const [expenses, setExpenses] = useState<Entry[]>([]);
  const [income, setIncome] = useState<Entry[]>([]);
  const [tab, setTab] = useState<Tab>("expenses");
  const [loaded, setLoaded] = useState(false);

  // Load from localStorage
  useEffect(() => {
    setExpenses(load("burn-expenses", []));
    setIncome(load("burn-income", []));
    setLoaded(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (loaded) save("burn-expenses", expenses);
  }, [expenses, loaded]);
  useEffect(() => {
    if (loaded) save("burn-income", income);
  }, [income, loaded]);

  const addExpense = useCallback((name: string, amount: number) => {
    setExpenses((prev) => [...prev, { id: uid(), name, monthlyAmount: amount }]);
  }, []);

  const addIncome = useCallback((name: string, amount: number) => {
    setIncome((prev) => [...prev, { id: uid(), name, monthlyAmount: amount }]);
  }, []);

  const removeExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const removeIncome = useCallback((id: string) => {
    setIncome((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const totalExpensePerSec = expenses.reduce((s, e) => s + e.monthlyAmount, 0) / SECONDS_IN_MONTH;
  const totalIncomePerSec = income.reduce((s, e) => s + e.monthlyAmount, 0) / SECONDS_IN_MONTH;
  const netPerSec = totalIncomePerSec - totalExpensePerSec;

  if (!loaded) return null;

  return (
    <main className="min-h-screen flex flex-col">
      {/* Tickers */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8 px-4 py-12">
        {/* Net */}
        {(totalExpensePerSec > 0 || totalIncomePerSec > 0) && (
          <div className="text-center mb-4">
            <p className="text-xs uppercase tracking-widest text-neutral-500 mb-1">Net Cash Flow</p>
            <p
              className={`text-3xl md:text-5xl font-bold tabular-nums ${
                netPerSec >= 0 ? "text-green-400" : "text-red-400"
              }`}
            >
              {netPerSec >= 0 ? "+" : "-"}${fmtRate(Math.abs(netPerSec))}/sec
            </p>
            <p className="text-sm text-neutral-500 mt-1">
              {netPerSec >= 0 ? "+" : "-"}${fmt(Math.abs(netPerSec * SECONDS_IN_MONTH))}/mo
            </p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-12 w-full max-w-4xl">
          <Ticker perSecond={totalExpensePerSec} label="Burning (Salaries)" color="red" />
          <Ticker perSecond={totalIncomePerSec} label="Earning (Income)" color="green" />
        </div>
      </div>

      {/* Panel */}
      <div className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-2xl mx-auto px-4 py-6">
          {/* Tabs */}
          <div className="flex gap-1 mb-4 bg-[var(--surface)] rounded p-1">
            <button
              onClick={() => setTab("expenses")}
              className={`flex-1 py-2 text-sm rounded transition-colors ${
                tab === "expenses"
                  ? "bg-neutral-800 text-white"
                  : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              💸 Salaries ({expenses.length})
            </button>
            <button
              onClick={() => setTab("income")}
              className={`flex-1 py-2 text-sm rounded transition-colors ${
                tab === "income"
                  ? "bg-neutral-800 text-white"
                  : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              💰 Income ({income.length})
            </button>
          </div>

          {tab === "expenses" ? (
            <>
              <EntryForm onAdd={addExpense} placeholder="Employee name" />
              <div className="mt-3">
                <EntryList entries={expenses} onRemove={removeExpense} color="red" />
              </div>
            </>
          ) : (
            <>
              <EntryForm onAdd={addIncome} placeholder="Income source" />
              <div className="mt-3">
                <EntryList entries={income} onRemove={removeIncome} color="green" />
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
