import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Previous / Next section buttons under a lesson section, naming the section they lead to.
export function LessonSectionPager({ sections, currentIndex, onSelect }) {
  const previous = sections[currentIndex - 1];
  const next = sections[currentIndex + 1];
  return (
    <nav aria-label="Lesson sections" className="flex items-stretch gap-2 border-t pt-4">
      {previous && (
        <Button
          variant="outline"
          className="h-auto max-w-[48%] justify-start py-2"
          onClick={() => onSelect(currentIndex - 1)}
        >
          <ChevronLeft aria-hidden />
          <span className="min-w-0 text-left">
            <span className="block text-xs font-normal text-muted-foreground">Previous</span>
            <span className="line-clamp-1 whitespace-normal">{previous.title}</span>
          </span>
        </Button>
      )}
      {next && (
        <Button
          className="ml-auto h-auto max-w-[60%] justify-end bg-track py-2 text-track-foreground hover:bg-track/90"
          onClick={() => onSelect(currentIndex + 1)}
        >
          <span className="min-w-0 text-right">
            <span className="block text-xs font-normal opacity-80">Next section</span>
            <span className="line-clamp-1 whitespace-normal">{next.title}</span>
          </span>
          <ChevronRight aria-hidden />
        </Button>
      )}
    </nav>
  );
}
