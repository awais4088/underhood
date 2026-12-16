import { Link } from 'react-router-dom';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { routes } from '@/lib/routes';
import { FAQ_SECTION, SECTION_IDS } from '../constants';
import { FAQ_ITEMS } from '../content';

// Common questions in an accordion. The tracks answer lists the live track names when the catalog loaded.
export function FaqSection({ tracks }) {
  return (
    <section id={SECTION_IDS.faq} aria-labelledby="faq-heading" className="scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_2fr]">
        <div className="space-y-3">
          <p className="text-sm font-semibold tracking-wide text-brand-ink uppercase">
            {FAQ_SECTION.eyebrow}
          </p>
          <h2 id="faq-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {FAQ_SECTION.title}
          </h2>
        </div>
        <Accordion type="single" collapsible className="rounded-2xl border bg-card px-5 sm:px-7">
          {FAQ_ITEMS.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger className="py-5 text-base">{item.question}</AccordionTrigger>
              <AccordionContent className="space-y-2 text-base leading-relaxed text-muted-foreground">
                <p>{item.answer}</p>
                {item.id === 'tracks' && tracks?.length > 0 && (
                  <p>Right now: {tracks.map((track) => track.name).join(', ')}.</p>
                )}
                {item.id === 'privacy' && (
                  <p>
                    <Link
                      to={routes.privacy()}
                      className="font-medium text-foreground underline underline-offset-4"
                    >
                      Read the privacy policy
                    </Link>
                  </p>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
