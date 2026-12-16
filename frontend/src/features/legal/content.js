// The Terms of Service and Privacy Policy, in one place so the wording is easy to adjust. Each section
// is a list of blocks: a string is a paragraph, an array is a bulleted list.
// Writing rules: plain words, short sections, no em or en dashes, and never claim more than is true.

export const LAST_UPDATED = '16 December 2026';
// Placeholders to fill in before launch. Shown as is, clearly marked.
export const CONTACT_EMAIL = '[contact email]';
export const JURISDICTION = '[jurisdiction]';

export const PRIVACY_POLICY = {
  title: 'Privacy Policy',
  intro:
    'Underhood is a place to learn, not a data business. This page explains, in plain words, what we keep, why, and what we never do with it.',
  sections: [
    {
      id: 'what-we-collect',
      title: 'What we collect',
      blocks: [
        [
          'Your account: your name, your email address and your password. The password is stored only as an Argon2 hash, never as the password itself.',
          'Your learning profile: your goal, experience, focus, the optional note you write for the AI, and how you heard about us.',
          'Your learning activity: your progress, quiz answers and scores, practice code and answers, interview transcripts and reports, and the last page you visited so we can bring you back to it.',
        ],
        // Confirmed: no table stores mentor messages, and the frontend keeps them in page memory only.
        'Conversations with the mentor are not saved anywhere. They live only in the open page and are gone when you close or reload it.',
      ],
    },
    {
      id: 'what-we-never-do',
      title: 'What we never do',
      blocks: [
        [
          'We never sell, rent or share your data with anyone for advertising or marketing.',
          'We show no ads.',
          'We use no analytics and no third-party trackers.',
        ],
      ],
    },
    {
      id: 'ai-provider',
      title: 'The AI provider',
      blocks: [
        'The mentor, lessons, quizzes and interviews are powered by our AI provider. It is the one outside service that processes your content, and it receives only the text needed to answer you: your questions, your answers (including practice answers you send for review), and the goal, experience, focus and note from your learning profile. Code you run in the browser stays in your browser.',
        'It never receives your name, your email address, your password or how you heard about us. It processes the text only to generate the response.',
      ],
    },
    {
      id: 'cookies-and-storage',
      title: 'Cookies and browser storage',
      blocks: [
        'We use one strictly necessary cookie to keep you signed in. It is httpOnly, so scripts on the page cannot read it.',
        'Your browser also keeps a few things for you: your preferences (such as the theme and the sidebar), unsent drafts and the last topic you opened.',
        'There are no tracking cookies, which is why there is no cookie banner.',
      ],
    },
    {
      id: 'your-code',
      title: 'Your code runs in your browser',
      blocks: [
        'Code and SQL in practice exercises run inside your browser. We keep the result of a run you submit, such as how many tests passed, along with your answer.',
      ],
    },
    {
      id: 'security',
      title: 'Security',
      blocks: [
        [
          'Passwords are hashed with Argon2.',
          'Sessions can be revoked: signing out ends the session on our side too.',
          'Connections are encrypted (HTTPS) in production.',
        ],
      ],
    },
    {
      id: 'retention-and-rights',
      title: 'How long we keep data, and your choices',
      blocks: [
        'We keep your data while your account exists. You can update your learning profile in Settings at any time.',
        'You can delete your account and all your data at any time from Settings (Delete account). Deletion is immediate and permanent.',
      ],
    },
    {
      id: 'children',
      title: 'Children',
      blocks: ['Underhood is not intended for children under 13, or under 16 in the European Union.'],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      blocks: [
        'When this policy changes we update the date at the top, and we tell signed-in learners about important changes.',
      ],
    },
    {
      id: 'contact',
      title: 'Contact',
      blocks: [`Questions about your data? Write to us at ${CONTACT_EMAIL}.`],
    },
  ],
};

export const TERMS_OF_SERVICE = {
  title: 'Terms of Service',
  intro:
    'These terms are the agreement between you and Underhood when you use the service. They are short on purpose.',
  sections: [
    {
      id: 'early-access',
      title: 'Free during early access',
      blocks: [
        'Underhood is free while it is in early access. That may change in the future; if it does, we will tell you before it affects you.',
      ],
    },
    {
      id: 'your-account',
      title: 'Your account',
      blocks: [
        'You need an account to learn on Underhood. Give a real email address, keep your password safe and do not share your account. You are responsible for what happens in it.',
      ],
    },
    {
      id: 'acceptable-use',
      title: 'Acceptable use',
      blocks: [
        'Please use Underhood the way it is meant to be used: to learn. In particular, do not:',
        [
          'abuse the service or other people;',
          'attack, probe or try to break the service or its security;',
          'scrape it or access it with bots or other automated tools;',
          'use the AI to produce harmful content;',
          'pretend to be someone else.',
        ],
      ],
    },
    {
      id: 'ai-content',
      title: 'AI-generated content',
      blocks: [
        'Lessons, quizzes, mentor answers, reviews and interviews are written by AI. AI can be wrong. The content is educational and is not professional advice.',
        'Scores and "interview-ready" are learning signals to guide your study. They are not certifications.',
      ],
    },
    {
      id: 'your-content',
      title: 'Your content',
      blocks: [
        'What you write and the code you submit stay yours. You give us permission to process them only to run the service for you.',
      ],
    },
    {
      id: 'no-warranty',
      title: 'No warranty, limited liability',
      blocks: [
        'Underhood is provided as is, without warranties of any kind. To the extent the law allows, we are not liable for indirect or consequential losses arising from your use of the service.',
      ],
    },
    {
      id: 'suspension',
      title: 'Suspending accounts',
      blocks: ['We may suspend or close accounts that break these terms.'],
    },
    {
      id: 'leaving',
      title: 'Leaving',
      blocks: [
        'You can stop using Underhood at any time, and delete your account and all your data from Settings.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      blocks: [
        'When these terms change we update the date at the top, and we tell signed-in learners about important changes. Using Underhood after a change means you accept the new terms.',
      ],
    },
    {
      id: 'law',
      title: 'Governing law',
      blocks: [`These terms are governed by the laws of ${JURISDICTION}.`],
    },
    {
      id: 'contact',
      title: 'Contact',
      blocks: [`Questions about these terms? Write to us at ${CONTACT_EMAIL}.`],
    },
  ],
};
