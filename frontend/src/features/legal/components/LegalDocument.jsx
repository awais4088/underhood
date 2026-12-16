import { LAST_UPDATED } from '../content';

// A legal page: title, date, a table of contents linking to each section, then the sections. Blocks are
// paragraphs (strings) or bulleted lists (arrays), from content.js.
export function LegalDocument({ document }) {
  return (
    <article className="mx-auto max-w-[70ch] px-4 py-14 sm:px-6 sm:py-20">
      <header className="space-y-3 border-b pb-8">
        <p className="text-sm font-semibold tracking-wide text-brand-ink uppercase">Legal</p>
        <h1 className="text-4xl font-semibold tracking-tight">{document.title}</h1>
        <p className="text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
        <p className="text-lg text-pretty text-muted-foreground">{document.intro}</p>
      </header>
      <nav aria-labelledby="legal-contents" className="my-8 rounded-xl border bg-muted/30 p-5">
        <h2 id="legal-contents" className="text-sm font-semibold">
          Contents
        </h2>
        <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {document.sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="text-muted-foreground hover:text-foreground hover:underline"
              >
                {index + 1}. {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="space-y-10">
        {document.sections.map((section, index) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="scroll-mt-20 space-y-3"
          >
            <h2 id={`${section.id}-title`} className="text-xl font-semibold tracking-tight">
              {index + 1}. {section.title}
            </h2>
            {section.blocks.map((block, blockIndex) =>
              Array.isArray(block) ? (
                <ul
                  key={blockIndex}
                  className="list-disc space-y-1.5 pl-5 leading-relaxed text-muted-foreground marker:text-brand-ink"
                >
                  {block.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={blockIndex} className="leading-relaxed text-muted-foreground">
                  {block}
                </p>
              ),
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
