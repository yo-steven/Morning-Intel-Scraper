require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const app = express();

app.set('trust proxy', 1);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Session ──────────────────────────────────────────────────────────────────
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

// ─── Rate limiters ────────────────────────────────────────────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { error: 'Rate limit hit — max 20 generates per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Auth ─────────────────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (req.session?.authenticated) return next();
  res.redirect('/login');
}

app.get('/login', (req, res) => {
  if (req.session?.authenticated) return res.redirect('/');
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.post('/login', loginLimiter, (req, res) => {
  const { username, password } = req.body;
  if (username === process.env.PORTAL_USER && password === process.env.PORTAL_PASS) {
    req.session.authenticated = true;
    return res.redirect('/');
  }
  res.redirect('/login?error=1');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.use(requireAuth);
app.use(express.static(path.join(__dirname, 'public')));

// ─── Channels ─────────────────────────────────────────────────────────────────
const CHANNELS = [
  // ── DEFAULTS (5) ──────────────────────────────────────────────────────────
  {
    handle: 'Fireship',
    name: 'Fireship',
    category: 'Coding',
    isDefault: true,
    bio: 'Jeff Delaney. The fastest dev news on YouTube. "100 Seconds of Code" and "The Code Report" cover new frameworks, AI coding tools, and breaking tech in under 5 minutes. First to cover Cursor, Bun, Bun, and every new tool that matters to builders.'
  },
  {
    handle: 'mreflow',
    name: 'Matt Wolfe',
    category: 'AI News',
    isDefault: true,
    bio: 'Weekly AI tool roundups every single week without fail. Runs FutureTools.io. Covers new SaaS launches and AI tools the day they drop. Best channel for knowing what shipped this week in the AI product space.'
  },
  {
    handle: 'gregisenberg',
    name: 'Greg Isenberg',
    category: 'Startup',
    isDefault: true,
    bio: 'Startup ideas and builder tools through an entrepreneur lens. Was early on v0, Bolt, and Lovable before mainstream coverage. Turns emerging AI tools into business opportunity breakdowns. One of the best for spotting what founders are actually building with.'
  },
  {
    handle: 't3dotgg',
    name: 'Theo (t3.gg)',
    category: 'Coding',
    isDefault: true,
    bio: 'Cuts through JavaScript/TypeScript/web tooling hype faster than anyone. Opinionated, accurate takes on Next.js, React, Bun, and the full-stack ecosystem. When he calls something out as bad or good, builders listen.'
  },
  {
    handle: 'WesRoth',
    name: 'Wes Roth',
    category: 'AI News',
    isDefault: true,
    bio: 'Fast AI commentary with a business and strategy angle. Covers OpenAI, Anthropic, Google, and xAI releases within hours of announcement. Explains what new model releases actually mean for builders and entrepreneurs in plain terms.'
  },

  // ── NON-DEFAULTS — EXISTING (13) ─────────────────────────────────────────
  {
    handle: 'TheAIGrid',
    name: 'The AI Grid',
    category: 'AI News',
    isDefault: false,
    bio: 'In-depth demos of the newest AI software before mainstream coverage. Goes hands-on with tools to show real capabilities, not just marketing claims. Great for evaluating which new AI product is actually worth your time.'
  },
  {
    handle: 'JackHerrington',
    name: 'Jack Herrington',
    category: 'Coding',
    isDefault: false,
    bio: 'Principal engineer-level frontend coverage. First to deep-dive new React patterns, Next.js features, and emerging web frameworks. Senior-level content that explains why architectural choices matter, not just how to do them.'
  },
  {
    handle: 'lexfridman',
    name: 'Lex Fridman',
    category: 'Deep Tech',
    isDefault: false,
    bio: 'Long-form interviews with AI researchers, founders, and scientists at the frontier. Guests include Sam Altman, Elon Musk, Andrej Karpathy, and top researchers. Best channel for understanding where technology is heading 2-3 years out.'
  },
  {
    handle: 'TwoMinutePapers',
    name: 'Two Minute Papers',
    category: 'Research',
    isDefault: false,
    bio: 'Károly Zsolnai-Fehér breaks down the most important AI research papers in 2-5 minutes with clear visuals. 1.7M subscribers. Spot major AI capability breakthroughs 3-6 months before they ship in products.'
  },
  {
    handle: 'AssemblyAI',
    name: 'AssemblyAI',
    category: 'AI Tools',
    isDefault: false,
    bio: 'Developer-focused AI content covering new model releases and APIs with hands-on tutorials. Same-day coverage of major AI announcements. Strong on speech, transcription, and NLP tooling for builders.'
  },
  {
    handle: 'NetworkChuck',
    name: 'NetworkChuck',
    category: 'Coding',
    isDefault: false,
    bio: 'Chuck covers cloud, DevOps, networking, cybersecurity, and AI tools with hands-on labs. 3M+ subscribers. Engaging teaching style that makes infrastructure and security actually interesting for builders managing their own stack.'
  },
  {
    handle: 'ColeMedin',
    name: 'Cole Medin',
    category: 'AI Agents',
    isDefault: false,
    bio: 'Practical AI agent and automation workflows that actually ship. Shows how to combine tools like n8n, LangChain, and new AI APIs into real products. One of the best channels for understanding how agentic AI works in practice.'
  },
  {
    handle: 'YannicKilcher',
    name: 'Yannic Kilcher',
    category: 'Research',
    isDefault: false,
    bio: 'Deep technical ML paper walkthroughs with genuine academic rigor. If a research paper is going to matter, Yannic covers it early. 308K subscribers of mostly researchers and senior engineers — the signal-to-noise ratio is very high.'
  },
  {
    handle: 'Deeplearningai',
    name: 'DeepLearning.AI',
    category: 'Deep Tech',
    isDefault: false,
    bio: 'Andrew Ng\'s channel. Co-founder of Coursera and former Google Brain head. Courses and talks that define AI\'s direction. When Ng publishes something, the whole industry listens. Authoritative signal on what actually matters in AI.'
  },
  {
    handle: 'TechLead',
    name: 'TechLead',
    category: 'Startup',
    isDefault: false,
    bio: 'Ex-Google/Facebook engineer Patrick Shyu. Contrarian takes on tech careers, startup monetization, and what Silicon Valley is actually like. Brutally honest about what works and doesn\'t in building tech products and companies.'
  },
  {
    handle: 'DwarkeshPatel',
    name: 'Dwarkesh Patel',
    category: 'Research',
    isDefault: false,
    bio: 'Deeply researched long-form interviews with the people building AI — Andrej Karpathy, Richard Sutton, top researchers, and AI company founders. Reveals where AI research is heading before it becomes public knowledge.'
  },
  {
    handle: 'SkillLeapAI',
    name: 'Skill Leap AI',
    category: 'AI Tools',
    isDefault: false,
    bio: 'Balanced coverage of LLM APIs, new AI tools, and practical comparisons across GPT, Claude, and Gemini. Good technical depth without getting too academic. Strong on new feature breakdowns and real-world developer use cases.'
  },
  {
    handle: 'BenAwad97',
    name: 'Ben Awad',
    category: 'Coding',
    isDefault: false,
    bio: 'Full-stack developer and SaaS builder covering React, GraphQL, and modern web tools. Combines humor with deep technical content. Good signal on the developer ecosystem through the lens of someone actually shipping products.'
  },

  // ── NEW CHANNELS (50) ────────────────────────────────────────────────────
  {
    handle: 'mkbhd',
    name: 'MKBHD',
    category: 'Tech News',
    isDefault: false,
    bio: 'Marques Brownlee. 18M+ subscribers. The most respected consumer tech reviewer on YouTube. First hands-on coverage of new devices, AI hardware, and major product launches. Sets the standard for honest, thorough tech reviews.'
  },
  {
    handle: 'LinusTechTips',
    name: 'Linus Tech Tips',
    category: 'Tech News',
    isDefault: false,
    bio: 'Linus Sebastian. 15M+ subscribers. In-depth hardware, software, and enterprise tech coverage. Tests new tech rigorously at scale. Good signal on what products actually perform vs the marketing. Also covers cloud and developer tooling.'
  },
  {
    handle: 'ycombinator',
    name: 'Y Combinator',
    category: 'Startup',
    isDefault: false,
    bio: 'World\'s top startup accelerator. Startup School talks, founder interviews, and advice from the people who funded Airbnb, Stripe, Dropbox, and OpenAI. Essential for understanding what the best founders are building and how they think.'
  },
  {
    handle: 'a16z',
    name: 'Andreessen Horowitz (a16z)',
    category: 'Startup',
    isDefault: false,
    bio: 'Leading Silicon Valley VC firm. Deep dives on AI, crypto, biotech, and emerging tech from the investors backing the biggest companies. Marc Andreessen and Ben Horowitz\'s perspectives on where trillion-dollar opportunities are forming.'
  },
  {
    handle: 'GarryTan',
    name: 'Garry Tan',
    category: 'Startup',
    isDefault: false,
    bio: 'CEO of Y Combinator. Short, punchy videos sharing what top YC founders are doing, how to evaluate startup ideas, and what\'s actually happening in the AI startup wave. Unfiltered perspective from the person who sees more startups than anyone.'
  },
  {
    handle: 'MyFirstMillionPod',
    name: 'My First Million',
    category: 'Startup',
    isDefault: false,
    bio: 'Sam Parr (Hampton founder) and Shaan Puri brainstorm business ideas live every week based on trends and market opportunities. Best channel for spotting emerging business opportunities before they become obvious. Consistently early on what\'s actually gaining traction.'
  },
  {
    handle: 'allinpod',
    name: 'All-In Podcast',
    category: 'Biz News',
    isDefault: false,
    bio: 'Chamath Palihapitiya, Jason Calacanis, David Sacks, and David Friedberg — four Silicon Valley insiders debating AI, markets, geopolitics, and tech strategy weekly. Unfiltered takes on what\'s actually happening in tech and business from people with inside access.'
  },
  {
    handle: 'showthisweekentartups',
    name: 'This Week in Startups',
    category: 'Startup',
    isDefault: false,
    bio: 'Jason Calacanis. Early Uber investor, serial entrepreneur, daily startup news and founder interviews. One of the longest-running startup shows — consistently early on trends, funding rounds, and what founders are working on next.'
  },
  {
    handle: 'lennyspodcast',
    name: 'Lenny\'s Podcast',
    category: 'Startup',
    isDefault: false,
    bio: 'Lenny Rachitsky interviews product leaders from Airbnb, Notion, Figma, Linear, and top tech companies. Best channel for product strategy, growth loops, and how successful products actually get built. Ex-Airbnb growth lead.'
  },
  {
    handle: '20VC',
    name: '20VC with Harry Stebbings',
    category: 'Startup',
    isDefault: false,
    bio: 'Harry Stebbings interviews the world\'s top VCs and founders. Most prolific VC interviewer — 3000+ episodes. Best signal on where venture money is flowing, what investors are excited about, and which founders are building the next generation of companies.'
  },
  {
    handle: 'NoahKagan',
    name: 'Noah Kagan',
    category: 'Business',
    isDefault: false,
    bio: 'AppSumo founder. 1M+ subscribers. Real startup experiments, behind-the-scenes numbers, and brutally honest advice. Early Facebook employee. Shares what actually works for bootstrapped founders — no theory, just tested tactics with real results.'
  },
  {
    handle: 'AlexHormozi',
    name: 'Alex Hormozi',
    category: 'Business',
    isDefault: false,
    bio: 'Founder of Acquisition.com. Scaled and exited 7 companies, four past $100M revenue. Deep dives on sales psychology, offer creation, and scaling businesses. Brutally practical — his frameworks on customer acquisition and revenue growth are directly applicable.'
  },
  {
    handle: 'valuetainment',
    name: 'Valuetainment',
    category: 'Business',
    isDefault: false,
    bio: 'Patrick Bet-David. Entrepreneur and author who breaks down business history, decision-making frameworks, and strategic thinking. 5M+ subscribers. Strong on understanding competitive strategy, power dynamics in business, and how empires are built and lost.'
  },
  {
    handle: 'aliabdaal',
    name: 'Ali Abdaal',
    category: 'Business',
    isDefault: false,
    bio: 'Doctor-turned-creator. 6M+ subscribers. Productivity systems, creator economy, and solopreneur business models grounded in evidence. Built a $5M+ creator business publicly. Good signal on what works for building an audience-driven business.'
  },
  {
    handle: 'thedankoe',
    name: 'Dan Koe',
    category: 'Business',
    isDefault: false,
    bio: 'Digital business and one-person business model design. Focuses on monetizing skills, building an audience with depth, and creating minimalist systems for sustainable output. Strong philosophical angle on why most business advice fails.'
  },
  {
    handle: 'CodieSanchez',
    name: 'Codie Sanchez',
    category: 'Business',
    isDefault: false,
    bio: 'Contrarian Thinking founder. 2M+ subscribers. Specializes in buying boring businesses, cash flow investing, and finding opportunities everyone else overlooks. Practical playbooks for acquiring businesses and creating asymmetric financial outcomes.'
  },
  {
    handle: 'garyvee',
    name: 'Gary Vaynerchuk (GaryVee)',
    category: 'Business',
    isDefault: false,
    bio: 'Serial entrepreneur and investor who backed Twitter, Tumblr, Venmo, and Uber early. Covers marketing, attention economics, and the creator economy. Best known for documenting himself and treating content as a business strategy in real time.'
  },
  {
    handle: 'timferriss',
    name: 'Tim Ferriss',
    category: 'Business',
    isDefault: false,
    bio: 'Author of The 4-Hour Workweek. Long-form interviews with world-class performers — athletes, investors, founders, and scientists. Extracts the specific tactics and mental models behind outsized results. Deep dives that change how you think about performance.'
  },
  {
    handle: 'MarcLouYT',
    name: 'Marc Lou',
    category: 'Startup',
    isDefault: false,
    bio: 'Shipped 20+ products in 2 years using AI tools, hitting $80K/month from Bali. Creator of ShipFast (Next.js SaaS boilerplate). Builds in public with real revenue numbers. The most practical channel for vibe coding monetization and indie SaaS.'
  },
  {
    handle: 'aiexplained9706',
    name: 'AI Explained',
    category: 'AI News',
    isDefault: false,
    bio: 'Research-backed, hype-free breakdowns of major AI developments and model releases. Covers frontier AI capabilities, alignment research, and policy clearly without sensationalism. One of the most accurate and measured AI news channels available.'
  },
  {
    handle: 'AndrejKarpathy',
    name: 'Andrej Karpathy',
    category: 'Research',
    isDefault: false,
    bio: 'Former Director of AI at Tesla and founding member of OpenAI. Posts rarely but when he does it\'s foundational — deep technical content on LLMs, neural networks, and the actual mechanics of how modern AI systems work. Extremely high signal.'
  },
  {
    handle: 'thefutur',
    name: 'The Futur',
    category: 'Business',
    isDefault: false,
    bio: 'Chris Do. Creative business, design thinking, and selling your expertise. 3M+ subscribers. How to price your work, build a brand around a skill, and run a profitable creative or consulting business. Essential for anyone monetizing a technical skill.'
  },
  {
    handle: 'ColdFusion',
    name: 'ColdFusion',
    category: 'Tech News',
    isDefault: false,
    bio: 'Dagogo Altraide. Documentary-style coverage of technology history and emerging innovations. 6M+ subscribers. Covers how major technologies developed, the companies behind them, and what new breakthroughs actually mean for the future. Well-researched and cinematic.'
  },
  {
    handle: 'Slidebean',
    name: 'Slidebean',
    category: 'Startup',
    isDefault: false,
    bio: 'Startup pitch analysis and company story breakdowns. Covers how successful companies structured their early decks, what their actual unit economics were, and why some startups fail. Practical for understanding how to frame a startup story to investors.'
  },
  {
    handle: 'HowMoneyWorks',
    name: 'How Money Works',
    category: 'Business',
    isDefault: false,
    bio: 'Business and financial systems explained clearly with solid production. How industries actually generate revenue, why companies succeed or fail financially, and how money flows through the economy. Great for spotting business model opportunities.'
  },
  {
    handle: 'CompanyMan',
    name: 'Company Man',
    category: 'Business',
    isDefault: false,
    bio: 'Deep dives on the rise and fall of major companies — Sears, Blockbuster, WeWork, and more. Pattern recognition for what makes businesses succeed or collapse. Understanding these stories directly improves your ability to avoid the same mistakes.'
  },
  {
    handle: 'WendoverProductions',
    name: 'Wendover Productions',
    category: 'Business',
    isDefault: false,
    bio: 'Sam Denby. How global systems and logistics work — airlines, shipping, supply chains, infrastructure. 5M+ subscribers. Builds deep intuition for how the physical and business world actually operates. Excellent for systems thinking and spotting inefficiencies.'
  },
  {
    handle: 'PatrickBoyleOnFinance',
    name: 'Patrick Boyle',
    category: 'Biz News',
    isDefault: false,
    bio: 'Former hedge fund manager and professor. Sharp, dry analysis of financial markets, tech company valuations, and economic news. Cuts through hype in startup valuations and gives a realistic view of what businesses are actually worth and why.'
  },
  {
    handle: 'veritasium',
    name: 'Veritasium',
    category: 'Deep Tech',
    isDefault: false,
    bio: 'Derek Muller. 16M+ subscribers. Science and engineering explained with rare depth and accuracy. Builds genuine intuition for physics, mathematics, and the systems that underpin all technology. The best channel for thinking like a scientist.'
  },
  {
    handle: 'kurzgesagt',
    name: 'Kurzgesagt',
    category: 'Deep Tech',
    isDefault: false,
    bio: 'Beautifully animated explanations of science, technology, and existential topics. 23M+ subscribers. Best for building macro perspective on where humanity and technology are heading — from AI and biotech to energy and existential risk. Changes how you think about the long term.'
  },
  {
    handle: 'hubermanlab',
    name: 'Huberman Lab',
    category: 'Business',
    isDefault: false,
    bio: 'Andrew Huberman, Stanford neuroscientist. Science-backed protocols for focus, sleep, performance, and stress management. 6M+ subscribers. Directly applicable to optimizing how you work and build — the highest-quality channel for evidence-based productivity.'
  },
  {
    handle: 'GrahamStephan',
    name: 'Graham Stephan',
    category: 'Business',
    isDefault: false,
    bio: 'Real estate investor and personal finance YouTuber. 4M+ subscribers. Covers investing, wealth building, and financial strategy with transparency about his own finances. Particularly useful for young entrepreneurs thinking about what to do with business revenue.'
  },
  {
    handle: 'Mrwhosetheboss',
    name: 'Mrwhosetheboss',
    category: 'Tech News',
    isDefault: false,
    bio: 'Arun Maini. 21M+ subscribers. High-quality consumer tech reviews with particular strength on mobile and AI hardware. Global perspective with strong production. Early hands-on coverage of new devices, and one of the best at explaining what new hardware actually enables.'
  },
  {
    handle: 'dave2d',
    name: 'Dave2D',
    category: 'Tech News',
    isDefault: false,
    bio: 'Dave Lee. Clean, minimal laptop and productivity hardware reviews. 4M+ subscribers. Strong signal for developers on what hardware setups are actually worth it. Covers ultrabooks, workstations, and productivity software tools with an honest, straightforward approach.'
  },
  {
    handle: 'Computerphile',
    name: 'Computerphile',
    category: 'Deep Tech',
    isDefault: false,
    bio: 'University of Nottingham. Computer science concepts explained by actual academics — cryptography, AI fundamentals, networking, and software engineering theory. The best channel for building deep foundational understanding of how computing actually works.'
  },
  {
    handle: 'TomScottGo',
    name: 'Tom Scott',
    category: 'Tech News',
    isDefault: false,
    bio: '6M+ subscribers. Fascinating, thoroughly researched videos on how specific technologies, systems, and infrastructure work in the real world. Builds lateral thinking about the hidden complexity behind everyday technology. Unique perspective you won\'t find anywhere else.'
  },
  {
    handle: 'CNBC',
    name: 'CNBC',
    category: 'Biz News',
    isDefault: false,
    bio: 'Major business and financial news network. Breaking coverage of earnings, acquisitions, market movements, and tech industry events. First on major business news that affects every startup. Good for understanding the macro environment your company operates in.'
  },
  {
    handle: 'BloombergTechnology',
    name: 'Bloomberg Technology',
    category: 'Biz News',
    isDefault: false,
    bio: 'Bloomberg\'s tech journalism arm. Serious coverage of big tech strategy, AI industry dynamics, policy developments, and market-moving business news. High editorial standards and genuine access to executives and insiders.'
  },
  {
    handle: 'TechCrunch',
    name: 'TechCrunch',
    category: 'Tech News',
    isDefault: false,
    bio: 'Leading startup and tech media outlet. First to cover new funding rounds, product launches, and emerging company announcements. Good for tracking what companies are raising money and what new products are entering the market.'
  },
  {
    handle: 'TheVerge',
    name: 'The Verge',
    category: 'Tech News',
    isDefault: false,
    bio: 'Consumer tech and culture journalism. First on new product announcements, hands-on reviews, and tech policy news. Strong on covering how new technology intersects with society and what it means for product builders and consumers.'
  },
  {
    handle: 'WIREDofficial',
    name: 'WIRED',
    category: 'Tech News',
    isDefault: false,
    bio: 'Long-form tech journalism and culture. Covers the broader implications of emerging technology — AI, biotech, cybersecurity, and the future of work. Good for understanding the cultural and societal context around new technology before it becomes widely discussed.'
  },
  {
    handle: 'IBMTechnology',
    name: 'IBM Technology',
    category: 'Deep Tech',
    isDefault: false,
    bio: 'Enterprise AI, quantum computing, and cloud explained clearly by IBM researchers and engineers. Good signal on where enterprise technology is actually heading — quantum computing, hybrid cloud, and AI infrastructure investments that will matter in 3-5 years.'
  },
  {
    handle: 'AWSEventsChannel',
    name: 'AWS Events',
    category: 'Coding',
    isDefault: false,
    bio: 'Amazon Web Services official channel. Direct source for re:Invent talks, new cloud service announcements, and AI infrastructure updates. Essential for staying current on what cloud capabilities are available and what\'s coming to AWS next.'
  },
  {
    handle: 'GoogleCloudTech',
    name: 'Google Cloud Tech',
    category: 'Coding',
    isDefault: false,
    bio: 'Google Cloud developer tools and platform updates. First on new Gemini API features, Vertex AI capabilities, and Google\'s developer platform changes. Essential if you\'re building on Google Cloud or using Gemini in your products.'
  },
  {
    handle: 'MicrosoftDeveloper',
    name: 'Microsoft Developer',
    category: 'Coding',
    isDefault: false,
    bio: 'Microsoft\'s developer channel covering VS Code updates, GitHub Copilot features, Azure AI services, and .NET/C# tooling. Direct source for Windows developer tooling and enterprise AI features from the company that owns GitHub and invested heavily in OpenAI.'
  },
  {
    handle: 'SimonHoiberg',
    name: 'Simon Høiberg',
    category: 'Coding',
    isDefault: false,
    bio: 'Danish bootstrapped SaaS founder and developer. Documents building and scaling products in public. Practical content on Node.js, TypeScript, and full-stack development. Good signal on what indie SaaS tactics are working for solo builders.'
  },
  {
    handle: 'neilpatel',
    name: 'Neil Patel',
    category: 'Business',
    isDefault: false,
    bio: 'Co-founder of NP Digital and Ubersuggest. 1.5M+ subscribers. SEO, content marketing, and digital growth tactics. One of the most knowledgeable voices on search, traffic, and online customer acquisition — directly applicable to growing any product or SaaS.'
  },
  {
    handle: 'SahilBloom',
    name: 'Sahil Bloom',
    category: 'Business',
    isDefault: false,
    bio: 'Writer, investor, and entrepreneur known for clear frameworks on wealth, investing, and personal growth. 700K+ YouTube subscribers. Covers how to think about money, career decisions, and building a life around what actually matters. Strong on mental models.'
  },
  {
    handle: 'chriswillx',
    name: 'Chris Williamson',
    category: 'Business',
    isDefault: false,
    bio: 'Modern Wisdom podcast host. 7M+ subscribers across platforms. Interviews with psychologists, entrepreneurs, philosophers, and high performers. Covers human performance, mental models, and the science of success. One of the fastest-growing intellectual podcasts.'
  },
  {
    handle: 'danmartell',
    name: 'Dan Martell',
    category: 'Business',
    isDefault: false,
    bio: 'SaaS coach and Clarity.fm founder. Author of Buy Back Your Time. Specializes in helping software founders scale from $1M to $10M ARR. Practical playbooks for SaaS growth, team building, and buying back your time through smart delegation and systems.'
  },
  {
    handle: 'NathanLatka',
    name: 'Nathan Latka',
    category: 'Startup',
    isDefault: false,
    bio: 'SaaS metrics and founder revenue data. Interviews hundreds of SaaS founders about their actual numbers — MRR, churn, CAC, and LTV. The best channel for understanding real SaaS benchmarks and what metrics investors and operators actually care about.'
  },
];

// ─── YouTube helpers ──────────────────────────────────────────────────────────
const channelIdCache = {};

async function resolveChannelId(handle) {
  if (channelIdCache[handle]) return channelIdCache[handle];
  const url = `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${encodeURIComponent(handle)}&key=${process.env.youtubeKEY}`;
  const res = await fetch(url);
  const data = await res.json();
  const id = data.items?.[0]?.id;
  if (id) channelIdCache[handle] = id;
  return id || null;
}

async function getLatestVideo(channelId, channelName) {
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&order=date&maxResults=1&type=video&key=${process.env.youtubeKEY}`;
  const res = await fetch(url);
  const data = await res.json();
  const item = data.items?.[0];
  if (!item) return null;
  return {
    videoId: item.id.videoId,
    title: item.snippet.title,
    channel: item.snippet.channelTitle || channelName,
    thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || '',
    url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    publishedAt: item.snippet.publishedAt,
  };
}

async function getTranscript(videoId) {
  const res = await fetch(`https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}&text=true`, {
    headers: { 'x-api-key': process.env.SUPADATA_KEY }
  });
  const data = await res.json();
  const text = (data.content || '').trim();
  if (!text || text.length < 100) throw new Error('No transcript available.');
  return text;
}


// ─── Routes ───────────────────────────────────────────────────────────────────
app.get('/api/channels', (req, res) => res.json(CHANNELS));

app.post('/api/generate', generateLimiter, async (req, res) => {
  const { handles } = req.body;
  if (!Array.isArray(handles) || handles.length < 1 || handles.length > 7) {
    return res.status(400).json({ error: 'Select between 1 and 7 channels.' });
  }

  try {
    const videoResults = await Promise.allSettled(
      handles.map(async (handle) => {
        const channelName = CHANNELS.find(c => c.handle === handle)?.name || handle;
        const channelId = await resolveChannelId(handle);
        if (!channelId) throw new Error(`Could not resolve @${handle}`);
        const video = await getLatestVideo(channelId, channelName);
        if (!video) throw new Error(`No public videos found for @${handle}`);
        return { handle, channelName, ...video };
      })
    );

    const videos = [];
    const fetchErrors = [];
    for (const r of videoResults) {
      if (r.status === 'fulfilled') videos.push(r.value);
      else fetchErrors.push(r.reason?.message || 'Unknown error');
    }

    if (videos.length === 0) {
      return res.status(500).json({ error: 'Could not fetch any videos.', details: fetchErrors });
    }

    const transcriptResults = [];
    for (const v of videos) {
      await new Promise(r => setTimeout(r, 500));
      transcriptResults.push(await Promise.allSettled([
        (async () => {
          const transcript = await getTranscript(v.videoId);
          return { ...v, transcript, transcriptAvailable: true };
        })()
      ]).then(r => r[0]));
    }

    const processed = transcriptResults.map((r, i) => {
      if (r.status === 'fulfilled') return r.value;
      return { ...videos[i], transcript: '', transcriptAvailable: false, transcriptError: r.reason?.message };
    });

    const videosText = processed.map((v, i) => `
=== VIDEO ${i + 1} ===
Channel: ${v.channel}
Title: ${v.title}
URL: ${v.url}
Published: ${v.publishedAt}
${v.transcriptAvailable
  ? `Transcript (truncated to 4000 chars):\n${v.transcript.slice(0, 4000)}`
  : `Transcript: NOT AVAILABLE — ${v.transcriptError}`}
`).join('\n');

    const prompt = `You are a tech intelligence analyst. Your reader is a 19-year-old startup founder and vibe coder in Toronto who needs to stay 2 steps ahead on AI tools, new frameworks, and business opportunities. Be direct, specific, and skip fluff.

Analyze these ${processed.length} recent YouTube videos and extract maximum signal.

Return ONLY valid JSON. No markdown fences. No explanation outside the JSON:
{
  "biggestSignal": "A detailed paragraph of at least 2000 characters synthesizing the single most important thing happening right now across all these videos — be specific about tools, names, version numbers, and why it matters for a builder",
  "megaSummary": "A thorough 10+ sentence synthesis covering all major trends and themes across all videos this cycle — connect the dots between them",
  "videos": [
    {
      "channel": "channel name",
      "title": "video title",
      "url": "full youtube url",
      "thumbnail": "thumbnail url or empty string",
      "publishedAt": "ISO date string",
      "transcriptAvailable": true or false,
      "tldr": "2-3 sentence plain English summary of what this video actually covers — no hype",
      ""takeaways": [
        "insight 1", "insight 2", "insight 3", "insight 4", "insight 5", "insight 6", "insight 7", "specific, actionable insight — tool name / framework / concept worth knowing", "specific, actionable insight — something you can use or act on", "specific, actionable insight — a trend, warning, or opportunity"
      ],
      "whyItMatters": "1 sentence — the direct relevance to building products, shipping faster, or making money"
    }
  ]
}

Videos to analyze:
${videosText}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${process.env.geminiKEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    const geminiData = await geminiRes.json();
    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      console.error('Gemini raw response:', JSON.stringify(geminiData));
      throw new Error('Gemini returned no content. Check your geminiKEY.');
    }

    let summary;
    try {
      summary = JSON.parse(rawText.replace(/```json|```/g, '').trim());
    } catch (e) {
      throw new Error('Failed to parse Gemini response. Raw: ' + rawText.slice(0, 300));
    }

    console.log('processed transcriptAvailable:', processed.map(p => ({ title: p.title, transcriptAvailable: p.transcriptAvailable })));
    if (summary.videos) {
      summary.videos = summary.videos.map((sv, i) => ({
        ...sv,
        thumbnail: processed[i]?.thumbnail || sv.thumbnail || '',
        url: processed[i]?.url || sv.url,
        publishedAt: processed[i]?.publishedAt || sv.publishedAt,
        transcriptAvailable: processed[i]?.transcriptAvailable ?? sv.transcriptAvailable,
      }));
    }

    res.json({ success: true, summary, fetchErrors });

  } catch (err) {
    console.error('Generate error:', err.message);
    res.status(500).json({ error: err.message });
  }
});


