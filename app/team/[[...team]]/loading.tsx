export default function TeamLoading() {
  return (
    <main className="min-h-screen bg-mint text-ink flex flex-col">
      <header className="w-full border-b border-line bg-white/70">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="h-7 w-28 rounded-lg bg-mint2 animate-pulse" />
          <div className="h-8 w-36 rounded-full bg-mint2 animate-pulse" />
        </div>
      </header>
      <div className="flex-1 max-w-5xl w-full mx-auto px-6 py-12">
        <div className="h-10 w-56 rounded-xl bg-mint2 animate-pulse" />
        <div className="mt-3 h-4 w-80 rounded-lg bg-mint2 animate-pulse" />
        <div className="mt-8 h-96 w-full rounded-2xl bg-white border border-line animate-pulse" />
      </div>
    </main>
  );
}
