import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Jump to a lesson section, on screens too narrow for the "On this page" list.
export function LessonSectionSelect({ sections, activeIndex, onSelect }) {
  if (sections.length < 2) return null;
  return (
    <div className="xl:hidden">
      <Select value={String(activeIndex)} onValueChange={(value) => onSelect(Number(value))}>
        <SelectTrigger size="sm" className="max-w-[16rem]" aria-label="Jump to a section">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sections.map((section, index) => (
            <SelectItem key={section.id} value={String(index)}>
              {section.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
