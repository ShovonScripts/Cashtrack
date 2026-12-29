/**
 * The quote library. Every place that shows a quote (opening screen, Home
 * cover, morning notification) picks from here through `getDailyQuote`, so
 * they always agree on the day's quote.
 *
 * Kept free of React Native and `@/` imports so it runs under the node test
 * runner.
 */

export type QuoteTopic =
  | 'saving'
  | 'spending'
  | 'investing'
  | 'debt'
  | 'earning'
  | 'mindset'
  | 'giving'
  | 'contentment';

export const QUOTE_TOPICS: readonly { key: QuoteTopic; label: string }[] = [
  { key: 'saving', label: 'Saving' },
  { key: 'spending', label: 'Spending & Budget' },
  { key: 'investing', label: 'Investing & Wealth' },
  { key: 'debt', label: 'Debt' },
  { key: 'earning', label: 'Earning & Work' },
  { key: 'mindset', label: 'Mindset & Discipline' },
  { key: 'giving', label: 'Giving' },
  { key: 'contentment', label: 'Contentment' },
];

const TOPIC_KEYS = new Set<string>(QUOTE_TOPICS.map((topic) => topic.key));

export function isQuoteTopic(value: unknown): value is QuoteTopic {
  return typeof value === 'string' && TOPIC_KEYS.has(value);
}

export interface FinancialQuote {
  /** Stable id. Never change or reuse one: saved quotes point at it. */
  id: string;
  quote: string;
  author: string;
  /** One or more topics; the first is the main one shown as a tag. */
  topics: QuoteTopic[];
}

/** Longest quote allowed: a daily line should land in one glance. */
export const MAX_QUOTE_WORDS = 12;

/**
 * Short lines that push someone to act. Our own lines, with no known author,
 * are signed "CashTrack"; anyone else's keep their name.
 */
