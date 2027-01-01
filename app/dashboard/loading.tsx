export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-mint text-ink flex flex-col">
      <header className="w-full border-b border-line bg-white/70">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="h-7 w-24 rounded-lg bg-mint2 animate-pulse" />
          <div className="h-8 w-8 rounded-full bg-mint2 animate-pulse" />
        </div>
      </header>
      <div className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 sm:py-16">
        <div className="h-11 w-56 rounded-xl bg-mint2 animate-pulse" />
        <div className="mt-3 h-4 w-72 rounded-lg bg-mint2 animate-pulse" />
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-56 rounded-2xl bg-white border border-line animate-pulse"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
