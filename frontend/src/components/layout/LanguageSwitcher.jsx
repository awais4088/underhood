import { useLocation, useNavigate } from 'react-router-dom';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useEnrolledTracks } from '@/features/languages/hooks';
import { groupTracksByKind } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { getLastTopic } from '@/lib/storage';
import { cn } from '@/lib/utils';

// Where to go when switching to another track: stay in the same section, and on a
// topic page return to the last topic visited in the other track.
function switchTarget(currentPath, targetLanguageId) {
  const section = currentPath.split('/')[2];
  if (section === 'interviews') return routes.interviewCenter(targetLanguageId);
  if (section === 'topics' || section === 'assessments') {
    const lastTopicId = getLastTopic(targetLanguageId);
    return lastTopicId ? routes.topic(targetLanguageId, lastTopicId) : routes.track(targetLanguageId);
  }
  return routes.track(targetLanguageId);
}

// Track picker (the learner's tracks; every track for the team) showing each track's name and accent dot, grouped into Languages and Skills. Sizes to its content unless a width is
// given (the track sidebar makes it full width).
export function LanguageSwitcher({ currentLanguageId, className }) {
  const { data: languages } = useEnrolledTracks();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!languages?.length) return null;

  return (
    <Select
      value={currentLanguageId ?? ''}
      onValueChange={(languageId) => navigate(switchTarget(pathname, languageId))}
    >
      <SelectTrigger
        className={cn('w-auto max-w-full *:data-[slot=select-value]:line-clamp-none', className)}
        aria-label="Switch learning track"
      >
        <SelectValue placeholder="Open a track" />
      </SelectTrigger>
      <SelectContent>
        {groupTracksByKind(languages).map((group) => (
          <SelectGroup key={group.kind}>
            <SelectLabel>{group.label}</SelectLabel>
            {group.tracks.map((language) => (
              <SelectItem key={language.id} value={language.id}>
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: language.color }}
                  aria-hidden
                />
                {language.name}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
