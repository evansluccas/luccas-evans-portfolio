import content from "./content.json";

export const WORLD = { w: 2400, h: 1600 };

export type RegionId = "brasilis" | "lusitania" | "newworld";

export type Region = {
  id: RegionId;
  name: string;
  real: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  seed: number;
  labelAt: [number, number];
};

export const REGIONS: Region[] = [
  { id: "newworld", name: "The New World", real: "United States", cx: 640, cy: 430, rx: 430, ry: 270, seed: 7, labelAt: [640, 262] },
  { id: "lusitania", name: "Lusitania", real: "Portugal", cx: 1870, cy: 500, rx: 320, ry: 250, seed: 21, labelAt: [1870, 372] },
  { id: "brasilis", name: "Terra Brasilis", real: "Brazil", cx: 1060, cy: 1150, rx: 600, ry: 330, seed: 3, labelAt: [1060, 900] },
];

export type Kind = "chapter" | "guild" | "camp" | "lighthouse" | "academy";

export type Loot = { value: string; label: string };

export type Place = {
  id: string;
  name: string;
  kicker: string;
  region: RegionId;
  x: number;
  y: number;
  kind: Kind;
  glyph: "workshop" | "tower" | "keep" | "forge" | "city" | "lab" | "guild" | "camp" | "lighthouse" | "academy";
  year?: string;
  /** The chapter being written right now (the current job). */
  current?: boolean;
  period?: string;
  city?: string;
  role?: string;
  company?: string;
  org?: string;
  teaser?: string;
  intro: string;
  body?: string;
  loot?: Loot[];
  projects?: string[];
  memories?: number[];
};

