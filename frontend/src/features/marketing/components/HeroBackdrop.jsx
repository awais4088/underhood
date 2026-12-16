// Decoration behind the hero: a faint grid, a glow in the brand color and soft blobs in the tracks'
// colors (from the catalog, so no track is hard-coded). Purely visual.
const BLOB_POSITIONS = [
  'top-[18%] -left-24',
  'top-[8%] -right-20',
  'top-[55%] left-[12%]',
  'top-[48%] right-[8%]',
];

export function HeroBackdrop({ tracks = [] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)] bg-[size:48px_48px] opacity-60" />
      <div className="absolute top-[-14rem] left-1/2 h-[34rem] w-[min(64rem,120vw)] -translate-x-1/2 rounded-full bg-brand/25 blur-3xl dark:bg-brand/15" />
      {tracks.slice(0, BLOB_POSITIONS.length).map((track, index) => (
        <div
          key={track.id}
          className={`absolute size-72 rounded-full opacity-[0.13] blur-3xl dark:opacity-[0.12] ${BLOB_POSITIONS[index]}`}
          style={{ backgroundColor: track.color }}
        />
      ))}
    </div>
  );
}
