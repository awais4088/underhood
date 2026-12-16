import { useLocation, useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguages } from '@/features/languages/hooks';
import { routes } from '@/lib/routes';
import { getLastTopic } from '@/lib/storage';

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

export function LanguageSwitcher({ currentLanguageId }) {
  const { data: languages } = useLanguages();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!languages?.length) return null;

  return (
    <Select
      value={currentLanguageId ?? ''}
      onValueChange={(languageId) => navigate(switchTarget(pathname, languageId))}
    >
      <SelectTrigger className="w-48" aria-label="Switch learning track">
        <SelectValue placeholder="Choose a track" />
      </SelectTrigger>
      <SelectContent>
        {languages.map((language) => (
          <SelectItem key={language.id} value={language.id}>
            <span className="size-2.5 rounded-full" style={{ backgroundColor: language.color }} aria-hidden />
            {language.track_name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