export const PLACES: Place[] = [
  {
    id: "academy",
    name: "The Academy",
    kicker: "Prologue · 2015",
    region: "brasilis",
    x: 640, y: 1010,
    kind: "academy", glyph: "academy",
    year: "2015", period: "2015 — 2021", city: "Rio de Janeiro",
    role: "Bachelor of International Relations", company: "UFRJ",
    org: "Universidade Federal do Rio de Janeiro · Institute of International Relations and Defense.",
    teaser: "Where the character was created",
    intro: "Before products, there was International Relations, and a volleyball team that didn't exist yet.",
    body: "Founding member of the university volleyball team, and the person who ran the finances of the course's non-profit organization.",
  },
  {
    id: "inventos",
    name: "The Workshop",
    kicker: "Chapter I · 2018",
    region: "brasilis",
    x: 880, y: 1010,
    kind: "chapter", glyph: "workshop",
    year: "2018", period: "2018 — 2021", city: "Rio de Janeiro",
    role: "Product Manager", company: "Inventos Digitais",
    org: "Software house and MVP studio operating in Brazil and Portugal.",
    teaser: "An MVP studio and a first big bet",
    intro: "Where it started. Someone took a bet on me.",
    body: "Worked with several entrepreneurs on building MVPs, new ventures or new features for their companies, across retail, food & beverage, health, finance and blockchain.",
    loot: [
      { value: "$1M+", label: "revenue from the no-code MVP service line I launched, the studio's most profitable" },
      { value: "< 1 month", label: "to ship fully functional products for clients" },
      { value: "NPS 98", label: "with a 100% client return rate" },
      { value: "80%", label: "of projects delivered on time or ahead of schedule" },
    ],
    projects: ["fully-functional-medical-platform-in-less-than-30-days"],
    memories: [2],
  },
  {
    id: "itau",
    name: "The Bank Tower",
    kicker: "Chapter II · 2021",
    region: "brasilis",
    x: 1160, y: 980,
    kind: "chapter", glyph: "tower",
    year: "2021", period: "2021 — 2022", city: "São Paulo",
    role: "Agile & Product Coach", company: "Itaú (via Mooven)",
    org: "Mooven Consulting. Primary client: Itaú, Latin America's largest bank.",
    teaser: "Coaching Latin America's largest bank",
    intro: "Teaching teams how to find the right problem before shipping the answer.",
    body: "Mentored product teams and leadership on OKRs, product discovery, go-to-market and agile, in sessions of 300+ people at a time.",
    loot: [
      { value: "3,000+", label: "people trained across Itaú squads and leadership" },
      { value: "100K+", label: "watch hours in 3 months on Agile Flix, the learning platform I launched" },
      { value: "−45%", label: "basic-question tickets after Agile Flix" },
      { value: "4", label: "Product Owners mentored into Product Managers" },
    ],
    projects: ["agile-flix"],
  },
  {
    id: "aristo",
    name: "The Keep",
    kicker: "Chapter III · 2022",
    region: "brasilis",
    x: 840, y: 1215,
    kind: "chapter", glyph: "keep",
    year: "2022", period: "2022 — 2023", city: "Rio de Janeiro",
    role: "Head of Product", company: "Aristo",
    org: "Medical education EdTech, later acquired by a multi-billion-dollar private fund.",
    teaser: "Building a product org from bare ground",
    intro: "Building a product org from bare ground.",
    body: "Built the product function from scratch with the C-level, using community-led growth and no-code, and led a cross-functional team of 11.",
    loot: [
      { value: "22% → 14%", label: "churn, year over year: $1.2M in retained annual revenue, via research, segmentation and pricing" },
      { value: "+13%", label: "profitability in Q1 2023" },
      { value: "−20%", label: "lead time in six months, with a team of 11" },
      { value: "+25%", label: "business efficiency from a data transformation built with the CEO and CPO" },
    ],
    projects: ["aristo-churn"],
  },
  {
    id: "studywise",
    name: "The Forge",
    kicker: "Chapter IV · 2023",
    region: "brasilis",
    x: 1300, y: 1190,
    kind: "chapter", glyph: "forge",
    year: "2023", period: "2023", city: "São Paulo",
    role: "Founder & CPO", company: "Studywise",
    org: "EdTech startup, VC-backed by Antler (second Brazil cohort).",
    teaser: "No users, no budget, one month",
    intro: "No users. No budget. One month to prove a thesis.",
    body: "Owned product, business strategy and investor relations. Built the whole platform with no-code tools, then launched the paid plan.",
    loot: [
      { value: "$150K", label: "pre-seed from Antler, for 10% equity" },
      { value: "1,000", label: "users in the first week" },
      { value: "3,000", label: "community members via Discord and non-profit partnerships" },
      { value: "85%", label: "retention on the subscriber base" },
    ],
    projects: ["grew-an-engineering-community-from-0-to-3000-members-in-a-week"],
    memories: [0, 1],
  },
  {
    id: "sonae",
    name: "The Smart City",
    kicker: "Chapter V · 2024",
    region: "lusitania",
    x: 1880, y: 520,
    kind: "chapter", glyph: "city",
    year: "2024", period: "2024", city: "Porto (remote)",
    role: "Senior Product Manager", company: "Sonae Sierra",
    org: "Largest private Portuguese company, working with AI, IoT and shopping centers.",
    teaser: "AI for a newspaper, malls and whole cities",
    intro: "Across the ocean, putting AI to work for a newspaper, shopping centers and whole cities.",
    body: "Worked in the \u201cAI & Smart Cities\u201d division, leading two cross-functional teams of 11 (developers, a designer, data scientists and electrical engineers).",
    loot: [
      { value: "$80K ARR", label: "in six months, turning an incident platform into SaaS for 8 shopping centers in Portugal, Italy and Germany" },
      { value: "−23%", label: "incident response time at Norte Shopping" },
      { value: "90%", label: "company-wide adoption by month two of \u201cSala Obeya\u201d, a data platform for the newspaper P\u00fablico" },
      { value: "2+ h/week", label: "saved by the data team on ad hoc requests" },
    ],
    projects: ["sala-obeya"],
  },
  {
    id: "embroker",
    name: "The Experiment Lab",
    kicker: "Chapter VI · 2024 — now",
    region: "newworld",
    x: 650, y: 440,
    kind: "chapter", glyph: "lab",
    year: "2024", current: true, period: "2024 — now", city: "California (remote)",
    role: "Senior Growth Product Manager", company: "Embroker",
    org: "American VC-backed InsurTech with over $150M raised, working with AI, growth and microservices.",
    teaser: "The chapter I'm writing now",
    intro: "Find the constraint. Test it. Ship the fix.",
    body: "Running acquisition and retention experiments with the website and front-end teams, to move business metrics, not just funnel metrics.",
    loot: [
      { value: "$2M", label: "incremental bound premium per quarter from an email-free flow" },
      { value: "40% → 85%", label: "application started-to-submitted, LTV:CAC up 15%" },
      { value: "$1.5M", label: "premium from \u201cBook a Call\u201d, shipped in under two weeks with no-code" },
      { value: "70%", label: "win rate across 15+ experiments in two quarters" },
      { value: "+12%", label: "activation from a guided onboarding tour" },
      { value: "3×", label: "faster error detection in the data platform" },
    ],
    projects: ["email-field-a-b-test", "re-imagining-the-quote-to-bind-experience", "implement-mfa-due-to-legal-compliance"],
    memories: [6],
  },
  {
    id: "guild",
    name: "The Workbench",
    kicker: "Abilities",
    region: "brasilis",
    x: 1060, y: 1230,
    kind: "guild", glyph: "guild",
    intro: "After founding a startup, leading teams across three continents, and shipping dozens of products, I've learned what actually moves the needle.",
  },
  {
    id: "camp",
    name: "The Armchair",
    kicker: "Side quests",
    region: "brasilis",
    x: 625, y: 1205,
    kind: "camp", glyph: "camp",
    intro: "The parts of the story that aren't on the resume.",
    memories: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  },
  {
    id: "lighthouse",
    name: "The Open Door",
    kicker: "The next chapter · Let's build",
    region: "brasilis",
    x: 1530, y: 1180,
    kind: "lighthouse", glyph: "lighthouse",
    teaser: "Where your chapter starts",
    intro: "Want to build something with AI, figure out where it fits in your product, or just think out loud with someone who has shipped it? The light is on. Let's talk.",
  },
];

