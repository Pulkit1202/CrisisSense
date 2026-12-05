import { Activity, ShieldAlert } from 'lucide-react';

export function App() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <section className="max-w-xl w-full rounded-xl border border-slate-800 bg-slate-900/80 p-8 shadow-lg">
        <div className="flex items-center gap-3 text-cyan-400 mb-4">
          <Activity className="h-6 w-6" />
          <span className="text-xs font-semibold uppercase tracking-widest">
            Phase 1 Foundation
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white">
          CrisisSense Command Center
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Project foundation initialized (React + TypeScript + Vite + Tailwind CSS + Express API).
          Dashboard and triage modules will be implemented in subsequent phases.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <p>
            <strong>Advisory Prototype Notice:</strong> Uses synthetic patient data exclusively.
            Not clinically validated; all prioritisation decisions remain under human supervision.
          </p>
        </div>
      </section>
    </main>
  );
}

export default App;
