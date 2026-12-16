import { ChevronDown } from 'lucide-react';
import { Markdown } from '@/components/common/Markdown';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

// Model answers to the interview questions, one collapsed row per question.
export function IdealAnswers({ items }) {
  if (items.length === 0) return null;
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">Ideal answers</CardTitle>
      </CardHeader>
      <CardContent className="divide-y px-4">
        {items.map((item, index) => (
          <Collapsible key={index} className="group/answer py-2">
            <CollapsibleTrigger className="flex w-full items-start justify-between gap-2 rounded-sm text-left font-medium hover:underline">
              {item.question}
              <ChevronDown
                className="mt-1 size-4 shrink-0 transition-transform group-data-[state=open]/answer:rotate-180"
                aria-hidden
              />
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2">
              <Markdown className="text-sm">{item.answer}</Markdown>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </CardContent>
    </Card>
  );
}
