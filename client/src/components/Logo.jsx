export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary via-cyan-300 to-accent text-slate-950 shadow-glow">
        HX
      </div>
      <div>
        <p className="text-lg font-bold tracking-tight text-white">HireXplain</p>
        <p className="text-xs text-slate-400">Explainable AI hiring intelligence</p>
      </div>
    </div>
  );
}