export const FINANCIAL_QUOTES: FinancialQuote[] = [
  {
    id: 'do-less-focus-more',
    quote: 'Do less. Focus more.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'strong-person-easy-past',
    quote: 'I have never met a strong person with an easy past.',
    author: 'Atticus',
    topics: ['mindset'],
  },
  {
    id: 'action-beats-perfection',
    quote: 'Action beats perfection.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'every-step-forward-counts',
    quote: 'Every step forward, no matter how small, counts.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'every-fall-teaches-us-to-rise',
    quote: 'Every fall teaches us to rise.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'one-goal-full-attention',
    quote: 'One goal. Full attention.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'finish-one-thing',
    quote: 'Finish one thing before you start three.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'say-no-more-often',
    quote: 'Say no more often. Your focus will thank you.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'busy-is-not-better',
    quote: 'Busy is not the same as better.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'protect-your-mornings',
    quote: 'Protect your mornings. They protect your days.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'attention-leads-life',
    quote: 'Where your attention goes, your life follows.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'less-noise-more-work',
    quote: 'Less noise. More work.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'begin-badly-improve-daily',
    quote: 'Begin badly. Improve daily.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'done-today-beats-perfect-someday',
    quote: 'Done today beats perfect someday.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'stop-waiting-start-messy',
    quote: 'Stop waiting. Start messy.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'you-need-a-start',
    quote: 'You do not need a sign. You need a start.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'five-minutes-of-doing',
    quote: 'Five minutes of doing beats an hour of planning.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'courage-comes-after',
    quote: 'Courage comes after you begin, not before.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'motion-cures-doubt',
    quote: 'Motion cures doubt.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'ordinary-tuesdays',
    quote: 'Your future is built on ordinary Tuesdays.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'discipline-finishes',
    quote: 'Motivation starts it. Discipline finishes it.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'do-it-tired',
    quote: 'Do it tired. Do it anyway.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'small-promises-kept',
    quote: 'Small promises kept build big trust in yourself.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'quiet-progress-counts',
    quote: 'Keep going. Quiet progress counts too.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'nobody-sees-the-practice',
    quote: 'Nobody sees the practice. Everybody sees the result.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'consistency-great-years',
    quote: 'Consistency turns average days into great years.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'win-the-day',
    quote: 'Win the day in front of you.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'repeat-small-things',
    quote: 'Repeat the small things until they become big.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'show-up-anyway',
    quote: 'Show up on the days you do not feel like it.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'work-you-avoid',
    quote: 'The work you avoid is the growth you need.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'survived-every-hard-day',
    quote: 'You have survived every hard day so far.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'scars-are-proof',
    quote: 'Scars are proof that you kept going.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'hard-days-strong-people',
    quote: 'Hard days build strong people.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'bend-do-not-break',
    quote: 'Bend if you must. Do not break.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'setback-is-a-lesson',
    quote: 'A setback is a lesson, not a life sentence.',
    author: 'CashTrack',
    topics: ['mindset', 'debt'],
  },
  {
    id: 'get-up-wiser',
    quote: 'Get up wiser than you fell.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'storm-passes',
    quote: 'The storm passes. The strength stays.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'losing-once',
    quote: 'Losing once is not losing forever.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'pause-and-come-back',
    quote: 'Pause when you need to. Just come back.',
    author: 'CashTrack',
    topics: ['mindset', 'contentment'],
  },
  {
    id: 'pressure-shows',
    quote: 'Pressure shows you what you are made of.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'start-again-knowing-more',
    quote: 'Start again. This time you know more.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'compete-with-yesterday',
    quote: 'Compete only with who you were yesterday.',
    author: 'CashTrack',
    topics: ['mindset', 'contentment'],
  },
  {
    id: 'version-still-coming',
    quote: 'Believe in the version of you that is still coming.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'past-does-not-limit',
    quote: 'Your past explains you. It does not limit you.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'work-is-louder',
    quote: 'Doubt is loud. Work is louder.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'outgrow-your-old-life',
    quote: 'You are allowed to outgrow your old life.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'nobody-is-coming',
    quote: 'Nobody is coming to do it for you. Begin.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'grow-your-effort',
    quote: 'Do not shrink your dream. Grow your effort.',
    author: 'CashTrack',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'small-hours',
    quote: 'Great lives are built in small hours.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'get-good-get-paid',
    quote: 'Get good. Then get paid.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'learn-what-others-avoid',
    quote: 'Learn what others avoid. Earn what others cannot.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'solve-a-bigger-problem',
    quote: 'Solve a bigger problem. Earn a bigger reward.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'results-introduce-you',
    quote: 'Let your results introduce you.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'effort-in-your-control',
    quote: 'Effort is the one thing fully in your control.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'small-savings-big-freedom',
    quote: 'Small savings. Big freedom.',
    author: 'CashTrack',
    topics: ['saving'],
  },
  {
    id: 'future-self-is-watching',
    quote: 'Save like your future self is watching.',
    author: 'CashTrack',
    topics: ['saving', 'mindset'],
  },
  {
    id: 'no-more-money-to-start',
    quote: 'You do not need more money to start. Just start.',
    author: 'CashTrack',
    topics: ['saving', 'investing'],
  },
  {
    id: 'spend-on-purpose',
    quote: 'Spend on purpose, not on impulse.',
    author: 'CashTrack',
    topics: ['spending'],
  },
  {
    id: 'own-your-money',
    quote: 'Own your money before it owns you.',
    author: 'CashTrack',
    topics: ['spending', 'mindset'],
  },
  {
    id: 'impress-yourself',
    quote: 'Impress yourself, not strangers.',
    author: 'CashTrack',
    topics: ['spending', 'contentment'],
  },
  {
    id: 'no-today-yes-future',
    quote: 'Say no today. Say yes to your future.',
    author: 'CashTrack',
    topics: ['spending', 'saving'],
  },
  {
    id: 'plant-early',
    quote: 'Plant early. Harvest longer.',
    author: 'CashTrack',
    topics: ['investing', 'saving'],
  },
  {
    id: 'invest-in-yourself',
    quote: 'Invest in yourself first. That asset never crashes.',
    author: 'CashTrack',
    topics: ['investing', 'earning'],
  },
  {
    id: 'grow-slowly-surely',
    quote: 'Grow slowly. Grow surely.',
    author: 'CashTrack',
    topics: ['investing', 'mindset'],
  },
  {
    id: 'think-in-years',
    quote: 'Think in years, not in days.',
    author: 'CashTrack',
    topics: ['investing', 'mindset'],
  },
  {
    id: 'owe-less-sleep-better',
    quote: 'Owe less. Sleep better.',
    author: 'CashTrack',
    topics: ['debt', 'contentment'],
  },
  {
    id: 'debt-is-a-chapter',
    quote: 'Debt is a chapter, not your story.',
    author: 'CashTrack',
    topics: ['debt', 'mindset'],
  },
  {
    id: 'payment-takes-life-back',
    quote: 'Every payment takes a piece of your life back.',
    author: 'CashTrack',
    topics: ['debt'],
  },
  {
    id: 'rise-then-reach-back',
    quote: 'Rise, then reach back.',
    author: 'CashTrack',
    topics: ['giving', 'earning'],
  },
  {
    id: 'small-kindness-big-echo',
    quote: 'Small kindness. Big echo.',
    author: 'CashTrack',
    topics: ['giving'],
  },
  {
    id: 'help-ask-for-nothing',
    quote: 'Help someone today. Ask for nothing.',
    author: 'CashTrack',
    topics: ['giving'],
  },
  {
    id: 'enough-is-a-superpower',
    quote: 'Enough is a superpower.',
    author: 'CashTrack',
    topics: ['contentment'],
  },
  {
    id: 'peace-is-profit',
    quote: 'Peace is also a kind of profit.',
    author: 'CashTrack',
    topics: ['contentment'],
  },
  {
    id: 'want-less-live-more',
    quote: 'Want less. Live more.',
    author: 'CashTrack',
    topics: ['contentment', 'spending'],
  },
  {
    id: 'grateful-now-grow-anyway',
    quote: 'Be grateful now. Grow anyway.',
    author: 'CashTrack',
    topics: ['contentment', 'mindset'],
  },
  {
    id: 'buffett-price-value',
    quote: 'Price is what you pay. Value is what you get.',
    author: 'Warren Buffett',
    topics: ['investing', 'spending'],
  },
  {
    id: 'franklin-little-expenses',
    quote: 'Beware of little expenses; a small leak will sink a great ship.',
    author: 'Benjamin Franklin',
    topics: ['spending', 'saving'],
  },
  {
    id: 'pasteur-prepared-mind',
    quote: 'Chance favors only the prepared mind.',
    author: 'Louis Pasteur',
    topics: ['mindset'],
  },
  {
    id: 'epictetus-few-wants',
    quote: 'Wealth consists not in having great possessions, but in having few wants.',
    author: 'Epictetus',
    topics: ['contentment'],
  },
  {
    id: 'saving-many-drops',
    quote: 'Many drops make a river.',
    author: 'Proverb',
    topics: ['saving', 'mindset'],
  },
  {
    id: 'spending-buy-cheap-buy-twice',
    quote: 'Buy cheap, buy twice.',
    author: 'Proverb',
    topics: ['spending'],
  },
  {
    id: 'investing-time-in-market',
    quote: 'Time in the market beats timing the market.',
    author: 'Proverb',
    topics: ['investing', 'mindset'],
  },
  {
    id: 'debt-out-of-danger',
    quote: 'Out of debt, out of danger.',
    author: 'Proverb',
    topics: ['debt'],
  },
  {
    id: 'debt-stop-digging',
    quote: 'If you find yourself in a hole, stop digging.',
    author: 'Proverb',
    topics: ['debt', 'spending'],
  },
  {
    id: 'earning-todays-work',
    quote: 'Today’s work is tomorrow’s harvest.',
    author: 'Proverb',
    topics: ['earning', 'investing'],
  },
  {
    id: 'giving-lift-as-you-climb',
    quote: 'Lift as you climb.',
    author: 'Proverb',
    topics: ['giving', 'earning'],
  },
  {
    id: 'giving-harvest-shared',
    quote: 'A harvest shared is a harvest doubled.',
    author: 'Proverb',
    topics: ['giving'],
  },
  {
    id: 'contentment-water-the-grass',
    quote: 'The grass is greener where you water it.',
    author: 'Proverb',
    topics: ['contentment', 'mindset'],
  },
  {
    id: 'golden-hard-luck-hard-work',
    quote: 'The only thing that overcomes hard luck is hard work.',
    author: 'Harry Golden',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'sills-no-shortcuts',
    quote: 'There are no shortcuts to any place worth going.',
    author: 'Beverly Sills',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'vangogh-series-of-small-things',
    quote: 'Great things are done by a series of small things brought together.',
    author: 'Vincent van Gogh',
    topics: ['saving', 'mindset'],
  },
  {
    id: 'proverb-fall-seven-stand-eight',
    quote: 'Fall seven times, stand up eight.',
    author: 'Japanese Proverb',
    topics: ['mindset'],
  },
  {
    id: 'winfrey-wounds-into-wisdom',
    quote: 'Turn your wounds into wisdom.',
    author: 'Oprah Winfrey',
    topics: ['mindset'],
  },
  {
    id: 'twain-courage-mastery-fear',
    quote: 'Courage is resistance to fear, mastery of fear, not absence of fear.',
    author: 'Mark Twain',
    topics: ['mindset'],
  },
  {
    id: 'roosevelt-t-do-what-you-can',
    quote: 'Do what you can, with what you have, where you are.',
    author: 'Theodore Roosevelt',
    topics: ['mindset', 'earning'],
  },
  {
    id: 'gordon-courage-like-muscle',
    quote: 'Courage is like a muscle. We strengthen it by use.',
    author: 'Ruth Gordon',
    topics: ['mindset'],
  },
  {
    id: 'nin-proportion-to-courage',
    quote: "Life shrinks or expands in proportion to one's courage.",
    author: 'Anaïs Nin',
    topics: ['mindset'],
  },
  {
    id: 'nietzsche-why-to-live',
    quote: 'He who has a why to live can bear almost any how.',
    author: 'Friedrich Nietzsche',
    topics: ['mindset'],
  },
  {
    id: 'bacon-knowledge-is-power',
    quote: 'Knowledge is power.',
    author: 'Francis Bacon',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'kennedy-dare-fail-greatly',
    quote: 'Only those who dare to fail greatly can ever achieve greatly.',
    author: 'Robert F. Kennedy',
    topics: ['mindset', 'investing'],
  },
  {
    id: 'mandela-impossible-until-done',
    quote: "It always seems impossible until it's done.",
    author: 'Nelson Mandela',
    topics: ['mindset'],
  },
  {
    id: 'emerson-peace-but-yourself',
    quote: 'Nothing can bring you peace but yourself.',
    author: 'Ralph Waldo Emerson',
    topics: ['contentment', 'mindset'],
  },
  {
    id: 'save-today-saves-tomorrow',
    quote: 'Save money today and money will save you tomorrow.',
    author: 'CashTrack',
    topics: ['saving', 'debt'],
  },
  {
    id: 'saving-start-small-today',
    quote: 'Start small. A habit you keep beats a plan you never begin.',
    author: 'CashTrack',
    topics: ['saving', 'mindset'],
  },
  {
    id: 'saving-pay-yourself-first',
    quote: 'Pay yourself first. Everything else can wait its turn.',
    author: 'CashTrack',
    topics: ['saving', 'spending'],
  },
  {
    id: 'saving-not-in-a-hurry',
    quote: 'Money grows quietly for the person who is not in a hurry.',
    author: 'CashTrack',
    topics: ['saving', 'investing'],
  },
  {
    id: 'saving-skip-one-thing',
    quote: 'Skip one small thing today and you have already saved.',
    author: 'CashTrack',
    topics: ['saving', 'spending'],
  },
  {
    id: 'spending-wait-one-day',
    quote: 'Wait one day. Most wants go quiet on their own.',
    author: 'CashTrack',
    topics: ['spending'],
  },
  {
    id: 'spending-needs-first',
    quote: 'Needs first, wants after.',
    author: 'CashTrack',
    topics: ['spending'],
  },
  {
    id: 'spending-cannot-fix-unseen',
    quote: 'You cannot fix what you never look at.',
    author: 'CashTrack',
    topics: ['spending', 'mindset'],
  },
  {
    id: 'spending-budget-is-a-map',
    quote: 'A budget is not a cage. It is a map.',
    author: 'CashTrack',
    topics: ['spending', 'mindset'],
  },
  {
    id: 'spending-money-goes-somewhere',
    quote: 'Money never disappears. It goes somewhere. Find out where.',
    author: 'CashTrack',
    topics: ['spending'],
  },
  {
    id: 'investing-slow-then-sudden',
    quote: 'Compounding is slow, then sudden. Give it years, not weeks.',
    author: 'CashTrack',
    topics: ['investing', 'mindset'],
  },
  {
    id: 'investing-boring-is-good',
    quote: 'Good investing is boring. Excitement is usually expensive.',
    author: 'CashTrack',
    topics: ['investing', 'mindset'],
  },
  {
    id: 'investing-small-and-often',
    quote: 'Small amounts invested often beat large amounts invested never.',
    author: 'CashTrack',
    topics: ['investing', 'saving'],
  },
  {
    id: 'investing-patience-is-cheap',
    quote: 'Patience is the cheapest thing you can bring to money.',
    author: 'CashTrack',
    topics: ['investing', 'mindset'],
  },
  {
    id: 'debt-smallest-first',
    quote: 'Clear the smallest debt first. Winning once makes winning easier.',
    author: 'CashTrack',
    topics: ['debt', 'mindset'],
  },
  {
    id: 'debt-free-is-a-raise',
    quote: 'The day your debt ends, you give yourself a raise.',
    author: 'CashTrack',
    topics: ['debt', 'earning'],
  },
  {
    id: 'debt-nothing-lighter',
    quote: 'Nothing feels lighter than money you no longer owe.',
    author: 'CashTrack',
    topics: ['debt', 'contentment'],
  },
  {
    id: 'debt-plan-beats-worry',
    quote: 'Worry has never paid a bill. A plan has.',
    author: 'CashTrack',
    topics: ['debt', 'mindset'],
  },
  {
    id: 'debt-mark-the-last-payment',
    quote: 'Mark the day you make the last payment. You earned it.',
    author: 'CashTrack',
    topics: ['debt', 'mindset'],
  },
  {
    id: 'earning-sharpen-the-skill',
    quote: 'Sharpen the skill and the pay follows.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'earning-rope-and-net',
    quote: 'One income is a rope. Two is a net.',
    author: 'CashTrack',
    topics: ['earning', 'saving'],
  },
  {
    id: 'earning-show-up-again',
    quote: 'Most of success is showing up again tomorrow.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'earning-be-worth-more',
    quote: 'Earn more by being worth more, not by hoping for more.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'earning-name-your-price',
    quote: 'If you never name your price, someone else will.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'earning-reputation-works',
    quote: 'Your reputation keeps working while you sleep.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'earning-time-is-capital',
    quote: 'Time is the one capital everybody starts with.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'earning-finished-work-pays',
    quote: 'Finished work pays. Almost finished does not.',
    author: 'CashTrack',
    topics: ['earning', 'mindset'],
  },
  {
    id: 'earning-ask-for-it',
    quote: 'Nobody hands you what you never asked for.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'earning-raise-your-floor',
    quote: 'Skills raise your floor, not just your ceiling.',
    author: 'CashTrack',
    topics: ['earning'],
  },
  {
    id: 'mindset-money-is-a-tool',
    quote: 'Money is a tool, not a scoreboard.',
    author: 'CashTrack',
    topics: ['mindset', 'contentment'],
  },
  {
    id: 'mindset-habits-beat-luck',
    quote: 'Habits beat luck over a long enough time.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'mindset-small-step-daily',
    quote: 'A small step every day beats a big leap once a year.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'mindset-start-before-ready',
    quote: 'Start before you feel ready. Ready comes later.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'mindset-discipline-is-kindness',
    quote: 'Discipline today is kindness to yourself tomorrow.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'mindset-mistakes-are-tuition',
    quote: 'A mistake you learn from is tuition, not loss.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'mindset-know-your-why',
    quote: 'Know why you are saving and the how gets easier.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'mindset-progress-not-perfection',
    quote: 'Progress, not perfection. Perfection never starts.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'mindset-choose-your-hard',
    quote: 'Choose your hard: saving now, or struggling later.',
    author: 'CashTrack',
    topics: ['mindset', 'saving'],
  },
  {
    id: 'mindset-one-decision-away',
    quote: 'You are always one decision away from a better month.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'mindset-calm-beats-clever',
    quote: 'Calm decisions make better money than clever ones.',
    author: 'CashTrack',
    topics: ['mindset', 'investing'],
  },
  {
    id: 'mindset-slow-is-still-progress',
    quote: 'Slow progress is still progress. Stopping is not.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'mindset-begin-again',
    quote: 'Missed a month? Begin again. The plan is not broken.',
    author: 'CashTrack',
    topics: ['mindset'],
  },
  {
    id: 'giving-kindness-returns',
    quote: 'Kindness is the one spend that always comes back.',
    author: 'CashTrack',
    topics: ['giving', 'contentment'],
  },
  {
    id: 'giving-no-gift-too-small',
    quote: 'No gift is too small for the person who receives it.',
    author: 'CashTrack',
    topics: ['giving'],
  },
  {
    id: 'giving-on-purpose',
    quote: 'Be generous on purpose, not by accident.',
    author: 'CashTrack',
    topics: ['giving', 'spending'],
  },
  {
    id: 'giving-quiet-giving',
    quote: 'The best giving makes no noise.',
    author: 'CashTrack',
    topics: ['giving'],
  },
  {
    id: 'giving-people-to-help',
    quote: 'Anyone with people to help is already rich.',
    author: 'CashTrack',
    topics: ['giving', 'contentment'],
  },
  {
    id: 'giving-need-not-be-wealthy',
    quote: 'You do not need to be wealthy to be generous.',
    author: 'CashTrack',
    topics: ['giving'],
  },
  {
    id: 'contentment-needing-less',
    quote: 'Wealth is not having more. It is needing less.',
    author: 'CashTrack',
    topics: ['contentment'],
  },
  {
    id: 'contentment-count-what-you-have',
    quote: 'Count what you have before you count what you want.',
    author: 'CashTrack',
    topics: ['contentment'],
  },
  {
    id: 'contentment-peace-over-price',
    quote: 'Choose peace of mind over the price tag.',
    author: 'CashTrack',
    topics: ['contentment', 'spending'],
  },
  {
    id: 'contentment-not-today',
    quote: 'You do not have to solve your whole life today.',
    author: 'CashTrack',
    topics: ['contentment', 'mindset'],
  },
];

