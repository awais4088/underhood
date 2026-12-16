import { PageHeader } from '@/components/layout/PageHeader';
import { useCurrentUser } from '@/features/auth/hooks';
import { ProfileSettingsForm } from '@/features/profile/components/ProfileSettingsForm';
import { PROFILE_CHANGES_NOTE } from '@/features/profile/constants';
import { AccountSection } from '../components/AccountSection';
import { DangerZoneSection } from '../components/DangerZoneSection';
import { SettingsSection } from '../components/SettingsSection';
import { TracksSection } from '../components/TracksSection';
import { SETTINGS_SECTIONS } from '../constants';

const sectionById = (id) => SETTINGS_SECTIONS.find((section) => section.id === id);

// Settings: the learning profile, the learner's tracks, the account and deleting it. A side list links to
// each section on wide screens. Internal users have every track, so they get no tracks section.
export function SettingsPage() {
  const user = useCurrentUser();
  const sections = SETTINGS_SECTIONS.filter((section) => !section.learnersOnly || !user.is_internal);

  return (
    <>
      <PageHeader title="Settings" description="Your learning profile, tracks and account." />
      <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-20 space-y-1 text-sm">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block rounded-md px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl space-y-8">
          <SettingsSection
            id="learning-profile"
            title={sectionById('learning-profile').label}
            description={PROFILE_CHANGES_NOTE}
          >
            <ProfileSettingsForm />
          </SettingsSection>
          {!user.is_internal && <TracksSection id="tracks" title={sectionById('tracks').label} />}
          <AccountSection id="account" />
          <DangerZoneSection id="danger-zone" />
        </div>
      </div>
    </>
  );
}