// ═══════════════════════════════════════════════════════════════════
//  AI TOOLS ROUTE  —  paste into index.js in TWO places
//
//  BLOCK 1: rate limiter → paste near your other limiters
//  BLOCK 2: route → paste before app.listen()
//
//  REQUIRED SECRETS (Replit):
//    geminiKEY  — already set ✓
//    PH_TOKEN   — optional but recommended (free, 2 min):
//                 producthunt.com/settings/applications → Create App →
//                 scroll down → Create Token → add as PH_TOKEN
//
//  HOW IT WORKS (no extra dependencies, no paid APIs):
//    Source 1 — Jina Reader (r.jina.ai) scrapes 7 AI tool directories
//               directly. Handles Cloudflare + JS rendering. Free, no key.
//               This is how OpenClaw/Firecrawl-style scrapers work.
//    Source 2 — Reddit JSON API (no key) pulls newest posts from
//               r/singularity and r/artificial for community picks
//    Source 3 — Product Hunt GraphQL API (if PH_TOKEN set) — real-time
//               today's AI launches sorted by votes
//    Source 4 — Jina Search (s.jina.ai) finds anything the direct
//               fetches missed, searching "newest AI tools this week"
//    Final    — All raw content → Gemini 2.5-flash-lite synthesis → top 5
// ═══════════════════════════════════════════════════════════════════


