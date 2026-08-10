const foundations = [
  "PostgreSQL row-level security for tenant-scoped records",
  "Tenant memberships and enterprise-ready role definitions",
  "Auditable API keys and idempotent usage events",
  "Docker deployment behind Caddy with a database readiness probe",
];

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-950 px-6 py-16 text-slate-100">
      <section className="w-full max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl sm:p-12">
        <p className="text-sm font-semibold tracking-[0.2em] text-cyan-400 uppercase">
          Real Learning
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Enterprise SaaS platform foundation
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
          A production-oriented local deployment for building secure,
          tenant-aware customer software.
        </p>
        <ul className="mt-10 grid gap-3 text-slate-200 sm:grid-cols-2">
          {foundations.map((foundation) => (
            <li
              className="rounded-lg border border-slate-800 bg-slate-950/60 p-4"
              key={foundation}
            >
              {foundation}
            </li>
          ))}
        </ul>
        <a
          className="mt-10 inline-flex rounded-lg bg-cyan-400 px-4 py-2.5 font-semibold text-slate-950 transition hover:bg-cyan-300"
          href="/api/health"
        >
          Check service health
        </a>
      </section>
    </main>
  );
}
