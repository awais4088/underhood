import { BookOpen, Check, ClipboardCheck, MessagesSquare } from 'lucide-react';
import { LogoMark } from '@/components/brand/LogoMark';
import { PUNCH_LINE } from '@/features/marketing/constants';

const POINTS = [
  { icon: BookOpen, text: 'Lessons that explain how things really work' },
  { icon: ClipboardCheck, text: 'Quizzes that unlock the next topic' },
  { icon: MessagesSquare, text: 'AI interviews with a scored report' },
];

// The right half of the sign-in pages: the punch line on the brand's dark panel, in both themes.
export function AuthBrandPanel() {
  return (
    <aside
      aria-hidden
      className="relative isolate hidden overflow-hidden bg-brand-deep p-12 text-slate-50 lg:flex lg:flex-col lg:justify-between"
    >
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_80%_70%_at_70%_30%,black,transparent)]" />
      <div className="absolute -top-32 -right-24 -z-10 size-[28rem] rounded-full bg-brand/25 blur-3xl" />
      <div className="absolute -bottom-40 -left-20 -z-10 size-[22rem] rounded-full bg-sky-500/15 blur-3xl" />
      <LogoMark className="size-11 ring-1 ring-white/10" />
      <div className="max-w-lg space-y-8">
        <p className="text-4xl leading-tight font-semibold tracking-tight text-balance">
          <span className="block">{PUNCH_LINE.lead}</span>
          <span className="block text-brand">{PUNCH_LINE.follow}</span>
        </p>
        <ul className="space-y-3">
          {POINTS.map((point) => (
            <li key={point.text} className="flex items-center gap-3 text-slate-300">
              <span className="flex size-8 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
                <point.icon className="size-4 text-brand" />
              </span>
              {point.text}
            </li>
          ))}
        </ul>
      </div>
      <p className="flex items-center gap-2 text-sm text-slate-400">
        <Check className="size-4 text-brand" /> Free while in early access
      </p>
    </aside>
  );
}
