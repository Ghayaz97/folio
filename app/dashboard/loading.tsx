export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-mint text-ink flex flex-col">
      <header className="w-full border-b border-line bg-white/70">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="h-7 w-24 rounded-lg bg-mint2 animate-pulse" />
          <div className="h-8 w-8 rounded-full bg-mint2 animate-pulse" />
        </div>
      </header>
      <div className="flex-1 max-w-2xl w-full mx-auto px-6 py-16">
        <div className="h-6 w-36 rounded-full bg-mint2 animate-pulse" />
        <div className="mt-5 h-11 w-72 rounded-xl bg-mint2 animate-pulse" />
        <div className="mt-4 h-5 w-full max-w-md rounded-lg bg-mint2 animate-pulse" />
        <div className="mt-8 h-40 w-full rounded-2xl bg-white border border-line animate-pulse" />
      </div>
    </main>
  );
}
