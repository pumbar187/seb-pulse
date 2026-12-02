// Mock data, kept apart from all UI logic.
// In a real deployment these arrays are replaced by adapters in js/sources.js
// (SEB intranet API, Finansinspektionen RSS, EUR-Lex, Riksbank API, Outlook/Graph).
//
// Regulatory and market items are REAL and were checked against the primary
// source on 2026-12-02 (links in `source.url`). Items marked `sample: true`
// are FICTIONAL internal content written for the prototype.

export const SEGMENTS = [
  { id: 'pwm',    en: 'Private Wealth Management', sv: 'Private Wealth Management' },
  { id: 'fo',     en: 'Family Office',             sv: 'Family Office' },
  { id: 'adv',    en: 'Private Banking Advisory',  sv: 'Private Banking rådgivning' },
  { id: 'inv',    en: 'Investment Specialists',    sv: 'Investeringsspecialister' },
  { id: 'credit', en: 'Credit & Lending',          sv: 'Kredit & utlåning' },
];

export const ROLES = [
  { id: 'advisor',    en: 'Advisor',              sv: 'Rådgivare',          canPost: false, canApprove: false },
  { id: 'specialist', en: 'Investment specialist', sv: 'Investeringsspecialist', canPost: false, canApprove: false },
  { id: 'teamlead',   en: 'Team lead',            sv: 'Teamchef',           canPost: true,  canApprove: false },
  { id: 'compliance', en: 'Compliance',           sv: 'Compliance',         canPost: true,  canApprove: true },
  { id: 'comms',      en: 'Communications',       sv: 'Kommunikation',      canPost: true,  canApprove: true },
];

export const CATEGORIES = [
  { id: 'company',  en: 'Company news',        sv: 'Företagsnyheter',    icon: '◆' },
  { id: 'legal',    en: 'Legal & compliance',  sv: 'Juridik & compliance', icon: '§' },
  { id: 'market',   en: 'Market & societal',   sv: 'Marknad & samhälle', icon: '↗' },
  { id: 'internal', en: 'Internal affairs',    sv: 'Interna frågor',     icon: '●' },
  { id: 'events',   en: 'Events',              sv: 'Evenemang',          icon: '◷' },
  { id: 'meetings', en: 'Meeting summaries',   sv: 'Mötessammanfattningar', icon: '▶' },
];

// Region West's local markets, as listed in SEB's case presentation (Nov 2026).
export const MARKETS = [
  { id: 'gbg',       en: 'Gothenburg City',                              sv: 'Göteborg City' },
  { id: 'jkpg',      en: 'Jönköping',                                    sv: 'Jönköping' },
  { id: 'finnveden', en: 'Finnveden/Värnamo',                            sv: 'Finnveden/Värnamo' },
  { id: 'halland',   en: 'Halland: Halmstad/Falkenberg/Varberg',         sv: 'Halland: Halmstad/Falkenberg/Varberg' },
  { id: 'hisingen',  en: 'Hisingen/Hönö',                                sv: 'Hisingen/Hönö' },
  { id: 'karlstad',  en: 'Karlstad/Åmål',                                sv: 'Karlstad/Åmål' },
  { id: 'kungsbacka',en: 'Kungsbacka/Sisjön',                            sv: 'Kungsbacka/Sisjön' },
  { id: 'lerum',     en: 'Lerum/Partille',                               sv: 'Lerum/Partille' },
  { id: 'nbohus',    en: 'North Bohuslän: Kungshamn/Trollhättan/Uddevalla', sv: 'Norra Bohuslän: Kungshamn/Trollhättan/Uddevalla' },
  { id: 'sbohus',    en: 'South Bohuslän: Kungälv/Stenungssund',         sv: 'Södra Bohuslän: Kungälv/Stenungssund' },
  { id: 'sjuharad',  en: 'Sjuhärad: Borås/Ulricehamn',                   sv: 'Sjuhärad: Borås/Ulricehamn' },
  { id: 'skaraborg', en: 'Skaraborg: Lidköping/Skövde',                  sv: 'Skaraborg: Lidköping/Skövde' },
  { id: 'vetlanda',  en: 'Vetlanda',                                     sv: 'Vetlanda' },
];

// Proposed regional rule (our recommendation, not current SEB policy):
// internal meetings go into one weekly info window; the rest of the week is client time.
export const REGION_POLICY = { infoWindow: { weekday: 2, start: '08:30', end: '10:00' } };

// Who is accountable for each kind of information (proposed roles).
export const OWNERS = {
  company:  { en: 'Region West editor (Communications)', sv: 'Region Västs redaktör (Kommunikation)' },
  internal: { en: 'Region West office management',       sv: 'Kontorsledningen Region Väst' },
  legal:    { en: 'Compliance, Region West',             sv: 'Compliance, Region Väst' },
  market:   { en: 'Investment specialists',              sv: 'Investeringsspecialister' },
  events:   { en: 'Region West editor (Communications)', sv: 'Region Västs redaktör (Kommunikation)' },
  meetings: { en: 'Meeting organiser + Region West editor', sv: 'Mötesarrangör + Region Västs redaktör' },
};

