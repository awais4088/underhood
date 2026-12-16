// Sections of the Settings page, in order: also the page's side navigation. `learnersOnly` sections are
// left out for internal users (they have every track).
export const SETTINGS_SECTIONS = [
  { id: 'learning-profile', label: 'Learning profile' },
  { id: 'tracks', label: 'Your tracks', learnersOnly: true },
  { id: 'account', label: 'Account' },
  { id: 'danger-zone', label: 'Danger zone' },
];
