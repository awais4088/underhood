import { DeleteAccountDialog } from '@/features/auth/components/DeleteAccountDialog';
import { SettingsSection } from './SettingsSection';

// Deleting the account, set apart by a dashed border. Outside a track, attention uses the neutral
// foreground: nothing is red.
export function DangerZoneSection({ id }) {
  return (
    <SettingsSection
      id={id}
      title="Danger zone"
      description="Deleting your account removes it and all your learning data right away. This can't be undone."
      className="border-dashed border-foreground/30"
    >
      <DeleteAccountDialog />
    </SettingsSection>
  );
}