// Recurring internal meetings (FICTIONAL samples modelled on the case description:
// large online meetings with thousands of attendees, divisional updates, regional and team meetings).
// oneWay: information is broadcast, little discussion → a written summary is enough (lean channel).
// core:   needed for the employee's daily decisions → attend live if it is two-way.
export const MEETINGS = [
  { id: 'm-huddle', weekday: 1, start: '08:30', minutes: 10, format: 'onsite', attendees: 8, oneWay: false, core: true,
    segments: [], roles: ['advisor', 'specialist', 'teamlead'], mandatoryFor: [],
    title: { en: 'Monday team huddle (10 min, runs on the 3-minute update)', sv: 'Måndagens teammöte (10 min, utgår från 3-minutersuppdateringen)' },
    organiser: { en: 'Your team lead', sv: 'Din teamchef' },
    purpose: { en: 'Go through this week\'s top items together and agree who does what.', sv: 'Gå igenom veckans viktigaste nyheter tillsammans och bestäm vem som gör vad.' } },
  { id: 'm-region-info', weekday: 2, start: '08:30', minutes: 45, format: 'onsite', attendees: 60, oneWay: false, core: true,
    segments: [], roles: [], mandatoryFor: [],
    title: { en: 'Region West info hour', sv: 'Region Västs informationstimme' },
    organiser: { en: 'Region West management', sv: 'Ledningen Region Väst' },
    purpose: { en: 'Regional priorities, questions and decisions – the one place for two-way internal information.', sv: 'Regionala prioriteringar, frågor och beslut – det enda forumet för internt dialogmöte.' } },
  { id: 'm-amlr', weekday: 2, start: '09:15', minutes: 45, format: 'onsite', attendees: 25, oneWay: false, core: true,
    segments: ['pwm', 'fo', 'adv'], roles: ['advisor', 'teamlead', 'compliance'], mandatoryFor: ['advisor', 'teamlead'],
    title: { en: 'AMLR readiness workshop – client documentation', sv: 'AMLR-workshop – kunddokumentation' },
    organiser: { en: 'Compliance, Region West', sv: 'Compliance, Region Väst' },
    purpose: { en: 'Practise the new ownership checks on real (anonymised) client cases.', sv: 'Öva de nya ägarkontrollerna på riktiga (anonymiserade) kundfall.' } },
  { id: 'm-strategy', weekday: 1, start: '16:00', minutes: 45, format: 'online', attendees: 800, oneWay: true, core: false,
    segments: ['pwm', 'adv', 'inv'], roles: [], mandatoryFor: [],
    title: { en: 'Investment strategy outlook (webcast)', sv: 'Investeringsstrategi – utsikter (webbsändning)' },
    organiser: { en: 'Investment Strategy, Group', sv: 'Investeringsstrategi, koncernen' },
    purpose: { en: 'House view on markets for the coming month.', sv: 'Bankens marknadssyn för den kommande månaden.' } },
  { id: 'm-wam', weekday: 3, start: '13:00', minutes: 60, format: 'online', attendees: 1200, oneWay: true, core: false,
    segments: ['pwm', 'fo', 'inv'], roles: [], mandatoryFor: [],
    title: { en: 'Wealth & Asset Management monthly update (webcast)', sv: 'Wealth & Asset Management – månadsuppdatering (webbsändning)' },
    organiser: { en: 'Wealth & Asset Management division', sv: 'Divisionen Wealth & Asset Management' },
    purpose: { en: 'Division news, product changes and results.', sv: 'Nyheter från divisionen, produktförändringar och resultat.' } },
  { id: 'm-credit', weekday: 3, start: '15:00', minutes: 60, format: 'online', attendees: 40, oneWay: false, core: true,
    segments: ['credit'], roles: [], mandatoryFor: [],
    title: { en: 'Credit policy forum', sv: 'Kreditpolicyforum' },
    organiser: { en: 'Credit, Region West', sv: 'Kredit, Region Väst' },
    purpose: { en: 'Discuss changes in lending policy and difficult cases.', sv: 'Diskutera ändringar i kreditpolicyn och svåra ärenden.' } },
  { id: 'm-townhall', weekday: 4, start: '10:00', minutes: 60, format: 'online', attendees: 5000, oneWay: true, core: false,
    segments: [], roles: [], mandatoryFor: [],
    title: { en: 'Group town hall (online, all employees)', sv: 'Koncernens stormöte (online, alla medarbetare)' },
    organiser: { en: 'Group Communications', sv: 'Koncernkommunikation' },
    purpose: { en: 'CEO update on strategy and results for all employees.', sv: 'VD:s genomgång av strategi och resultat för alla medarbetare.' } },
  { id: 'm-esg', weekday: 4, start: '14:00', minutes: 45, format: 'online', attendees: 600, oneWay: true, core: false,
    segments: ['pwm', 'adv', 'inv'], roles: [], mandatoryFor: [],
    title: { en: 'Sustainable products briefing (webcast)', sv: 'Hållbara produkter – genomgång (webbsändning)' },
    organiser: { en: 'Wealth & Asset Management division', sv: 'Divisionen Wealth & Asset Management' },
    purpose: { en: 'New sustainable fund range and how to present it.', sv: 'Det nya utbudet hållbara fonder och hur det presenteras.' } },
  { id: 'm-fo-clinic', weekday: 5, start: '13:00', minutes: 60, format: 'onsite', attendees: 12, oneWay: false, core: false,
    segments: ['fo'], roles: [], mandatoryFor: [],
    title: { en: 'Family Office case clinic', sv: 'Family Office – ärendeklinik' },
    organiser: { en: 'Family Office Sweden', sv: 'Family Office Sverige' },
    purpose: { en: 'Peer discussion of complex family cases. Useful, not essential every week.', sv: 'Kollegial diskussion om komplexa familjeärenden. Nyttigt, men inte nödvändigt varje vecka.' } },
];