const MS_PER_DAY = 86_400_000;
const EPOCH_2000 = Date.UTC(2000, 0, 1);

/** Whole local calendar days since 1 Jan 2000, so DST and the time of day never matter. */
function dayIndex(date: Date): number {
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(0, Math.floor((utc - EPOCH_2000) / MS_PER_DAY));
}

/** Small seeded random generator (mulberry32): same seed, same sequence, on every device. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Fisher–Yates shuffle using `seededRandom`, returning a new array. */
function shuffleWithSeed(items: readonly number[], seed: number): number[] {
  const out = [...items];
  const random = seededRandom(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Shuffled order of `count` slots for one round, the same on every call.
 *
 * When `count >= 2 * taken`, the topic-mixed base order is partitioned into
 * balanced slices of size at most `min(ceil(count / 3), count - 2 * taken + 1)`
 * and each slice is shuffled independently per round. That guarantees every
 * quote stays at least `2 * taken` slots apart across round boundaries, so
 * consecutive days never share a single card.
 */
function roundDeck(count: number, taken: number, round: number): number[] {
  const base = shuffleWithSeed(
    Array.from({ length: count }, (_, i) => i),
    Math.imul(count, 2_654_435_761) ^ 0x9e3779b9,
  );
  const maxGroup = Math.min(Math.ceil(count / 3), count - 2 * taken + 1);
  const groups = Math.ceil(count / Math.max(1, maxGroup));
  const result: number[] = [];
  for (let g = 0; g < groups; g += 1) {
    const start = Math.floor((g * count) / groups);
    const end = Math.floor(((g + 1) * count) / groups);
    const slice = base.slice(start, end);
    result.push(
      ...shuffleWithSeed(
        slice,
        Math.imul(round + 1, 2_654_435_761) ^ Math.imul(g + 1, 2_246_822_519) ^ count,
      ),
    );
  }
  return result;
}

/** The quotes in the chosen topics. No topics (or none valid) means every quote. */
export function getQuotePool(
  topics?: readonly QuoteTopic[] | null,
  quotes: readonly FinancialQuote[] = FINANCIAL_QUOTES,
): readonly FinancialQuote[] {
  const chosen = new Set((topics ?? []).filter(isQuoteTopic));
  if (chosen.size === 0) return quotes;
  const pool = quotes.filter((quote) => quote.topics.some((topic) => chosen.has(topic)));
  return pool.length > 0 ? pool : quotes;
}

/**
 * The lead quote for a given day. Always matches card #1 of `getDailyQuotes`,
 * so the opening screen, Home cover, morning notification and Quotes carousel
 * all agree on the day's quote.
 */
export function getDailyQuote(
  date: Date = new Date(),
  topics?: readonly QuoteTopic[] | null,
  quotes: readonly FinancialQuote[] = FINANCIAL_QUOTES,
): FinancialQuote {
  return getDailyQuotes(date, topics, DAILY_QUOTE_COUNT, quotes)[0];
}

/** How many quotes the Quotes page offers each day. */
export const DAILY_QUOTE_COUNT = 5;

/**
 * The day's set for the Quotes page. Consecutive disjoint packs of `size`
 * quotes are dealt from a block-shuffled stream so every day brings a fresh
 * set, no card repeats on consecutive days (whenever `pool.length >= 2 * size`),
 * and the whole library is cycled through before quotes come back around.
 */
export function getDailyQuotes(
  date: Date = new Date(),
  topics?: readonly QuoteTopic[] | null,
  size: number = DAILY_QUOTE_COUNT,
  quotes: readonly FinancialQuote[] = FINANCIAL_QUOTES,
): FinancialQuote[] {
  const pool = getQuotePool(topics, quotes);
  const count = pool.length;
  const taken = Math.max(0, Math.min(Math.floor(size), count));
  if (taken === 0) return [];
  if (count === 1) return [pool[0]];

  const day = dayIndex(date);
  if (taken === count) {
    return shuffleWithSeed(
      Array.from({ length: count }, (_, i) => i),
      Math.imul(day + 1, 2_654_435_761) ^ count,
    ).map((i) => pool[i]);
  }

  if (count < 2 * taken) {
    const base = shuffleWithSeed(
      Array.from({ length: count }, (_, i) => i),
      Math.imul(count, 2_654_435_761) ^ 0x9e3779b9,
    );
    return Array.from({ length: taken }, (_, i) => pool[base[(day * taken + i) % count]]);
  }

  const startSlot = day * taken;
  const result: FinancialQuote[] = [];
  let cachedRound = -1;
  let deck: number[] = [];
  for (let i = 0; i < taken; i += 1) {
    const slot = startSlot + i;
    const round = Math.floor(slot / count);
    if (round !== cachedRound) {
      deck = roundDeck(count, taken, round);
      cachedRound = round;
    }
    result.push(pool[deck[slot % count]]);
  }
  return result;
}

/** Looks a quote up by its stable id. */
export function getQuoteById(id: string): FinancialQuote | undefined {
  return FINANCIAL_QUOTES.find((quote) => quote.id === id);
}
