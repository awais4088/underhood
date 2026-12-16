// Longer landing page copy: the feature grid and the FAQ. Same writing rules as constants.js.
import { BrainCircuit, ChartNoAxesColumn, LockOpen, MessageSquareText, MonitorPlay, Mic } from 'lucide-react';
import { PASS_MARK_LABEL } from './constants';

export const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'An AI mentor on every page',
    text: 'Ask about any line of a lesson. Answers stay short and draw text diagrams when a picture helps.',
  },
  {
    icon: Mic,
    title: 'Interviews about concepts',
    text: 'No trivia quiz. The AI interviewer probes why and how, then writes a scored report with what to work on.',
  },
  {
    icon: MonitorPlay,
    title: 'Runs in your browser',
    text: 'Code and SQL run right in the page, against real tests. There is nothing to install or configure.',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'An honest track score',
    text: 'Quizzes, interviews and practice add up to one score per track. While data is thin, it says so.',
  },
  {
    icon: LockOpen,
    title: 'Topics unlock in order',
    text: `Pass a topic's quiz to open the next one, so every topic builds on solid ground.`,
  },
  {
    icon: BrainCircuit,
    title: 'Depth over breadth',
    text: 'Lessons explain the mechanism behind a feature: the part interviewers ask about and tutorials skip.',
  },
];

// `answer` is plain text; the Tracks answer gets the live track names added by the FAQ section.
export const FAQ_ITEMS = [
  {
    id: 'free',
    question: 'Is it free?',
    answer:
      'Yes. Underhood is in early access and everything is free for now. You only need an email address to create an account.',
  },
  {
    id: 'install',
    question: 'Do I need to install anything?',
    answer:
      'No. Lessons, quizzes and interviews happen in the browser, and so does your code: exercises run right in the page.',
  },
  {
    id: 'path',
    question: 'How is my path chosen?',
    answer:
      'You describe yourself in your own words: what you do, your experience and what you want. The AI turns that into a level, a goal and a focus, then picks the topics of each track you need and keeps them in curriculum order, so every topic builds on the ones before it. It also tells you, in a few sentences, why it chose them.',
  },
  {
    id: 'change',
    question: 'Can I change it?',
    answer:
      "Yes. Edit your learning profile in Settings at any time. Tracks you haven't started get a new path for the new profile; tracks you've already started keep theirs, so your progress never moves under you. You can also add or remove tracks.",
  },
  {
    id: 'tracks',
    question: 'Which tracks are there?',
    answer:
      'Programming languages and engineering skills. Each one is a complete course, from the basics to the internals, with its own score.',
  },
  {
    id: 'score',
    question: 'How is my score calculated?',
    answer: `A topic is complete when you score ${PASS_MARK_LABEL} or more on its quiz. Your track score combines your quiz, interview and practice results, weighted. Parts with no data yet are left out rather than counted as zero, and the score is marked as an early estimate until there is enough to go on.`,
  },
  {
    id: 'ai',
    question: 'What does the AI do?',
    answer:
      'It builds your learning path from what you tell us, writes each lesson the first time a topic is opened, writes and grades quizzes, answers your questions as the mentor, reviews practice tasks that cannot run in the browser, and runs and scores your mock interviews. AI can make mistakes, so treat it as a study partner, not an authority.',
  },
  {
    id: 'privacy',
    question: 'Is my data private?',
    answer:
      'Yes. We never sell or share your data, and there are no ads or trackers. To answer you, the AI receives only the text it needs, never your name, email or password. The privacy policy has the details.',
  },
];
