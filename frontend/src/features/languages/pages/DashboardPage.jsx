import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { LanguageCard } from '../components/LanguageCard';
import { LanguageComparisonTable } from '../components/LanguageComparisonTable';
import { useLanguages } from '../hooks';

export function DashboardPage() {
  const languagesQuery = useLanguages();
  const languages = languagesQuery.data;

  return (
    <>
      <PageHeader
        title="Your learning tracks"
        description="Each language is a complete, independent track with its own curriculum, assessments, coding challenges, interviews and evaluation."
      />
      <QueryState query={languagesQuery} loadingLabel="Loading tracks…" />
      {languages && (
        <div className="space-y-8">
          <div className="grid gap-6 md:grid-cols-2">
            {languages.map((language) => (
              <LanguageCard key={language.id} language={language} />
            ))}
          </div>
          <LanguageComparisonTable languages={languages} />
        </div>
      )}
    </>
  );
}
