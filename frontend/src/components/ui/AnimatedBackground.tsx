"use client";

export function AnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl animate-float" />
      <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl animate-float-delayed" />
      <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl animate-pulse-glow" />
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
        style={{
          backgroundImage: `linear-gradient(rgba(99,102,241,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.5) 1px, transparent 1px)`,
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}
