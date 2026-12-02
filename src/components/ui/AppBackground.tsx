export function AppBackground() {
  return (
    <div aria-hidden="true" className="app-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <span className="app-blob app-blob-1" />
      <span className="app-blob app-blob-2" />
      <span className="app-blob app-blob-3" />
      <span className="app-blob app-blob-4" />
      <span className="app-dots" />
    </div>
  );
}
