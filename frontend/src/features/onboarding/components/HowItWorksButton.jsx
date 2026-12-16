import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useLanguages } from '@/features/languages/hooks';
import { HowItWorksSteps } from './HowItWorksSteps';

// "How it works" in the app header: opens the guide in a side sheet from any page.
export function HowItWorksButton() {
  const { data: languages } = useLanguages();
  const language = languages?.[0];

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="How it works" className="max-sm:size-9 max-sm:px-0">
          <CircleHelp aria-hidden />
          <span className="max-sm:hidden">How it works</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="pr-10">
          <SheetTitle className="text-lg">How Underhood works</SheetTitle>
          <SheetDescription>
            Each track (a programming language or an engineering skill) is a complete course, scored on its
            own. Every topic follows the same steps.
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {language ? (
            <HowItWorksSteps language={language} layout="list" />
          ) : (
            <p className="text-sm text-muted-foreground">Loading…</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