export const URGENCY = ['info', 'important', 'urgent'];

// Demo employees. Passwords are demo-only and listed on the login screen.
// Each gets an encrypted personal vault on first run.
export const DEMO_USERS = [
  { username: 'anna',  password: 'demo-anna',  name: 'Anna Lindqvist', role: 'advisor',    segments: ['pwm', 'adv'],     office: 'gbg' },
  { username: 'erik',  password: 'demo-erik',  name: 'Erik Johansson', role: 'teamlead',   segments: ['fo', 'pwm'],      office: 'jkpg' },
  { username: 'sara',  password: 'demo-sara',  name: 'Sara Nilsson',   role: 'compliance', segments: ['pwm', 'fo', 'adv', 'inv', 'credit'], office: 'gbg' },
];

const ALL = ['pwm', 'fo', 'adv', 'inv', 'credit'];

export const POSTS = [
  // ───────────── Legal & compliance (real) ─────────────
  {
    id: 'p-amla-consult', category: 'legal', urgency: 'info', date: '2026-12-02',
    segments: ALL, roles: ['compliance', 'teamlead'], readMinutes: 1,
    source: { name: 'Finansinspektionen', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'AMLA consults on three new AML proposals', sv: 'Amla tar emot synpunkter på tre nya regelförslag' },
    summary: {
      en: 'The EU anti-money-laundering authority AMLA wants comments on a technical standard for supervisory colleges and two guidelines: base amounts for sanction fees, and outsourcing / third-party arrangements.',
      sv: 'EU:s penningtvättsmyndighet Amla vill ha synpunkter på en teknisk standard om tillsynskollegier och två riktlinjer: grundbelopp för sanktionsavgifter samt utkontraktering och tredjepartsarrangemang.',
    },
    impact: {
      en: 'No client action. Compliance may want to feed SEB\'s view through the Swedish Bankers\' Association.',
      sv: 'Ingen kundåtgärd. Compliance kan vilja lämna SEB:s syn via Svenska Bankföreningen.',
    },
  },
  {
    id: 'p-aml-reporting', category: 'legal', urgency: 'important', date: '2026-11-26',
    segments: ALL, roles: ['compliance', 'teamlead'], readMinutes: 1,
    source: { name: 'Finansinspektionen', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'AML periodic reporting changes in 2027', sv: 'Ändrad periodisk rapportering om penningtvätt 2027' },
    summary: {
      en: 'The yearly AML report to FI changes next year: new questions are added and the report is split into three parts. EBA has published the new questions for Q1 2027.',
      sv: 'Den årliga penningtvättsrapporteringen till FI ändras nästa år: nya frågor tillkommer och rapporten delas upp i tre delar. EBA har publicerat de nya frågorna för första kvartalet 2027.',
    },
    impact: {
      en: 'Team leads: expect data requests from Compliance in Q1 about client risk classes in your book.',
      sv: 'Teamchefer: räkna med dataförfrågningar från Compliance under Q1 om kundernas riskklasser.',
    },
    action: { en: 'Check client risk classifications are up to date', sv: 'Kontrollera att kundernas riskklassning är aktuell', due: '2027-02-15' },
  },
  {
    id: 'p-amlr-2027', category: 'legal', urgency: 'important', date: '2026-11-24',
    segments: ['pwm', 'fo', 'adv'], roles: ['advisor', 'teamlead', 'compliance'], readMinutes: 2,
    source: { name: 'EUR-Lex – Regulation (EU) 2024/1624', url: 'https://eur-lex.europa.eu/eli/reg/2024/1624/oj', kind: 'eu' },
    title: { en: 'EU AML Regulation (AMLR) applies from 10 July 2027', sv: 'EU:s penningtvättsförordning (AMLR) gäller från 10 juli 2027' },
    summary: {
      en: 'One directly applicable EU rulebook replaces national AML laws. Customer due diligence and beneficial-ownership checks become harmonised across the EU; AMLA starts selecting banks for direct supervision in 2027.',
      sv: 'En direkt tillämplig EU-förordning ersätter nationella penningtvättslagar. Kundkännedom och kontroll av verklig huvudman harmoniseras i hela EU; Amla börjar välja ut banker för direkt tillsyn under 2027.',
    },
    impact: {
      en: 'Clients with holding companies, trusts or foundations will be asked for more ownership documentation. Start collecting it at your next regular review, not in a rush in June.',
      sv: 'Kunder med holdingbolag, truster eller stiftelser kommer att behöva lämna mer ägardokumentation. Börja samla in den vid nästa ordinarie genomgång, inte i juni.',
    },
    action: { en: 'List clients with complex ownership structures', sv: 'Lista kunder med komplexa ägarstrukturer', due: '2027-03-31' },
  },
  {
    id: 'p-ris', category: 'legal', urgency: 'info', date: '2026-11-18',
    segments: ['pwm', 'adv', 'inv'], roles: ['advisor', 'specialist', 'teamlead', 'compliance'], readMinutes: 2,
    source: { name: 'European Commission / ESMA', url: 'https://finance.ec.europa.eu/capital-markets-union-and-financial-markets/retail-investment-strategy_en', kind: 'eu' },
    title: { en: 'Retail Investment Strategy: no commission ban, but a "value for money" test', sv: 'Retail Investment Strategy: inget provisionsförbud, men ett "value for money"-test' },
    summary: {
      en: 'The EU political agreement (Dec 2025) dropped the planned partial ban on inducements. Instead firms must show a tangible client benefit, disclose inducement costs separately and benchmark product costs. ESMA\'s technical advice is due by 1 October 2027; application is expected around 2028.',
      sv: 'EU:s politiska överenskommelse (dec 2025) slopade det planerade delvisa provisionsförbudet. I stället ska företag visa en konkret kundnytta, redovisa provisionskostnader separat och jämföra produktkostnader. Esmas tekniska råd ska lämnas senast 1 oktober 2027; tillämpning väntas runt 2028.',
    },
    impact: {
      en: 'Nothing changes for clients yet. Expect clients to ask about fund costs; FI\'s active-vs-index comparison (see Market) is a good talking point.',
      sv: 'Inget ändras för kunderna ännu. Räkna med frågor om fondavgifter; FI:s jämförelse aktiva fonder mot index (se Marknad) är ett bra samtalsunderlag.',
    },
  },
  {
    id: 'p-t1', category: 'legal', urgency: 'important', date: '2026-10-22',
    segments: ['pwm', 'inv', 'adv'], roles: ['advisor', 'specialist', 'teamlead'], readMinutes: 1,
    source: { name: 'Finansinspektionen / ESMA', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'EU moves to T+1 settlement on 11 October 2027', sv: 'EU går över till T+1-avveckling den 11 oktober 2027' },
    summary: {
      en: 'The full EU rule set is in place: securities trades will settle one business day after the trade instead of two. ESMA urges firms to finish adjustments and start testing.',
      sv: 'Hela EU-regelverket är på plats: värdepappersaffärer avvecklas en bankdag efter affären i stället för två. Esma uppmanar företagen att bli klara och börja testa.',
    },
    impact: {
      en: 'Clients selling to fund a purchase get cash one day sooner, but must have cash or securities ready one day sooner too. Mention it to clients who trade actively.',
      sv: 'Kunder som säljer får likvid en dag tidigare, men måste också ha likvid eller värdepapper på plats en dag tidigare. Nämn det för aktiva kunder.',
    },
  },
  {
    id: 'p-ai-act', category: 'legal', urgency: 'info', date: '2026-07-27',
    segments: ['credit', 'adv'], roles: ['compliance', 'teamlead'], readMinutes: 1,
    source: { name: 'EU – Digital Omnibus on AI', url: 'https://artificialintelligenceact.eu/ai-act-explorer/digital-omnibus/', kind: 'eu' },
    title: { en: 'AI Act: high-risk rules (e.g. credit scoring) moved to 2 Dec 2027', sv: 'AI-förordningen: högriskregler (t.ex. kreditprövning) flyttas till 2 dec 2027' },
    summary: {
      en: 'The Digital Omnibus entered into force on 27 July 2026. Obligations for stand-alone high-risk AI systems (Annex III, which includes creditworthiness assessment) now apply from 2 December 2027 instead of 2 August 2026.',
      sv: 'Digital Omnibus trädde i kraft 27 juli 2026. Kraven på fristående högrisk-AI (bilaga III, där kreditvärdighetsbedömning ingår) gäller nu från 2 december 2027 i stället för 2 augusti 2026.',
    },
    impact: {
      en: 'No change for advisors today. Any AI tool that scores clients\' creditworthiness will need extra documentation before the deadline.',
      sv: 'Ingen förändring för rådgivare i dag. AI-verktyg som bedömer kunders kreditvärdighet behöver extra dokumentation före tidsgränsen.',
    },
  },
  {
    id: 'p-ccd2', category: 'legal', urgency: 'important', date: '2026-10-13',
    segments: ['credit', 'adv'], roles: ['advisor', 'teamlead', 'compliance'], readMinutes: 1,
    source: { name: 'Finansinspektionen', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'New consumer credit rules: FI regulations adopted', sv: 'Nya konsumentkreditregler: FI har beslutat föreskrifter' },
    summary: {
      en: 'FI\'s board adopted new and amended regulations and general guidelines to implement the new EU Consumer Credit Directive (2023/2225), which applies from 20 November 2026.',
      sv: 'FI:s styrelse beslutade om nya och ändrade föreskrifter och allmänna råd för att genomföra det nya konsumentkreditdirektivet (2023/2225), som tillämpas från 20 november 2026.',
    },
    impact: {
      en: 'Affects unsecured consumer loans and credit offered to private clients; check the updated creditworthiness and information steps in the credit process.',
      sv: 'Påverkar konsumentkrediter till privatkunder; kontrollera de uppdaterade stegen för kreditprövning och information i kreditprocessen.',
    },
  },
  {
    id: 'p-fraud', category: 'legal', urgency: 'urgent', date: '2026-11-20',
    segments: ALL, roles: ['advisor', 'teamlead', 'compliance', 'specialist'], readMinutes: 1,
    source: { name: 'Finansinspektionen', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'FI maps how ~170 firms fight investment fraud', sv: 'FI kartlägger hur ca 170 företag motverkar investeringsbedrägerier' },
    summary: {
      en: 'Fraudsters use increasingly advanced methods to lure people into fake investments. FI is now surveying about 170 financial firms on how they detect and stop investment fraud. Q3 figures show the problem continues.',
      sv: 'Bedragare använder allt mer avancerade metoder för att lura människor till falska investeringar. FI kartlägger nu hur cirka 170 finansiella företag upptäcker och stoppar investeringsbedrägerier. Siffrorna för Q3 visar att problemet består.',
    },
    impact: {
      en: 'Older and high-net-worth clients are prime targets. A two-minute warning in your next client meeting is the cheapest protection there is.',
      sv: 'Äldre och förmögna kunder är huvudmål. En tvåminutersvarning vid nästa kundmöte är det billigaste skyddet som finns.',
    },
    action: { en: 'Warn clients about investment fraud in December meetings', sv: 'Varna kunder för investeringsbedrägerier vid decembermötena', due: '2026-12-23' },
  },

  // ───────────── Market & societal (real) ─────────────
  {
    id: 'p-riksbank', category: 'market', urgency: 'important', date: '2026-11-04',
    segments: ALL, roles: ['advisor', 'specialist', 'teamlead'], readMinutes: 1,
    source: { name: 'Sveriges Riksbank', url: 'https://www.riksbank.se/sv/press-och-publicerat/nyheter-och-pressmeddelanden/pressmeddelanden/2026/styrrantan-hojs-till-2-procent/', kind: 'authority' },
    title: { en: 'Riksbank raises policy rate to 2.00 %', sv: 'Riksbanken höjer styrräntan till 2,00 %' },
    summary: {
      en: 'Up 0.25 points, applied from 11 November 2026, citing a stronger economy and cost increases from supply disruptions. Further hikes are likely in the coming year if the outlook holds. Next decision: 16 December 2026.',
      sv: 'Höjning med 0,25 procentenheter från 11 november 2026, med hänvisning till starkare ekonomi och kostnadsökningar från störda leveranskedjor. Fler höjningar är troliga under nästa år om utsikterna håller. Nästa beslut: 16 december 2026.',
    },
    impact: {
      en: 'Clients with variable-rate mortgages or lombard loans will ask whether to fix. Prepare a short view before the 16 December decision.',
      sv: 'Kunder med rörliga bolån eller värdepapperskrediter kommer att fråga om bindning. Förbered en kort bedömning före beslutet 16 december.',
    },
    action: { en: 'Prepare rate talking points before 16 Dec decision', sv: 'Förbered räntebudskap före beslutet 16 dec', due: '2026-12-15' },
  },
  {
    id: 'p-isk', category: 'market', urgency: 'important', date: '2026-11-27',
    segments: ['pwm', 'adv', 'fo'], roles: ['advisor', 'specialist', 'teamlead'], readMinutes: 1,
    source: { name: 'Riksgälden', url: 'https://www.riksgalden.se/var-verksamhet/statslanerantan/', kind: 'authority' },
    title: { en: 'ISK tax 2027: 1.164 % – highest on record', sv: 'ISK-skatt 2027: 1,164 % – den högsta hittills' },
    summary: {
      en: 'The government bond rate on 30 November 2026 was fixed at 2.88 %. The 2027 flat-rate return is 3.88 %, giving an effective tax of 1.164 % (2026: 1.065 %). The first 300,000 SEK stay tax-free.',
      sv: 'Statslåneräntan per 30 november 2026 fastställdes till 2,88 %. Schablonräntan för 2027 blir 3,88 %, vilket ger en effektiv skatt på 1,164 % (2026: 1,065 %). De första 300 000 kronorna är fortsatt skattefria.',
    },
    impact: {
      en: 'Example: 2 MSEK on ISK → (2,000,000 − 300,000) × 1.164 % ≈ 19,800 SEK tax. Good moment to review ISK vs. endowment insurance vs. depot for larger clients.',
      sv: 'Exempel: 2 Mkr på ISK → (2 000 000 − 300 000) × 1,164 % ≈ 19 800 kr i skatt. Bra tillfälle att se över ISK, kapitalförsäkring och depå för större kunder.',
    },
    action: { en: 'Flag year-end ISK review for clients above 1 MSEK', sv: 'Planera ISK-genomgång vid årsskiftet för kunder över 1 Mkr', due: '2026-12-31' },
  },
  {
    id: 'p-fixed', category: 'market', urgency: 'info', date: '2026-11-20',
    segments: ['credit', 'adv'], roles: ['advisor', 'teamlead'], readMinutes: 1,
    source: { name: 'Finansinspektionen', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'More borrowers fix their mortgage rate – as rates rise', sv: 'Fler väljer att binda bolånen – samtidigt stiger räntorna' },
    summary: {
      en: 'FI\'s new figures show a growing share of new mortgage borrowers choosing fixed rates. In September the fixed share rose while fixing became more expensive.',
      sv: 'FI:s nya siffror visar att en allt större andel av nya bolånetagare väljer bunden ränta. I september ökade andelen bundna lån samtidigt som det blev dyrare att binda.',
    },
    impact: {
      en: 'Useful context alongside the Riksbank decision when clients ask "everyone else is fixing – should I?".',
      sv: 'Bra bakgrund tillsammans med Riksbankens beslut när kunder frågar "alla binder – ska jag också?".',
    },
  },
  {
    id: 'p-funds', category: 'market', urgency: 'info', date: '2026-11-11',
    segments: ['pwm', 'adv', 'inv'], roles: ['advisor', 'specialist'], readMinutes: 1,
    source: { name: 'Finansinspektionen', url: 'https://www.fi.se/sv/publicerat/nyheter/', kind: 'regulator' },
    title: { en: 'FI: how much active funds really differ from the index', sv: 'FI: så mycket skiljer sig aktiva fonder från index' },
    summary: {
      en: 'Actively managed funds often cost much more than index funds. FI published new figures showing how active the management really is, so savers can see what they pay for.',
      sv: 'Aktivt förvaltade fonder kostar ofta betydligt mer än indexfonder. FI har publicerat nya siffror som visar hur aktiv förvaltningen egentligen är, så att sparare ser vad de betalar för.',
    },
    impact: {
      en: 'Expect informed clients to bring these numbers. Be ready to explain the active share and fees of the funds you recommend.',
      sv: 'Räkna med att pålästa kunder tar med sig siffrorna. Var beredd att förklara aktiv andel och avgifter för de fonder du rekommenderar.',
    },
  },

  // ───────────── Company / internal / events (FICTIONAL samples) ─────────────
  {
    id: 'p-kickoff', category: 'company', urgency: 'info', date: '2026-11-30', sample: true,
    segments: ALL, roles: [], readMinutes: 1,
    source: { name: 'Region West – Communications', url: '', kind: 'internal' },
    title: { en: 'Region West kick-off 2027: save the date', sv: 'Region Västs kick-off 2027: boka datumet' },
    summary: {
      en: 'All Private Banking staff in Region West meet in Göteborg on 14 January 2027, 08:30–12:00. Agenda: 2027 priorities, the new client review rhythm and AMLR readiness.',
      sv: 'All personal inom Private Banking i Region Väst träffas i Göteborg den 14 januari 2027, 08.30–12.00. Agenda: prioriteringar 2027, ny rytm för kundgenomgångar och förberedelser inför AMLR.',
    },
    impact: { en: 'Block the morning now; client meetings that day should start after 13:00.', sv: 'Blockera förmiddagen nu; kundmöten den dagen bör börja efter 13.00.' },
    action: { en: 'Attend Region West kick-off', sv: 'Delta i Region Västs kick-off', due: '2027-01-14' },
  },
  {
    id: 'p-elearning', category: 'internal', urgency: 'urgent', date: '2026-11-28', sample: true,
    segments: ALL, roles: [], readMinutes: 1,
    source: { name: 'Group Compliance', url: '', kind: 'internal' },
    title: { en: 'Annual AML e-learning due 18 December', sv: 'Årlig AML-utbildning senast 18 december' },
    summary: {
      en: 'The yearly anti-money-laundering e-learning (about 45 minutes) must be completed by everyone in client-facing roles by 18 December 2026.',
      sv: 'Den årliga utbildningen om penningtvätt (ca 45 minuter) ska vara genomförd av alla i kundnära roller senast 18 december 2026.',
    },
    impact: { en: 'Book 45 minutes in a gap between meetings – the app can suggest one.', sv: 'Boka 45 minuter i en lucka mellan möten – appen kan föreslå en.' },
    action: { en: 'Complete AML e-learning', sv: 'Genomför AML-utbildningen', due: '2026-12-18' },
  },
  {
    id: 'p-review-rhythm', category: 'company', urgency: 'important', date: '2026-11-25', sample: true,
    segments: ['pwm', 'fo'], roles: ['advisor', 'teamlead'], readMinutes: 2,
    source: { name: 'Head of Private Banking Region West', url: '', kind: 'internal' },
    title: { en: 'New client review rhythm for PWM and Family Office', sv: 'Ny rytm för kundgenomgångar inom PWM och Family Office' },
    summary: {
      en: 'From Q1 2027, top-tier clients get a structured review every six months instead of yearly. A shorter prep template replaces the old 6-page form.',
      sv: 'Från Q1 2027 får de största kunderna en strukturerad genomgång var sjätte månad i stället för en gång per år. En kortare förberedelsemall ersätter det gamla 6-sidiga formuläret.',
    },
    impact: { en: 'Less paperwork per meeting, more meetings. Team leads will share the new template in December.', sv: 'Mindre pappersarbete per möte, fler möten. Teamcheferna delar den nya mallen i december.' },
    attachments: [{ name: 'Client-review-template-2027.pdf', size: '214 KB' }],
  },
  {
    id: 'p-fo-governance', category: 'company', urgency: 'info', date: '2026-11-19', sample: true,
    segments: ['fo'], roles: ['advisor', 'teamlead', 'specialist'], readMinutes: 2,
    source: { name: 'Family Office Sweden', url: '', kind: 'internal' },
    title: { en: 'Family governance toolkit now available', sv: 'Verktygslåda för familjestyrning finns nu' },
    summary: {
      en: 'A new toolkit for family charters, next-generation meetings and succession planning is available for Family Office advisors, including a client-ready presentation.',
      sv: 'En ny verktygslåda för familjekonstitutioner, möten med nästa generation och generationsskiften finns nu för Family Office-rådgivare, inklusive en presentation för kunder.',
    },
    impact: { en: 'Useful for the generational wealth transfer seminar in January.', sv: 'Användbar inför seminariet om generationsskiften i januari.' },
    attachments: [{ name: 'Family-governance-toolkit.pptx', size: '3.1 MB' }],
  },
  {
    id: 'p-seminar', category: 'events', urgency: 'info', date: '2026-11-27', sample: true,
    segments: ['pwm', 'fo'], roles: ['advisor', 'teamlead'], readMinutes: 1,
    source: { name: 'Region West – Client Events', url: '', kind: 'internal' },
    title: { en: 'Client seminar: generational wealth transfer, 21 January', sv: 'Kundseminarium: generationsskifte, 21 januari' },
    summary: {
      en: 'Evening seminar for invited clients in Göteborg on 21 January 2027, 17:30. Each advisor can invite up to five client households. Invitations close 8 January.',
      sv: 'Kvällsseminarium för inbjudna kunder i Göteborg den 21 januari 2027, kl. 17.30. Varje rådgivare kan bjuda in upp till fem kundhushåll. Sista dag för inbjudan 8 januari.',
    },
    impact: { en: 'A good reason to call clients you have not met this year.', sv: 'Ett bra skäl att ringa kunder du inte träffat i år.' },
    action: { en: 'Send seminar invitations to clients', sv: 'Skicka seminarieinbjudningar till kunder', due: '2027-01-08' },
  },
  {
    id: 'p-sum-townhall', category: 'meetings', urgency: 'info', date: '2026-11-27', sample: true, meetingId: 'm-townhall',
    segments: [], roles: [], readMinutes: 1,
    source: { name: 'Region West editor – summary of the Group town hall', url: '', kind: 'internal' },
    title: { en: 'Town hall in 3 minutes: three things that matter for Private Banking', sv: 'Stormötet på 3 minuter: tre saker som spelar roll för Private Banking' },
    summary: {
      en: '1) Growth in Private Banking outside Stockholm stays a priority for 2027. 2) A new advisory tool is piloted in Q2. 3) No change to the bonus model. Recording available on the intranet (60 min).',
      sv: '1) Tillväxt inom Private Banking utanför Stockholm är fortsatt prioriterat 2027. 2) Ett nytt rådgivningsverktyg testas under Q2. 3) Ingen ändring av bonusmodellen. Inspelning finns på intranätet (60 min).',
    },
    impact: { en: 'Nothing to do now. You saved the 60-minute webcast – this summary was checked by the organiser.', sv: 'Inget att göra nu. Du sparade den 60 minuter långa sändningen – sammanfattningen är granskad av arrangören.' },
  },
  {
    id: 'p-sum-wam', category: 'meetings', urgency: 'important', date: '2026-11-25', sample: true, meetingId: 'm-wam',
    segments: ['pwm', 'fo', 'inv'], roles: [], readMinutes: 1,
    source: { name: 'Region West editor – summary of the WAM monthly update', url: '', kind: 'internal' },
    title: { en: 'WAM update in 3 minutes: two fund changes clients will notice', sv: 'WAM-uppdateringen på 3 minuter: två fondändringar som kunderna märker' },
    summary: {
      en: 'Two funds merge in February 2027 and one fee is lowered. Client letters go out automatically in January.',
      sv: 'Två fonder slås samman i februari 2027 och en avgift sänks. Kundbrev skickas automatiskt i januari.',
    },
    impact: { en: 'Expect questions after the letters arrive; a Q&A sheet comes from the editor before 15 January.', sv: 'Räkna med frågor när breven kommer; redaktören skickar ett frågor-och-svar-underlag före 15 januari.' },
    action: { en: 'Check which of your clients hold the merging funds', sv: 'Kontrollera vilka av dina kunder som äger fonderna som slås samman', due: '2027-01-15' },
  },
  {
    id: 'p-jkpg-breakfast', category: 'events', urgency: 'info', date: '2026-11-29', sample: true, markets: ['jkpg', 'finnveden', 'vetlanda'],
    segments: ['pwm', 'fo', 'adv'], roles: [], readMinutes: 1,
    source: { name: 'Jönköping office', url: '', kind: 'internal' },
    title: { en: 'Jönköping: client breakfast on the 2027 market outlook, 22 January', sv: 'Jönköping: kundfrukost om marknadsutsikterna 2027, 22 januari' },
    summary: {
      en: 'Breakfast seminar at the Jönköping office, Södra Strandgatan 13, 22 January 2027 at 07:45. Room for 30 guests; Värnamo and Vetlanda advisors are welcome to invite clients.',
      sv: 'Frukostseminarium på kontoret i Jönköping, Södra Strandgatan 13, 22 januari 2027 kl. 07.45. Plats för 30 gäster; rådgivare i Värnamo och Vetlanda får gärna bjuda in kunder.',
    },
    impact: { en: 'A natural reason to meet clients you have not seen this autumn.', sv: 'Ett naturligt skäl att träffa kunder du inte sett i höst.' },
    action: { en: 'Invite up to three client households', sv: 'Bjud in upp till tre kundhushåll', due: '2027-01-12' },
  },
  {
    id: 'p-gbg-parking', category: 'internal', urgency: 'info', date: '2026-11-26', sample: true, markets: ['gbg', 'hisingen', 'lerum', 'kungsbacka'],
    segments: [], roles: [], readMinutes: 1,
    source: { name: 'Gothenburg City office', url: '', kind: 'internal' },
    title: { en: 'Gothenburg: client parking moves during renovation (Jan–Mar)', sv: 'Göteborg: kundparkeringen flyttar under renoveringen (jan–mar)' },
    summary: {
      en: 'From 7 January 2027 client parking is in the garage next door. Reception has free parking tickets.',
      sv: 'Från 7 januari 2027 finns kundparkeringen i garaget intill. Receptionen har gratis parkeringsbiljetter.',
    },
    impact: { en: 'Mention it in meeting invitations to clients who drive.', sv: 'Nämn det i mötesinbjudan till kunder som kommer med bil.' },
  },
  {
    id: 'p-holiday', category: 'internal', urgency: 'info', date: '2026-11-21', sample: true,
    segments: ALL, roles: [], readMinutes: 1,
    source: { name: 'Region West – Office', url: '', kind: 'internal' },
    title: { en: 'Holiday staffing: register by 10 December', sv: 'Bemanning i jul: anmäl senast 10 december' },
    summary: {
      en: 'Each team needs one advisor reachable on 28–30 December. Register your availability with your team lead by 10 December.',
      sv: 'Varje team behöver en rådgivare nåbar 28–30 december. Anmäl din tillgänglighet till din teamchef senast 10 december.',
    },
    impact: { en: 'Clients with year-end transactions need someone to call.', sv: 'Kunder med transaktioner vid årsskiftet behöver någon att ringa.' },
    action: { en: 'Register holiday availability', sv: 'Anmäl tillgänglighet i jul', due: '2026-12-10' },
  },
].map(p => ({ status: 'published', author: p.source.name, attachments: [], ...p }));
// Older drafts of this file used a free-text office name.
export const marketOf = office => MARKETS.find(m => m.id === office) ? office : 'gbg';
