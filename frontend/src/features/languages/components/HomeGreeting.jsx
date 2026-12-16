// The top of Home: a greeting by first name and one line on what to do here.
const greetingFor = (hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');

export function HomeGreeting({ name, isReturning }) {
  const firstName = (name ?? '').trim().split(/\s+/)[0];
  return (
    <header className="space-y-2">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {greetingFor(new Date().getHours())}
        {firstName && `, ${firstName}`}
      </h1>
      <p className="max-w-2xl text-muted-foreground">
        {isReturning
          ? 'Pick up where you left off, or open another track.'
          : 'Pick a track to start. Each one is a complete course, scored on its own.'}
      </p>
    </header>
  );
}
