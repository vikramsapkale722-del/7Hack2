/**
 * Sample Study Materials (Replaceable Data Module)
 * Backend integration point: Replace with Supabase `materials` table queries.
 */

export const SAMPLE_MATERIALS = [
  {
    id: 'mat-neural-nets',
    title: 'Neural Networks & Backpropagation',
    subject: 'Computer Science',
    sourceType: 'YouTube',
    sourceLabel: 'YouTube Lecture (18:42)',
    sourceDetail: 'youtube.com/watch?v=aircAruvnKk',
    createdAt: '2026-12-03',
    durationOrSize: '18 min video',
    flashcardCount: 6,
    quizCount: 6,
    mastery: 78,
    tags: ['Deep Learning', 'Calculus', 'AI Foundations'],
    description:
      'Intuitive breakdown of perceptrons, activation functions, loss surfaces, gradient descent, and the chain rule in backpropagation.'
  },
  {
    id: 'mat-cellular-resp',
    title: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    sourceType: 'PDF',
    sourceLabel: 'Chapter_09_Cellular_Respiration.pdf',
    sourceDetail: '4.2 MB • 24 pages',
    createdAt: '2026-12-01',
    durationOrSize: '4.2 MB PDF',
    flashcardCount: 6,
    quizCount: 6,
    mastery: 64,
    tags: ['Biochemistry', 'Metabolism', 'Exam Core'],
    description:
      'Step-by-step metabolic pathway covering glycolysis, pyruvate oxidation, the Krebs cycle, and oxidative phosphorylation.'
  },
  {
    id: 'mat-macroeconomics',
    title: 'Macroeconomic Policy & Inflation',
    subject: 'Economics',
    sourceType: 'PPTX',
    sourceLabel: 'Lecture_05_Monetary_Fiscal_Policy.pptx',
    sourceDetail: '6.8 MB • 38 slides',
    createdAt: '2026-11-28',
    durationOrSize: '6.8 MB PPTX',
    flashcardCount: 6,
    quizCount: 6,
    mastery: 85,
    tags: ['Monetary Policy', 'AD-AS Model', 'Central Banking'],
    description:
      'How central banks and governments manage inflation, interest rates, aggregate demand, and Phillips Curve trade-offs.'
  },
  {
    id: 'mat-indian-const',
    title: 'Constitutional Law & Fundamental Rights',
    subject: 'Civics & Law',
    sourceType: 'DOCX',
    sourceLabel: 'Fundamental_Rights_Articles_12_35.docx',
    sourceDetail: '1.9 MB • 16 pages',
    createdAt: '2026-11-25',
    durationOrSize: '1.9 MB DOCX',
    flashcardCount: 6,
    quizCount: 6,
    mastery: 52,
    tags: ['Articles 12–35', 'Writ Jurisdiction', 'Constitutional Law'],
    description:
      'Structured guide to Right to Equality, Right to Freedom, Constitutional Remedies (Article 32), and landmark judicial doctrines.'
  }
];

export const WEEKLY_ACTIVITY_SAMPLE = [
  { day: 'Mon', minutes: 45, cards: 14 },
  { day: 'Tue', minutes: 65, cards: 22 },
  { day: 'Wed', minutes: 35, cards: 10 },
  { day: 'Thu', minutes: 80, cards: 28 },
  { day: 'Fri', minutes: 55, cards: 18 },
  { day: 'Sat', minutes: 90, cards: 32 },
  { day: 'Sun', minutes: 50, cards: 16 }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Sample Quiz Ready',
    message: '6 MCQ practice questions available for Neural Networks & Backpropagation.',
    time: '10m ago',
    route: '#/quiz',
    read: false
  },
  {
    id: 'notif-2',
    title: 'Flashcards Due (Demo)',
    message: '4 cards marked for review in Cellular Respiration & ATP Synthesis.',
    time: '2h ago',
    route: '#/flashcards',
    read: false
  },
  {
    id: 'notif-3',
    title: 'Demo Mode Active',
    message: 'All materials and responses are pre-built sample content with local progress only.',
    time: 'Today',
    route: '#/settings',
    read: true
  }
];

export const DEFAULT_PLANNER_TASKS = [
  {
    id: 'task-1',
    title: 'Review Backpropagation Chain Rule Notes',
    subject: 'Computer Science',
    day: 'Mon',
    time: '09:00',
    priority: 'High',
    completed: true
  },
  {
    id: 'task-2',
    title: 'Complete 6 Flashcards on ATP Synthase',
    subject: 'Biology',
    day: 'Tue',
    time: '18:30',
    priority: 'Medium',
    completed: false
  },
  {
    id: 'task-3',
    title: 'Attempt Monetary Policy MCQ Quiz',
    subject: 'Economics',
    day: 'Wed',
    time: '16:00',
    priority: 'Medium',
    completed: true
  },
  {
    id: 'task-4',
    title: 'Revise Articles 14–21 & Writ Petitions',
    subject: 'Civics & Law',
    day: 'Thu',
    time: '20:00',
    priority: 'High',
    completed: false
  },
  {
    id: 'task-5',
    title: 'Weekly Quick Revision Sheet Check',
    subject: 'General',
    day: 'Sat',
    time: '11:00',
    priority: 'Low',
    completed: false
  }
];

