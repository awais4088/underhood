import { PageHeader } from '@/components/layout/PageHeader';
import { ProfileSettingsForm } from '@/features/profile/components/ProfileSettingsForm';
import { PROFILE_CHANGES_NOTE } from '@/features/profile/constants';
import { AccountSection } from '../components/AccountSection';
import { DangerZoneSection } from '../components/DangerZoneSection';
import { SettingsSection } from '../components/SettingsSection';
import { SETTINGS_SECTIONS } from '../constants';

const [PROFILE_SECTION, ACCOUNT_SECTION, DANGER_SECTION] = SETTINGS_SECTIONS;

// Settings: the learning profile, the account and deleting it. A side list links to each section on
// wide screens.
export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Your learning profile and account." />
      <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-20 space-y-1 text-sm">
            {SETTINGS_SECTIONS.map((section) => (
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
            id={PROFILE_SECTION.id}
            title={PROFILE_SECTION.label}
            description={PROFILE_CHANGES_NOTE}
          >
            <ProfileSettingsForm />
          </SettingsSection>
          <AccountSection id={ACCOUNT_SECTION.id} />
          <DangerZoneSection id={DANGER_SECTION.id} />
        </div>
      </div>
    </>
  );
}
