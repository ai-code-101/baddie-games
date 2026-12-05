export function DbDown() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="panel max-w-md p-8 text-center">
        <p className="eyebrow">Hold tight</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold uppercase">Scoreboard offline</h1>
        <p className="mt-3 text-mute">
          We can’t reach the database right now. Refresh in a moment. If it keeps happening, let the host know.
        </p>
      </div>
    </main>
  );
}