// ── BLOCK 1: paste near your other rate limiters ──────────────────

const aiToolsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { error: 'Rate limit — max 15 tool fetches per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});


// ── BLOCK 2: paste before app.listen() ───────────────────────────

// Jina Reader: converts any URL → clean markdown
// Handles Cloudflare, JS rendering, anti-bot. Free. No key.
// This is the core trick OpenClaw uses under the hood.
async function jinaRead(url, maxChars = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: {
        'Accept': 'text/plain',
        'X-Return-Format': 'text',
        'X-Timeout': '12',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`${res.status}`);
    const text = await res.text();
    // Return first maxChars — enough to capture the top listings on any directory page
    return text.slice(0, maxChars).trim();
  } catch (e) {
    clearTimeout(timer);
    throw new Error(`Jina failed for ${url}: ${e.message}`);
  }
}

// Jina Search: searches the web AND reads the top result pages
// Returns markdown of actual page content, not just snippets
async function jinaSearch(query, maxChars = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const encoded = encodeURIComponent(query);
    const res = await fetch(`https://s.jina.ai/${encoded}`, {
      headers: { 'Accept': 'text/plain', 'X-Timeout': '15' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`${res.status}`);
    const text = await res.text();
    return text.slice(0, maxChars).trim();
  } catch (e) {
    clearTimeout(timer);
    throw new Error(`Jina search failed: ${e.message}`);
  }
}

// Reddit JSON API — no key, public, real community picks
async function fetchReddit(subreddits = ['singularity', 'artificial'], limit = 8) {
  const results = await Promise.allSettled(
    subreddits.map(async (sub) => {
      const res = await fetch(
        `https://www.reddit.com/r/${sub}/new.json?limit=${limit}`,
        { headers: { 'User-Agent': 'TechIntelBot/1.0' } }
      );
      if (!res.ok) throw new Error(`Reddit r/${sub} returned ${res.status}`);
      const data = await res.json();
      const posts = data?.data?.children?.map(c => c.data) || [];
      return posts.map(p => `r/${sub}: "${p.title}" — ${p.url} (score: ${p.score})`).join('\n');
    })
  );
  return results
    .filter(r => r.status === 'fulfilled')
    .map(r => r.value)
    .join('\n');
}

// Product Hunt GraphQL — real-time today's AI launches
async function fetchProductHunt(token) {
  if (!token) return null;
  // Try today first, fall back to last 3 days if nothing yet
  for (const daysBack of [0, 3]) {
    const after = new Date(Date.now() - daysBack * 86400000);
    after.setUTCHours(0, 0, 0, 0);
    const query = `{
      posts(first: 12, order: VOTES, topic: "artificial-intelligence",
            postedAfter: "${after.toISOString()}") {
        edges { node {
          name tagline description votesCount website createdAt
        }}
      }
    }`;
    const res = await fetch('https://api.producthunt.com/v2/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ query }),
    });
    const data = await res.json();
    const edges = data?.data?.posts?.edges || [];
    if (edges.length > 0) {
      return edges.map(({ node: p }) =>
        `${p.name}: ${p.tagline} | ${p.website} | ${p.votesCount} votes | ${p.createdAt}`
      ).join('\n');
    }
  }
  return null;
}