export const LORE: Record<RegionId, { when: string; text: string }> = {
  brasilis: { when: "Rio de Janeiro & São Paulo · 2015 — 2023", text: "Where I learned to build with almost nothing: a studio, a bank, a classroom and my own startup." },
  lusitania: { when: "Porto, Portugal · 2024", text: "The first chapter abroad: AI, IoT and shopping centers across three countries." },
  newworld: { when: "California, USA (remote) · 2024 — now", text: "A VC-backed InsurTech working with AI, and a growth-experimentation program that moves revenue." },
};

export const OFFERS = [
  {
    title: "Find where AI fits",
    text: "Discovery to separate the AI use cases that move a business metric from the ones that only make a good demo.",
  },
  {
    title: "Prototype it, fast",
    text: "Working prototypes of LLM features and agents in days, built hands-on with no-code and AI-assisted development, to test with real users before committing a roadmap.",
  },
  {
    title: "Ship it, and measure it",
    text: "From prototype to production: RAG, agentic workflows and MCP integrations, with evaluation and experimentation so you know it's working.",
  },
  {
    title: "Grow it",
    text: "Experimentation programs that tie product changes to revenue, the same playbook behind $2M a quarter in incremental premium at Embroker.",
  },
];

export const CERTIFICATIONS = [
  "Certified Scrum Master (CSM)",
  "Certified Scrum Product Owner (CSPO)",
  "Certified Lean Inception Facilitator",
  "Design Thinking Professional Certificate",
  "Management 3.0",
];
export const COURSES = ["Product-Led Growth · Reforge", "Product-Led Certified · Mind the Product", "Product Discovery · PM3", "Product Analytics · PM3"];

export const TOOLBELT: { group: string; items: string[] }[] = [
  { group: "AI & LLM", items: ["LLM product development", "AI agents", "RAG", "LLM evaluation", "Agentic workflows", "MCP", "GEO", "Claude Code"] },
  { group: "Growth & product", items: ["A/B testing", "Experiment design", "Funnel & CRO", "Product-led growth", "Discovery", "Pricing", "Segmentation", "Go-to-market", "Unit economics", "OKRs"] },
  { group: "Data", items: ["SQL", "Python", "Cohort analysis", "Looker", "Metabase", "Heap", "GrowthBook", "Hotjar", "REST APIs"] },
  { group: "Build", items: ["Bubble.io", "Lovable", "Figma", "Airtable", "Notion", "Jira"] },
];

/** The career voyage, in chronological order. */
export const VOYAGE = ["academy", "inventos", "itau", "aristo", "studywise", "sonae", "embroker", "lighthouse"];

export const START = "academy";

export const LANGUAGES = [
  { name: "Portuguese", level: 5, note: "native" },
  { name: "English", level: 5, note: "fluent" },
  { name: "Spanish", level: 3, note: "intermediate" },
  { name: "Korean", level: 1, note: "basic" },
];

