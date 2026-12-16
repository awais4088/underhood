// Words of the public landing page, in one place. Writing rules: plain, confident, honest (no numbers we
// can't back up, no testimonials), and no em or en dashes in prose.

// Outcome first: a course cut to the learner's next role. The brand line ("under the hood") is the eyebrow.
export const PUNCH_LINE = {
  lead: 'Learn exactly what',
  follow: 'your next role asks for.',
};

export const HERO_EYEBROW = "Know what's under the hood";

// The hero's sentence, naming the live tracks from the catalog ("JavaScript, Python, Databases and
// DevOps"), or generic words until it loads.
export function heroSubhead(trackNames = []) {
  const list =
    trackNames.length > 1
      ? `${trackNames.slice(0, -1).join(', ')} and ${trackNames.at(-1)}`
      : (trackNames[0] ?? 'languages and engineering skills');
  return `Tell us about yourself in a sentence. The AI builds your path through real tracks in ${list}, then quizzes and an AI interviewer prove you get it.`;
}

export const HERO_NOTE = 'Free while in early access. No card needed, nothing to install.';

// Section anchors on the landing page, also the navigation links.
export const SECTION_IDS = {
  personalPath: 'your-course',
  howItWorks: 'how-it-works',
  tracks: 'tracks',
  features: 'features',
  faq: 'faq',
};

export const NAV_LINKS = [
  { href: `#${SECTION_IDS.personalPath}`, label: 'Your course' },
  { href: `#${SECTION_IDS.howItWorks}`, label: 'How it works' },
  { href: `#${SECTION_IDS.tracks}`, label: 'Tracks' },
  { href: `#${SECTION_IDS.faq}`, label: 'FAQ' },
];

// The quiz pass mark, as the backend sets it for every track (pass_threshold). Only used in copy here:
// the public catalog doesn't carry thresholds.
export const PASS_MARK_LABEL = '90%';

export const HOW_IT_WORKS = {
  eyebrow: 'How it works',
  title: 'From one sentence to interview-ready',
  description:
    'Tell us where you are and where you want to go. Then every topic follows one loop: read it, prove it, use it, explain it out loud.',
  steps: [
    {
      title: 'Tell us about you',
      text: 'A sentence about what you do and what you want. The AI picks and orders the topics you need.',
    },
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
// "A course built around you": an example (clearly labeled) of what one sentence turns into. The counts
// are the real size of the JavaScript track; the persona and stages are illustrative.
export const PERSONAL_PATH_SECTION = {
  eyebrow: 'Personal path',
  title: 'A course built around you',
  description:
    'Nobody needs every topic to land their next role. Describe yourself once and get your own path through each track, in an order where every topic builds on the last.',
  exampleLabel: 'Example',
  persona: "Final-year CS student. I know some JavaScript and I'm applying for frontend internships.",
  reply: "Got it. I've picked the JavaScript you'll be asked about, starting from the core.",
  track: 'JavaScript',
  topicCount: 34,
  fullTopicCount: 186,
  pickedFor: 'picked for a frontend internship',
  stages: [
    { title: 'Core language', topics: 8 },
    { title: 'Functions, scope and closures', topics: 7 },
    { title: 'Async JavaScript and the event loop', topics: 7 },
    { title: 'The browser and the DOM', topics: 6 },
    { title: 'Interview prep', topics: 6 },
  ],
  topic: 'Closures',
  steps: [
    { label: 'Read', detail: 'Done' },
    { label: 'Quiz', detail: '94%' },
    { label: 'Practice', detail: '5/5 tests' },
    { label: 'Interview', detail: 'Next' },
  ],
  points: [
    {
      title: 'Your words, not a form',
      text: 'Say it how you would to a mentor. The AI asks if something is unclear.',
    },
    {
      title: 'Only what you need',
      text: 'A fresher and a senior get different paths through the same track.',
    },
    {
      title: 'Yours to change',
      text: 'Update your profile anytime; tracks you have not started are rebuilt.',
    },
  ],
};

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