app.get('/api/ai-tools', aiToolsLimiter, async (req, res) => {
  const startTime = Date.now();

  // ───────────────────────────────────────────────────────────────
  // STEP 1: Fire all sources in parallel — gather maximum signal
  // ───────────────────────────────────────────────────────────────

  // 7 AI tool directory pages scraped via Jina Reader
  const directoryPages = [
    { name: "There's An AI For That — Newest",  url: 'https://theresanaiforthat.com/newest/' },
    { name: 'Futurepedia — New AI Tools',        url: 'https://www.futurepedia.io/new-ai-tools' },
    { name: 'FutureTools.io — Sorted by New',   url: 'https://www.futuretools.io/?sort-by=new' },
    { name: 'Toolify.ai — New Tools',            url: 'https://www.toolify.ai/new' },
    { name: 'The Rundown AI — Latest',           url: 'https://www.therundown.ai/' },
    { name: "Ben's Bites — Latest",              url: 'https://bensbites.com/' },
    { name: 'AI Tool Hunt',                      url: 'https://www.aitoolhunt.com/' },
  ];

  const [jinaResults, searchResult, redditResult, phResult] = await Promise.allSettled([
    // Jina Reader scrapes all 7 directories in parallel
    Promise.allSettled(
      directoryPages.map(p =>
        jinaRead(p.url, 3000).then(text => ({ name: p.name, text, ok: true }))
                              .catch(e  => ({ name: p.name, text: '', ok: false, err: e.message }))
      )
    ),
    // Jina Search as a net to catch anything the direct scrapes miss
    jinaSearch('newest AI tools launched this week site:theresanaiforthat.com OR site:futurepedia.io OR site:aitoolhunt.com OR site:toolify.ai', 3000)
      .catch(e => `Search failed: ${e.message}`),
    // Reddit: community surface
    fetchReddit(['singularity', 'artificial', 'MachineLearning'])
      .catch(e => `Reddit failed: ${e.message}`),
    // Product Hunt API
    fetchProductHunt(process.env.PH_TOKEN)
      .catch(e => `PH failed: ${e.message}`),
  ]);

  // ───────────────────────────────────────────────────────────────
  // STEP 2: Assemble everything into one big context block
  // ───────────────────────────────────────────────────────────────

  const sections = [];
  let successCount = 0;

  // Jina directory results
  if (jinaResults.status === 'fulfilled') {
    for (const r of jinaResults.value) {
      const item = r.status === 'fulfilled' ? r.value : r.reason;
      const label = item.name || 'Unknown source';
      if (item.ok && item.text) {
        sections.push(`\n━━━ ${label} ━━━\n${item.text}`);
        successCount++;
      } else {
        sections.push(`\n━━━ ${label} ━━━\n[fetch failed: ${item.err || 'unknown'}]`);
      }
    }
  }

  // Jina search
  const searchText = searchResult.status === 'fulfilled' ? searchResult.value : '';
  if (searchText && !searchText.startsWith('Search failed')) {
    sections.push(`\n━━━ JINA SEARCH RESULTS ━━━\n${searchText}`);
    successCount++;
  }

  // Reddit
  const redditText = redditResult.status === 'fulfilled' ? redditResult.value : '';
  if (redditText && !redditText.startsWith('Reddit failed')) {
    sections.push(`\n━━━ REDDIT — COMMUNITY PICKS ━━━\n${redditText}`);
    successCount++;
  }

  // Product Hunt
  const phText = phResult.status === 'fulfilled' ? phResult.value : null;
  if (phText) {
    sections.push(`\n━━━ PRODUCT HUNT — TODAY'S AI LAUNCHES (REAL-TIME) ━━━\n${phText}`);
    successCount++;
  } else if (!process.env.PH_TOKEN) {
    sections.push(`\n━━━ PRODUCT HUNT ━━━\n[Skipped — add PH_TOKEN to Replit Secrets for real-time PH data]`);
  }

  console.log(`[/api/ai-tools] Sources fetched: ${successCount} succeeded in ${Date.now() - startTime}ms`);

  if (successCount === 0) {
    return res.status(500).json({
      success: false,
      error: 'All sources failed. Check network connectivity from Replit.',
    });
  }

  const rawContext = sections.join('\n');

  // ───────────────────────────────────────────────────────────────
  // STEP 3: Gemini 2.5-flash-lite synthesizes → top 5 ranked JSON
  // No web search here — just analysis of what we already fetched.
  // ───────────────────────────────────────────────────────────────

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const synthRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${process.env.geminiKEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Today is ${today}. You are a tech scout for a startup founder and builder.

Below is raw content scraped directly from 7+ AI tool directories and community feeds right now.
Your job: find the 5 most interesting, newest AI tools from all this data and return them as JSON.

Rules:
- Prioritize tools that appear to be NEW this week (launched or featured recently)
- Prioritize Product Hunt results if present — they are the most real-time
- Ignore duplicates — if same tool appears in multiple sources pick the best description
- Ignore vague Reddit posts that don't clearly name a specific AI tool
- If a source returned no data or an error, just skip it
- Return ONLY raw JSON — no markdown fences, no explanation

JSON schema:
{
  "tools": [
    {
      "rank": 1,
      "name": "Tool Name",
      "tagline": "One punchy sentence describing what it does",
      "description": "2–3 sentences: what it does, who it's for, what makes it interesting right now.",
      "category": "Writing | Coding | Image Gen | Video | Productivity | Research | Voice | Data | Dev Tools | Marketing | Other",
      "source": "Which directory or platform you found it on",
      "sourceUrl": "URL of the listing (directory page, not the tool itself)",
      "toolUrl": "Direct URL to the tool's homepage or signup page",
      "whyTryIt": "Specific concrete reason to check this out right now — not generic hype.",
      "pricing": "Free | Freemium | Paid | Unknown"
    }
  ],
  "searchedAt": "${new Date().toISOString()}",
  "sourcesUsed": ${successCount},
  "snapshot": "1–2 sentences on the theme or pattern across these 5 tools today."
}

RAW SCRAPED DATA:
${rawContext}`,
          }],
        }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  if (!synthRes.ok) {
    const errText = await synthRes.text();
    return res.status(500).json({
      success: false,
      error: `Gemini synthesis error ${synthRes.status}: ${errText.slice(0, 200)}`,
    });
  }

  const synthData = await synthRes.json();
  const rawText = synthData.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    console.error('[/api/ai-tools] Synthesis returned nothing:', JSON.stringify(synthData));
    return res.status(500).json({ success: false, error: 'Gemini returned no content.' });
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());
  } catch (e) {
    return res.status(500).json({
      success: false,
      error: 'JSON parse failed. Raw snippet: ' + rawText.slice(0, 200),
    });
  }

  console.log(`[/api/ai-tools] Done in ${Date.now() - startTime}ms — ${(parsed.tools || []).length} tools returned`);
  res.json({ success: true, ...parsed });
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Tech Intel Feed → http://localhost:${PORT}`));