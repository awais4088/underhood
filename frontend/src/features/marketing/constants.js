// Words of the public landing page, in one place. Writing rules: plain, confident, honest (no numbers we
// can't back up, no testimonials), and no em or en dashes in prose.

export const PUNCH_LINE = {
  lead: "Know what's under the hood.",
  follow: 'Then prove it in the interview.',
};

export const HERO_SUBHEAD =
  'Deep, structured tracks on programming languages and engineering skills, with an AI mentor at your side and an AI interviewer that checks you really get it.';

export const HERO_NOTE = 'No card needed. Nothing to install.';

// Section anchors on the landing page, also the navigation links.
export const SECTION_IDS = { howItWorks: 'how-it-works', tracks: 'tracks', features: 'features', faq: 'faq' };

export const NAV_LINKS = [
  { href: `#${SECTION_IDS.howItWorks}`, label: 'How it works' },
  { href: `#${SECTION_IDS.tracks}`, label: 'Tracks' },
  { href: `#${SECTION_IDS.faq}`, label: 'FAQ' },
];

// The quiz pass mark, as the backend sets it for every track (pass_threshold). Only used in copy here:
// the public catalog doesn't carry thresholds.
export const PASS_MARK_LABEL = '90%';

export const HOW_IT_WORKS = {
  eyebrow: 'How it works',
  title: 'One loop for every topic',
  description: 'Read it, prove it, use it, then explain it out loud. That is how knowledge sticks.',
  steps: [
    {
      title: 'Read',
      text: 'A focused lesson on how the thing really works, from the mechanism up. Ask the mentor about any line.',
    },
    {
      title: 'Pass the quiz',
      text: `Score ${PASS_MARK_LABEL} or more to complete the topic. The next topic unlocks, so gaps never pile up.`,
    },
    {
      title: 'Practice',
      text: 'Hands-on topics come with exercises. Code and SQL run right in your browser; other tasks get an AI review.',
    },
    {
      title: 'Interview',
      text: 'An AI interviewer asks about the concepts, follows up like a real one, and writes a scored report.',
    },
  ],
};

export const TRACKS_SECTION = {
  eyebrow: 'Tracks',
  title: 'Pick a track. Go deep.',
  description:
    'Each track is a complete course with its own score. Languages go down to how the runtime works; skills cover the systems around your code.',
};

export const FEATURES_SECTION = {
  eyebrow: 'Why Underhood',
  title: 'Built for understanding, not memorizing',
  description: 'Everything is designed around one question: could you explain this in an interview?',
};

export const EARLY_ACCESS = {
  title: 'Free while in early access',
  text: 'Every track, the mentor and the AI interviews are free for now. Create an account and start your first topic in a minute.',
};

export const FAQ_SECTION = { eyebrow: 'FAQ', title: 'Questions, answered' };

// The product visual in the hero: an illustration of a topic page, drawn in code. The track chip uses a
// real track from the catalog; the rest is sample content.
export const PREVIEW = {
  module: 'Module 4 · Memory',
  topic: 'References, copies and identity',
  lesson:
    'Assignment never copies an object. It binds a second name to the same object, so a change through one name shows through the other.',
  question: 'Why did changing b also change a?',
  answer: 'Both names point to one object. Assignment copied the reference, not the list.',
  diagram: ['a ---+', '     +---> [1, 2, 3, 4]', 'b ---+'],
  report: {
    verdict: 'Strong',
    score: 86,
    scores: [
      { label: 'Concepts', value: 90 },
      { label: 'Depth', value: 84 },
      { label: 'Clarity', value: 82 },
    ],
  },
};
