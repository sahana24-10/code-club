export default function PageLoading() {
  return (
    <main id="main" tabIndex={-1} className="sp-loading" role="status">
      <span className="sp-loading-dot" aria-hidden="true" /> Loading…
    </main>
  );
}