export type Project = (typeof content.projects)[number];
export const PROJECTS: Project[] = content.projects;
export const ABILITIES = [
  {
    title: "AI Product Building",
    text: "I build with LLMs, not just around them: retrieval (RAG), agentic workflows, MCP integrations and LLM evaluation, from first prototype to production. Sala Obeya, an agent with full context on a newspaper's data, is one example. I prototype with AI-assisted development, so an idea gets tested in days, not sprints.",
    icon: "Sparkles",
  },
  ...content.abilities,
];
export const STORIES = content.stories;
export const CONTACT = content.contact;

export const placeById = (id: string) => PLACES.find((p) => p.id === id)!;
export const projectBySlug = (slug: string) => PROJECTS.find((p) => p.slug === slug)!;

/* ---------- character sheet ---------- */

export type Rarity = "legendary" | "epic" | "rare" | "uncommon";
export type Slot = "head" | "amulet" | "chest" | "cloak" | "boots" | "main" | "off" | "ring" | "trinket" | "tome";

export const EQUIPMENT: { slot: Slot; slotName: string; item: string; rarity: Rarity; kind: string; text: string }[] = [
  { slot: "head", slotName: "Helm", item: "SQL & Python", rarity: "epic", kind: "Data", text: "Pull the numbers yourself instead of waiting in someone else's queue." },
  { slot: "amulet", slotName: "Amulet", item: "Model Context Protocol", rarity: "legendary", kind: "AI", text: "Connects agents to the tools and data they need to actually be useful." },
  { slot: "chest", slotName: "Armor", item: "Experimentation stack", rarity: "epic", kind: "Data", text: "GrowthBook and Heap. Armor against shipping on opinions: every change gets a hypothesis and a number." },
  { slot: "cloak", slotName: "Cloak", item: "Figma", rarity: "uncommon", kind: "Craft", text: "Make the idea visible before anyone writes a line of code." },
  { slot: "boots", slotName: "Boots", item: "Lean Inception", rarity: "uncommon", kind: "Craft", text: "Certified facilitator. From a fuzzy idea to an agreed MVP scope, fast." },
  { slot: "main", slotName: "Main hand", item: "Claude Code", rarity: "legendary", kind: "AI", text: "AI-assisted development. A hypothesis becomes a working prototype in days, not sprints." },
  { slot: "off", slotName: "Off hand", item: "Bubble.io", rarity: "rare", kind: "Build", text: "No-code. Full MVPs in under a month, and a $1.5M “Book a Call” feature in under two weeks." },
  { slot: "ring", slotName: "Ring", item: "RAG & LLM evals", rarity: "legendary", kind: "AI", text: "Give the model the right context, then prove it's answering well before users find out it isn't." },
  { slot: "trinket", slotName: "Trinket", item: "Hotjar", rarity: "rare", kind: "Research", text: "Session recordings that found the human story behind the 54% problem." },
  { slot: "tome", slotName: "Tome", item: "Looker & Metabase", rarity: "epic", kind: "Data", text: "Dashboards people trust, so decisions stop being debates." },
];

export const LIFETIME = [
  { value: "8", unit: "years", label: "building products" },
  { value: "$3M+", unit: "", label: "revenue directly generated" },
  { value: "1M+", unit: "", label: "users impacted" },
  { value: "3,000+", unit: "", label: "people trained" },
  { value: "15+", unit: "", label: "experiments in two quarters" },
  { value: "70%", unit: "", label: "experiment win rate" },
  { value: "11", unit: "", label: "people on the largest team led" },
  { value: "3", unit: "", label: "continents worked across" },
];

export const UNLOCKS: { place: string; year: string; skills: string[] }[] = [
  { place: "academy", year: "2015", skills: ["Diplomacy", "Treasurer"] },
  { place: "inventos", year: "2018", skills: ["No-code MVPs", "Client delivery"] },
  { place: "itau", year: "2021", skills: ["Teaching at scale", "Internal products"] },
  { place: "aristo", year: "2022", skills: ["Pricing & retention", "Building a product org"] },
  { place: "studywise", year: "2023", skills: ["Fundraising", "Community-led growth"] },
  { place: "sonae", year: "2024", skills: ["AI agents", "B2B SaaS"] },
  { place: "embroker", year: "2024", skills: ["Growth experimentation", "Revenue metrics"] },
];

export const TITLES = ["Founder", "Head of Product", "Coach to 3,000", "Antler alum"];
