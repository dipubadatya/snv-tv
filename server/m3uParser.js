
import dotenv from 'dotenv';

// Load project-root .env before reading process.env for PLAYLIST_SOURCES (required in ESM)
dotenv.config({
  path: new URL('../.env', import.meta.url),
  quiet: true,
});

function readEnvPlaylistUrl(envKey) {
  const raw = process.env[envKey];
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^['"]|['"]$/g, '');
}

export const PLAYLIST_SOURCES = [
  {
    id: 's1',
    label: 'S1',
    name: 'Server 1',
    subtitle: 'SNV-Prime+',
    url: readEnvPlaylistUrl('PLAYLIST_SNV_PRIME'),
  },
  {
    id: 's2',
    label: 'S2',
    name: 'Server 2',
    subtitle: 'SNV-Ultra',
    url: readEnvPlaylistUrl('PLAYLIST_SNV_ULTRA'),
  },
  {
    id: 's3',
    label: 'S3',
    name: 'Server 3',
    subtitle: 'Auto-Master',
    url: readEnvPlaylistUrl('PLAYLIST_SNV_AUTO'),
  },
  {
    id: 'f1',
    label: 'FREE 1',
    name: 'Free TV',
    subtitle: 'India FTA',
    url: readEnvPlaylistUrl('PLAYLIST_FREE_INDIA'),
  },
  {
    id: 'f2',
    label: 'FREE 2',
    name: 'Free TV+',
    subtitle: 'Hindi Live',
    url: readEnvPlaylistUrl('PLAYLIST_FREE_HINDI'),
  },
];

export const DEFAULT_SOURCE_ID =
  PLAYLIST_SOURCES.find((s) => Boolean(s.url))?.id || 's1';
export const DEFAULT_M3U_URLS = PLAYLIST_SOURCES.map((s) => s.url).filter(Boolean);
export const DEFAULT_M3U_URL = DEFAULT_M3U_URLS[0] || '';

// Clean Indian languages: Hindi, Odia, Telugu, English
export const ALLOWED_LANGUAGES = new Set(['Hindi', 'Odia', 'Telugu', 'English']);

// Explicit Odia channels
const ODIA_IDS = new Set([
  '631', '686', '696', '702', '703', '704', '718', '722', '751',
  '779', '781', '1427', '1481', '1510', '1692', '1956', '1957', '1958', '3115', '3267', '595',
]);

// Explicit Telugu Channel IDs (JioTV / Live IDs)
const TELUGU_IDS = new Set([
  '157', '158', '159', '160', '161', '162', '163', '168', '170', '171',
  '172', '241', '242', '243', '244', '245', '246', '247', '248', '249',
  '250', '251', '252', '253', '254', '444', '445', '446', '447', '448',
  '449', '450', '521', '522', '523', '524', '525', '526', '527', '528',
  '705', '706', '707', '708', '709', '710', '711', '712', '713', '714',
  '861', '862', '863', '864', '865', '866', '867', '868', '869', '870',
  '1110', '1111', '1112', '1201', '1202', '1203', '1204', '1205',
]);

// Explicit Devotional channel IDs / name keywords
const DEVOTIONAL_IDS = new Set([
  '175', '288', '466', '593', '594', '595', '596', '597', '598', '599',
  '601', '602', '608', '611', '776', '794', '801', '828', '835', '856',
  '879', '887', '939', '972', '1077', '1078', '1193', '1212', '1224',
  '1278', '1407', '1426', '1543', '1549', '1554', '1568', '1605', '1607',
  '1795', '1885', '1901', '1958', '1967', '2322', '2784', '2947', '3038',
  '3107', '3177', '3236', '3244', '3313', '3320', '3334', '3357', '3361',
  '3366', '3370', '3459', '3493', '3503', '3519',
]);

// Flagship channel priority rankings
const PRIORITY_MAP = new Map([
  // Telugu Flagships
  ['157', 100], // Star Maa HD
  ['158', 99],  // Gemini TV HD
  ['159', 98],  // Zee Telugu HD
  ['160', 97],  // ETV HD
  ['161', 96],  // Star Maa Movies HD
  ['162', 95],  // Gemini Movies HD
  ['163', 94],  // Zee Cinemalu HD
  ['168', 93],  // Star Maa Music
  ['170', 92],  // Gemini Music HD
  ['171', 91],  // ETV Cinema
  ['172', 90],  // ETV Plus
  ['241', 89],  // TV9 Telugu
  ['242', 88],  // NTV Telugu
  ['243', 87],  // ABN Andhra Jyothi
  ['244', 86],  // Sakshi TV
  ['245', 85],  // V6 News
  ['246', 84],  // T News
  ['247', 83],  // 10TV Telugu
  ['861', 82],  // Bhakti TV
  ['862', 81],  // SVBC

  // Hindi Entertainment
  ['1132', 100], // Star Plus HD
  ['144', 99],   // Colors HD
  ['291', 98],   // SET HD
  ['167', 97],   // Zee TV HD
  ['931', 95],   // Star Bharat HD
  ['472', 94],   // And TV HD
  ['202', 92],   // DD National
  ['279', 90],   // Colors Rishtey
  ['1143', 89],  // Star Utsav
  ['1961', 88],  // Shemaroo TV
  ['2078', 87],  // Shemaroo Umang
  ['3382', 86],  // EPIC TV

  // Hindi Movies
  ['156', 100],  // Star Gold HD
  ['165', 99],   // Zee Cinema HD
  ['1477', 98],  // Colors Cineplex HD
  ['185', 97],   // And Pictures HD
  ['1113', 96],  // Star Gold Select HD
  ['3096', 95],  // Star Gold 2 HD
  ['1668', 94],  // And Xplor HD
  ['482', 92],   // Colors Cineplex
  ['1763', 91],  // Colors Cineplex Bollywood
  ['1450', 90],  // Colors Cineplex Superhit

  // Odia Flagships
  ['703', 100],  // Tarang
  ['722', 99],   // Zee Sarthak
  ['3267', 98],  // Star Kiran
  ['1956', 97],  // Sidharth TV
  ['704', 96],   // OTV
  ['686', 95],   // Alankar
  ['751', 94],   // Tarang Music
  ['595', 93],   // Prarthana Life
  ['1958', 92],  // Sidharth Bhakti
  ['1957', 91],  // Sidharth Gold
  ['718', 90],   // Kanak News
  ['696', 89],   // News18 Odia
  ['781', 88],   // Kalinga TV
  ['779', 87],   // Prameya News 7

  // Sports Flagships
  ['1108', 100], // Star Sports 1 Hindi HD
  ['1106', 99],  // Star Sports 1 HD
  ['1109', 98],  // Star Sports 2 HD
  ['1984', 97],  // Star Sports 2 Hindi HD
  ['460', 96],   // Star Sports Select 1 HD
  ['461', 95],   // Star Sports Select 2 HD
  ['889', 94],   // Jio Sports HD
  ['875', 93],   // Eurosport HD
  ['204', 92],   // DD Sports
]);

// Name-based priority rankings
const NAME_PRIORITY_RULES = [
  // Telugu priority rules
  [/\b(?:star\s*)?maa\s*tv\b/i, 100],
  [/\bgemini\s*tv\b/i, 99],
  [/\bzee\s*telugu\b/i, 98],
  [/\betv\s*telugu\b|\betv\s*hd\b/i, 97],
  [/\b(?:star\s*)?maa\s*movies\b/i, 96],
  [/\bgemini\s*movies\b/i, 95],
  [/\bzee\s*cinemalu\b/i, 94],
  [/\betv\s*cinema\b/i, 93],
  [/\b(?:star\s*)?maa\s*music\b/i, 92],
  [/\bgemini\s*music\b/i, 91],
  [/\btv9\s*telugu\b/i, 90],
  [/\bntv\s*news\b|\bntv\s*telugu\b/i, 89],
  [/\babn\s*andhra\b/i, 88],
  [/\bsakshi\s*tv\b/i, 87],
  [/\bv6\s*news\b/i, 86],
  [/\bbhakti\s*tv\b/i, 95],
  [/\bsvbc\b/i, 94],

  // Hindi priority rules
  [/\bstar plus\b/i, 100],
  [/\b(?:aapka )?colors\b(?!.*cineplex)(?!.*rishtey)(?!.*infinity)/i, 99],
  [/\b(?:set|sony tv|sony entertainment)\b/i, 98],
  [/\bzee tv\b/i, 97],
  [/\b(?:sony )?sab\b/i, 96],
  [/\bstar bharat\b/i, 95],
  [/\b(?:&|and)\s*tv\b/i, 94],
  [/\bstar gold\b(?!\s*(?:2|select|romance|thrills))/i, 100],
  [/\bzee cinema\b/i, 99],
  [/\bcolors cineplex\b(?!\s*(?:bollywood|superhit))/i, 98],
  [/\b(?:&|and)\s*pictures\b/i, 97],
  [/\bsony max\b(?!\s*2)/i, 97],

  // Odia priority rules
  [/\btarang\b(?!\s*music)/i, 100],
  [/\bzee sarthak\b/i, 99],
  [/\bstar kiran\b/i, 98],
  [/\bsidharth tv\b/i, 97],
  [/\b(?:otv|odisha tv)\b/i, 96],
  [/\balankar\b/i, 95],
  [/\btarang music\b/i, 94],
  [/\bprarthana\b/i, 93],

  // Sports & News
  [/\bstar sports 1 hindi\b/i, 100],
  [/\bstar sports 1\b/i, 99],
  [/\baaj tak\b/i, 100],
  [/\babp news\b/i, 99],
];

function getPriorityByName(name) {
  for (const [regex, score] of NAME_PRIORITY_RULES) {
    if (regex.test(name)) return score;
  }
  return 0;
}

function stripGroupPrefix(rawGroup) {
  return (rawGroup || '')
    .replace(/^Jiotv\+\s*♨️\s*/i, '')
    .replace(/^JioTV\+?\s*/i, '')
    .trim();
}

function cleanChannelTitle(title) {
  let clean = (title || '').trim();
  clean = clean.replace(/^(?:ODIA|ODITVA|HINDI|TELUGU)\s*\|\s*/i, '').trim();
  if (clean.endsWith('.') && !clean.endsWith('Jr.')) {
    clean = clean.replace(/\.+$/, '').trim() + ' (Alt)';
  }
  return clean;
}

// Foreign Stalker group prefixes (Indian regional groups like telugu, tamil, etc. REMOVED from here)
const EXCLUDED_STALKER_GROUP_PREFIXES = new Set([
  'afghani', 'africa', 'albania', 'albanian', 'arabic', 'argentina', 'armenian', 'australia',
  'austria', 'azerbaijan', 'belgium', 'bolivia', 'bosnia', 'brazil', 'bulgaria', 'canada',
  'caribbean', 'chile', 'china', 'colombia', 'costa rica', 'croatia', 'cuba', 'cyprus', 'czech',
  'denmark', 'dominican', 'dutch', 'ecuador', 'el salvador', 'estonia', 'ex-yu', 'finland',
  'france', 'french', 'georgia', 'german', 'germany', 'greece', 'greek', 'guatemala', 'honduras',
  'hungarian', 'hungary', 'indonesia', 'iran', 'iraq', 'israel', 'italian', 'italy', 'japan',
  'kazakhstan', 'korea', 'kurdish', 'latino', 'latvia', 'lebanon', 'lithuania', 'malaysia',
  'mandarin', 'mexico', 'nepali', 'netherlands', 'new zealand', 'nicaragua', 'norway', 'panama',
  'paraguay', 'peru', 'philippines', 'poland', 'polish', 'portugal', 'portuguese', 'puerto rico',
  'romania', 'romanian', 'russia', 'russian', 'scandinavia', 'serbia', 'sinhala', 'slovakia',
  'slovenia', 'somalia', 'spain', 'spanish', 'sweden', 'switzerland', 'taiwan', 'thailand',
  'turkey', 'turkish', 'uk', 'ukraine', 'uruguay', 'usa', 'usa regional', 'venezuela', 'vietnam'
]);

// Non-Indian country domain extensions in tvg-id
const NON_INDIAN_TVG_ID_REGEX = /\.(es|pt|br|fr|de|it|ru|ua|pl|ro|tr|gr|nl|be|ch|at|se|no|dk|fi|cz|sk|hu|bg|hr|rs|si|ba|mk|al|jp|kr|cn|tw|hk|th|vn|id|ph|my|ae|sa|eg|ir|iq|pk|bd|np|lk|mx|ar|co|cl|pe|ve|ec|gt|cu|do|bo|py|uy|us|ca|au|nz)(\b|@)/i;

// Regex for Portuguese, Spanish, Latin American, and Foreign European channels
const FOREIGN_CHANNEL_REGEX = /\b(rtp\s*\d*|sic\s*\w*|tvi\s*\w*|globo|record\s*tv|bandeirantes|sbt|canal brasil|telecine|sport tv|benfica|porto canal|antena 3|la 1|la 2|cuatro|telecinco|la sexta|rtve|movistar|telemundo|univision|azteca|televisa|canal sur|las estrellas|trece|cazavision|toros|tve|clarovideo|win sports|caracol|rcn|directv|dsports|espn brasil|combate|premiere|novelas|telenovela|telefe|eltrece|argentina|mexico|colombia|chile|peru|ecuador|venezuela|brasil|brazil|portugal|espana|spain|italiano|rai \d|mediaset|france \d|m6|tf1|canal\+|zdf|ard|das erste|wdr|rtl\b|sat\.1|prosieben|npo \d|vrt|rtbf|tvp \d|polsat|pro tv|ert \d|mega tv|skai|star channel greece|atv\b|show tv|kanal d|star tv turkey|trt \d|al arabiya|al jazeera arabic|mbc \d|rotana|dubai tv|cctv|cgtn|nhk world|arirang|kbs world|russia today|rt news|1tv ru|rossiya|match tv|fox news|fox business|fox sports|c span|cp24|ctv news|bnn bloomberg|cbs news|abc news|cheddar news|sky sports news|espn \d|nhl|nfl|nba|mlb|ncaa|wnba|dazn|bein|fubo|peacock|bally|triller|semillitas|plim plim|game toon|ultra kids|fastway|desi junction)\b/i;

// Positive match for Indian & National channels
const INDIAN_CHANNEL_REGEX = /\b(star|colors|zee|sony|set\b|sab tv|aaj tak|abp|ndtv|republic|india tv|india news|news\s*18|news nation|news 24|dd |doordarshan|sansad|dangal|anmol|b4u|goldmines|shemaroo|big magic|epic\b|nazara|pogo|cartoon network|hungama|nick|disney|discovery|animal planet|history tv|nat geo|national geographic|travelxp|mtv|9xm|9x|zing|zoom|mastiii|e24|music india|showbox|aastha|sanskar|satsang|sadhna|bhakti|shri|ishwar|jinvani|divya|vedic|hare krsna|sanatan|sai|amrit|peace of mind|maha movie|manoranjan|filmy|bollywood|bolly|hindi|india|bharat|desh|hindustan|samachar|khabar|cnbc|et now|times now|mirror now|wion|bigg boss|kapil|taarak|cid|crime patrol|tarang|sarthak|kalinga|kanak|prameya|nandighosha|argus|badakhabar|sidharth|alankar|prarthana|otv|mbc|odisha|odia|oriya|maa tv|gemini|etv|sakshi|ntv|tv9|v6 news|10tv|t news|bhakti tv|svbc|swayam prabha|pm e vidya)\b/i;

// Approved Indian & National English channels
const INDIAN_ENGLISH_CHANNELS = /\b(bbc world|bbc news|cnn|cnbc tv18|et now|times now|mirror now|india today|wion|al jazeera|news x|newsx|dw\b|euro news|channel news asia|bloomberg|yahoo finance|firstpost|toi global|republic tv|movies now|mn\+|mnx|romedy|hbo|star movies|sony pix|colors infinity|lionsgate|travelxp|luxe tv|stingray|qello|docubay|inwild|intravel|journy|red bull|brave tv|eurosport|animax|disney international|good times|pocket films|nat geo|nick junior|nick jr|nick hd\+|investigation discovery english|ftv hd|wild earth|sky sports cricket|willow)\b/i;

function detectLanguage(id, title, cleanGroup, innerUrl = '') {
  const tl = title.toLowerCase();
  const gl = cleanGroup.toLowerCase();
  const idl = String(id || '').toLowerCase();
  const urlLower = String(innerUrl || '').toLowerCase();

  // 0. Country domain check in tvg-id
  if (NON_INDIAN_TVG_ID_REGEX.test(idl) && !idl.endsWith('.in') && !/@(hindi|odia|telugu|english)\b/i.test(idl)) {
    return 'Foreign';
  }

  // 1. Explicit Odia detection
  if (
    ODIA_IDS.has(id) ||
    gl === 'odia' ||
    /@odia\b/i.test(idl) ||
    /\b(odia|oriya|odisha|orissa|oditva|tarang|sarthak|kalinga|zee kalinga|kanak news|prameya|nandighosha|argus news|badakhabar|naxatra|smbc insight|sidharth|star kiran|alankar|prarthana life|prarthana|otv|mbc|jay jagannath)\b/i.test(title)
  ) {
    return 'Odia';
  }

  // 2. Explicit Telugu detection
  if (
    TELUGU_IDS.has(id) ||
    gl === 'telugu' ||
    /@telugu\b/i.test(idl) ||
    /\b(telugu|etv\b|gemini|maa tv|star maa|sakshi|tv9 telugu|ntv\b|ntv news|dd yadagiri|dd saptagiri|bhakti tv|svbc|v6 news|t news|10tv|abn andhra|mahaa news|raj news telugu|cvr news|hmtv|vanitha|zee cinemalu|etv plus|etv cinema|etv life|etv andhra|etv telangana|gemini movies|gemini music|gemini comedy|gemini life|star maa movies|star maa gold|star maa music)\b/i.test(tl)
  ) {
    return 'Telugu';
  }

  // 3. Stalker portal "GROUP | SUBGROUP" prefix detection
  if (gl.includes('|')) {
    const [prefixRaw] = gl.split('|').map((s) => s.trim());
    if (prefixRaw === 'odia' || prefixRaw === 'oditva') return 'Odia';
    if (prefixRaw === 'telugu') return 'Telugu';
    if (prefixRaw === 'hindi') {
      if (/\b(tamil|malayalam|kannada|bengali|marathi|gujarati|punjabi|bhojpuri|urdu)\b/i.test(tl)) {
        return 'Regional';
      }
      return 'Hindi';
    }
    if (EXCLUDED_STALKER_GROUP_PREFIXES.has(prefixRaw)) return 'Foreign';
    if (prefixRaw === 'english') {
      if (FOREIGN_CHANNEL_REGEX.test(tl)) return 'Foreign';
      if (INDIAN_ENGLISH_CHANNELS.test(tl) || INDIAN_CHANNEL_REGEX.test(tl)) return 'English';
      return 'Foreign';
    }
    if (prefixRaw === 'sports') {
      if (/\bhindi\b/i.test(tl)) return 'Hindi';
      if (/\btelugu\b/i.test(tl)) return 'Telugu';
      if (/\b(star sports|sony sports|sony ten|sony six|jio sports|dd sports|eurosport|willow|cricket|india)\b/i.test(tl)) {
        return 'English';
      }
      return 'Foreign';
    }
  }

  // 4. Reject foreign
  if (FOREIGN_CHANNEL_REGEX.test(tl)) return 'Foreign';
  if (/\|\s*(?:uk|usa|us|ca|au|nz|de|fr|es|it|pt|br|tr|al|pl|ro|ru|gr|nl|ar|af|ir|pk|bd|np|bk)\b/i.test(tl)) return 'Foreign';
  if (/\b(?:hd usa|hd uk|usa hd|uk hd|spain|portugal|brasil|brazil|latino|mexico|argentina|france|deutsch|italia)\b/i.test(tl)) return 'Foreign';

  // 5. Positive Indian English match
  if (INDIAN_ENGLISH_CHANNELS.test(tl)) {
    return 'English';
  }

  // 6. Positive Hindi match
  if (/\bhindi\b/i.test(tl) || /@hindi\b/i.test(idl)) {
    return 'Hindi';
  }

  if (INDIAN_CHANNEL_REGEX.test(tl)) {
    if (/\b(cnbc tv18|et now|times now|mirror now|india today|wion|ndtv 24|cnn|bbc|discovery|animal planet|history|nat geo|movies now|mn\+|mnx|romedy|sony pix|star movies|star sports 1 english|star sports 2|star sports select|eurosport|willow|disney international|nick jr)\b/i.test(tl)) {
      return 'English';
    }
    return 'Hindi';
  }

  // 7. JioTV Numeric ID check (Server 1 channels)
  if (/^\d{1,4}$/.test(id) && Number(id) < 4000) {
    return 'Hindi';
  }

  // 8. STRICT FALLBACK
  return 'Foreign';
}

function detectGenre(id, title, cleanGroup) {
  const tl = title.toLowerCase();
  const gl = cleanGroup.toLowerCase();
  const groupTokens = gl
    .split(/[;|]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const hasGroup = (...names) => groupTokens.some((tok) => names.includes(tok));

  // 1. Kids
  if (
    hasGroup('kids', 'animation', '24x7 kids movies', '24x7 cartoons') ||
    /\b(cartoon network|pogo|nick\b|nickelodeon|nick junior|nick jr|nick hd|sonic\b|disney|hungama|discovery kids|gubbare|power kids|green gold|zb cartoon|animax|chutti|kochu|kushi|chintu|sony yay|super hungama|hooplakidz|hi dost|wow kidz|epic kids|doraemon|shin-chan|mr bean|jungle book|chhota bheem|motu patlu|oggy|little singham|nursery)\b/i.test(tl)
  ) {
    return 'Kids';
  }

  // 2. Devotional
  if (
    DEVOTIONAL_IDS.has(id) ||
    hasGroup('devotional', 'religious') ||
    /\b(aastha|sanskar|bhakti|bhakthi|bhakti tv|svbc|satsang|sadhna\b|prarthana|jinvani|ishwar|paras tv|dharma|dharm|darshan|divya|vedic|hare krsna|sanatan|sai leela|santvani|iskcon|amritwani|peace of mind|atmadarshan|sharnam|soham|nimbark|manav dharam|amarnathji|kripa tv|adhyatma|salangpur|shri shyam|godlywood|gospel|loveworld|angel tv|swastik tv|aadinath|aaseervatham|jay jagannath|bhajan)\b/i.test(tl)
  ) {
    return 'Devotional';
  }

  // 3. Sports
  if (
    hasGroup('sports', 'cricket', 'cricket replay') ||
    /\b(star sports|jio sports|dd sports|eurosport|sports|jiogames|mi tv|brave tv|red bull|lancs tv|pickleball|pentathlon|ten sports|sony ten|sony six|sky sports cricket|willow|cric \d)\b/i.test(tl)
  ) {
    return 'Sports';
  }

  // 4. News
  if (
    hasGroup('news') ||
    /\b(news\d*|aaj tak|abp |india tv|india today|ndtv|republic|times now|mirror now|wion|al jazeera|cnn|bbc|dw\b|firstpost|sansad|samachar|khabar|tv9 telugu|tv9|ntv\b|abn andhra|sakshi|v6 news|t news|10tv|mahaa news|raj news|cvr news|hmtv|otv|odisha tv|kanak|prameya|kalinga tv|zee kalinga|nandighosha|argus|badakhabar|naxatra|smbc insight|mbc\b)\b/i.test(tl)
  ) {
    return 'News';
  }

  // 5. Movies
  if (
    (hasGroup('movies', 'classic', 'cinema', '24x7 movies', 'movie channels') && !/\bentertainment\b/i.test(tl)) ||
    id === '686' ||
    id === '1957' ||
    /\b(movies|movie|cinema|cineplex|star gold|and pictures|&pictures|and xplor|&xplor|zee talkies|zee action|zee classic|zee bollywood|b4u kadak|kadak|alankar|roja movies|mn\+|mnx|romedy|sony pix|star movies|hbo|lionsgate|bollyflix|bollygold|superfine films|pocket films|shemaroo bollywood|zb cinema|cine jomjomat|hiff movies|biskope|filamchi|udaya movies|gemini movies|star maa movies|zee cinemalu|etv cinema|colors cineplex|goldmines|sony max|sony wah|anmol cinema|star utsav movies|maha movie|manoranjan|shubh cinema)\b/i.test(tl)
  ) {
    return 'Movies';
  }

  // 6. Music
  if (
    hasGroup('music', '24x7 music') ||
    /\b(music|mtv|9xm|9x jalwa|9x tashan|9x jhakaas|zing|zoom|e 24|e24|tarang music|gemini music|star maa music|filmy gaane|filmi gaane|bollyraga|stingray|qello|djazz|beats|songdew|insync|yrf music|sangeet|mastiii|showbox|zb music|dayro|hindi hits)\b/i.test(tl)
  ) {
    return 'Music';
  }

  // 7. Infotainment / Documentary
  if (
    hasGroup('infotainment', 'documentary', '24x7 documentary', 'science') ||
    /\b(discovery(?! kids)|animal planet|history|nat geo|national geographic|investigation discovery|docubay|inwild|intravel|travelxp|epic tv|tlc|science|turbo)\b/i.test(tl)
  ) {
    return 'Infotainment';
  }

  // Default
  return 'Entertainment';
}

function extractTokenExpiry(cookieStr) {
  if (!cookieStr) return null;
  const m = cookieStr.match(/exp=(\d+)/);
  if (!m) return null;
  return Number(m[1]) * 1000;
}

function parsePipeStreamUrl(rawInput) {
  const input = String(rawInput || '').trim();
  const pipeIdx = input.indexOf('|');
  const pipeHeaders = {};
  if (pipeIdx === -1) {
    return { cleanUrl: input, pipeHeaders };
  }

  const cleanUrl = input.slice(0, pipeIdx).trim();
  const paramStr = input.slice(pipeIdx + 1).trim();
  if (!paramStr) {
    return { cleanUrl, pipeHeaders };
  }

  const pairs = paramStr.split(/[&;]+/);
  for (const pair of pairs) {
    const eq = pair.indexOf('=');
    if (eq <= 0) continue;
    const rawKey = pair.slice(0, eq).trim();
    const rawVal = pair.slice(eq + 1).trim();
    if (!rawKey || !rawVal) continue;
    let decodedKey = rawKey;
    let decodedVal = rawVal;
    try {
      decodedKey = decodeURIComponent(rawKey);
    } catch { }
    try {
      decodedVal = decodeURIComponent(rawVal);
    } catch { }
    const lower = decodedKey.toLowerCase();
    if (lower === 'user-agent' || lower === 'useragent') {
      pipeHeaders['User-Agent'] = decodedVal;
    } else if (lower === 'referer' || lower === 'referrer') {
      pipeHeaders['Referer'] = decodedVal;
    } else if (lower === 'cookie') {
      pipeHeaders['Cookie'] = decodedVal;
    } else if (lower === 'origin') {
      pipeHeaders['Origin'] = decodedVal;
    } else {
      pipeHeaders[decodedKey] = decodedVal;
    }
  }

  return { cleanUrl, pipeHeaders };
}

function unwrapProxyUrl(rawUrl) {
  const { cleanUrl, pipeHeaders } = parsePipeStreamUrl(rawUrl);
  let current = cleanUrl;
  let proxyBase = '';
  let isProxied = false;

  for (let hop = 0; hop < 4; hop++) {
    try {
      const parsed = new URL(current);
      if (parsed.pathname.includes('/proxy') && parsed.searchParams.has('url')) {
        const inner = parsed.searchParams.get('url');
        if (!proxyBase) {
          proxyBase = `${parsed.origin}${parsed.pathname}?url=`;
        }
        isProxied = true;
        if (inner && inner !== current) {
          current = inner;
          continue;
        }
      }
    } catch { }
    break;
  }

  let targetHost = '';
  try {
    targetHost = new URL(current).hostname;
  } catch {
    targetHost = '';
  }

  return {
    streamUrl: cleanUrl,
    innerUrl: current,
    proxyBase,
    isProxied,
    targetHost,
    pipeHeaders,
  };
}

function base64UrlToHex(val) {
  const str = String(val || '').trim();
  if (!str) return '';
  const cleanedHex = str.replace(/-/g, '');
  if (/^[0-9a-f]{32}$/i.test(cleanedHex)) {
    return cleanedHex.toLowerCase();
  }
  try {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    if (typeof atob === 'function') {
      const bin = atob(b64);
      if (bin.length === 16) {
        let hex = '';
        for (let i = 0; i < bin.length; i++) {
          hex += bin.charCodeAt(i).toString(16).padStart(2, '0');
        }
        return hex;
      }
    } else if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(b64, 'base64');
      if (buf.length === 16) {
        return buf.toString('hex').toLowerCase();
      }
    }
  } catch { }
  return str;
}

function normalizeClearKeyPart(val) {
  return base64UrlToHex(val);
}

export function parseClearKeys(licenseType, licenseKeyRaw) {
  if (!licenseKeyRaw) return null;
  const lt = String(licenseType || '').trim().toLowerCase();
  let raw = licenseKeyRaw.trim();
  if (/^https?:\/\//i.test(raw)) return null;
  const clearKeys = {};

  const hasExplicitClearKey = lt.includes('clearkey');
  const hasHexPair = /[0-9a-f-]{32,36}\s*:\s*[0-9a-f-]{32,36}/i.test(raw);
  const looksLikeJson = raw.startsWith('{') || raw.startsWith('[');
  if (!hasExplicitClearKey && !((!lt || lt === 'none') && (hasHexPair || looksLikeJson))) {
    return null;
  }

  if (!looksLikeJson && !raw.includes(':')) {
    try {
      let b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      const decoded =
        typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('utf8');
      if (decoded.trim().startsWith('{')) {
        raw = decoded.trim();
      }
    } catch { }
  }

  if (raw.startsWith('{')) {
    try {
      const obj = JSON.parse(raw);
      if (Array.isArray(obj.keys)) {
        for (const k of obj.keys) {
          if (k?.kid && k?.k) {
            const kidHex = normalizeClearKeyPart(k.kid);
            const keyHex = normalizeClearKeyPart(k.k);
            if (kidHex && keyHex) clearKeys[kidHex] = keyHex;
          }
        }
      } else if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) {
          if (typeof v === 'string' && k && v) {
            clearKeys[normalizeClearKeyPart(k)] = normalizeClearKeyPart(v);
          }
        }
      }
    } catch { }
  } else if (raw.includes(':')) {
    for (const pair of raw.split(',')) {
      const colonIdx = pair.indexOf(':');
      if (colonIdx > 0) {
        const kid = pair.slice(0, colonIdx).trim();
        const key = pair.slice(colonIdx + 1).trim();
        if (kid && key) {
          clearKeys[normalizeClearKeyPart(kid)] = normalizeClearKeyPart(key);
        }
      }
    }
  }

  return Object.keys(clearKeys).length > 0 ? clearKeys : null;
}

function detectStreamManifestType(kodiManifest, innerUrl) {
  const km = String(kodiManifest || '').trim().toLowerCase();
  if (km === 'mpd' || km === 'dash') return 'mpd';
  if (km === 'hls') return 'hls';
  const url = String(innerUrl || '');
  if (/\.mpd(\?|#|$)/i.test(url) || /\/dash\//i.test(url)) return 'mpd';
  if (/\.(mp4|mkv|webm|mov|avi|flv)(\?|#|$)/i.test(url)) return 'direct';
  return 'hls';
}

function buildDrmConfig(clearKeys) {
  if (!clearKeys) return undefined;
  const entries = Object.entries(clearKeys);
  if (entries.length === 0) return undefined;
  const primary =
    entries.find(([k, v]) => /^[0-9a-f]{32}$/i.test(k) && /^[0-9a-f]{32}$/i.test(v)) ||
    entries[0];
  return {
    type: 'clearkey',
    keyId: primary[0],
    key: primary[1],
  };
}

export function parseM3URaw(rawText, options = {}) {
  const { includeAllLanguages = false } = options;
  const lines = rawText.split(/\r?\n/);
  const channels = [];
  let cur = null;
  let globalTokenExpiry = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const idMatch = line.match(/tvg-id="([^"]*)"/);
      const nameMatch = line.match(/tvg-name="([^"]*)"/);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/);
      const grpMatch = line.match(/group-title="([^"]*)"/);
      const chnoMatch = line.match(/(?:tvg-chno|channel-number|tvg-num|chno)=(?:"([^"]*)"|'([^']*)'|(\d+))/i);
      const uaAttrMatch = line.match(/http-user-agent="([^"]*)"/);
      const refAttrMatch = line.match(/http-referr?er="([^"]*)"/);
      const commaIdx = line.lastIndexOf(',');
      const rawTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : (nameMatch?.[1] || 'Unknown Channel');
      const rawChnoStr = (chnoMatch?.[1] || chnoMatch?.[2] || chnoMatch?.[3] || '').trim();
      const parsedChno = /^\d+$/.test(rawChnoStr) ? parseInt(rawChnoStr, 10) : 0;

      cur = {
        id: idMatch?.[1] || String(channels.length + 1),
        rawName: rawTitle,
        tvgName: nameMatch?.[1] || rawTitle,
        logo: logoMatch?.[1] || '',
        rawGroup: grpMatch?.[1] || '',
        parsedChno: parsedChno > 0 ? parsedChno : 0,
        kodiprop: {},
        userAgent: uaAttrMatch?.[1] || '',
        referrer: refAttrMatch?.[1] || '',
        cookie: '',
        headers: {},
      };
    } else if (cur && line.startsWith('#KODIPROP:')) {
      const kv = line.slice('#KODIPROP:'.length);
      const eq = kv.indexOf('=');
      if (eq > 0) {
        const propKey = kv.slice(0, eq).trim();
        const propVal = kv.slice(eq + 1).trim();
        cur.kodiprop[propKey] = propVal;
        if (propKey === 'inputstream.adaptive.stream_headers') {
          const { pipeHeaders: sh } = parsePipeStreamUrl('|' + propVal);
          if (sh['User-Agent'] && !cur.userAgent) cur.userAgent = sh['User-Agent'];
          if (sh['Referer'] && !cur.referrer) cur.referrer = sh['Referer'];
          if (sh['Cookie'] && !cur.cookie) cur.cookie = sh['Cookie'];
        }
      }
    } else if (cur && line.startsWith('#EXTVLCOPT:')) {
      const kv = line.slice('#EXTVLCOPT:'.length);
      if (kv.startsWith('http-user-agent=')) {
        cur.userAgent = kv.slice('http-user-agent='.length).trim();
      } else if (kv.startsWith('http-referrer=')) {
        cur.referrer = kv.slice('http-referrer='.length).trim();
      } else if (kv.startsWith('http-referer=')) {
        cur.referrer = kv.slice('http-referer='.length).trim();
      } else if (kv.startsWith('http-cookie=')) {
        cur.cookie = kv.slice('http-cookie='.length).trim();
      }
    } else if (cur && line.startsWith('#EXTHTTP:')) {
      try {
        const obj = JSON.parse(line.slice('#EXTHTTP:'.length));
        if (obj && typeof obj === 'object') {
          for (const [hk, hv] of Object.entries(obj)) {
            if (typeof hv !== 'string' || !hv.trim()) continue;
            const val = hv.trim();
            const lower = hk.toLowerCase();
            if (lower === 'cookie') cur.cookie = val;
            else if (lower === 'user-agent') cur.userAgent = val;
            else if (lower === 'referer' || lower === 'referrer') cur.referrer = val;
            else cur.headers[hk] = val;
          }
        }
      } catch { }
    } else if (cur && !line.startsWith('#')) {
      const cleanGroup = stripGroupPrefix(cur.rawGroup);
      const name = cleanChannelTitle(cur.rawName);
      const rawTrim = cur.rawName.trim();
      const isTest =
        /^TEST\d*\s*HD$/i.test(rawTrim) ||
        /^TEST\d+$/i.test(rawTrim) ||
        /^(whats new|cricket game schedule)\b/i.test(rawTrim) ||
        /\[geo-blocked\]/i.test(rawTrim);

      const urlInfo = unwrapProxyUrl(line);
      const isRawTsStream = /\/stream\/channelid\//i.test(urlInfo.innerUrl);

      const mergedHeaders = { ...cur.headers };
      // URL pipe parameters override #EXTHTTP / #EXTVLCOPT defaults (some feeds share stale #EXTHTTP across channels)
      for (const [pk, pv] of Object.entries(urlInfo.pipeHeaders || {})) {
        const pl = pk.toLowerCase();
        if (pl === 'user-agent') cur.userAgent = pv;
        else if (pl === 'referer' || pl === 'referrer') cur.referrer = pv;
        else if (pl === 'cookie') cur.cookie = pv;
        else mergedHeaders[pk] = pv;
      }

      const language = detectLanguage(cur.id, cur.rawName, cleanGroup, urlInfo.innerUrl);
      const languageAllowed = includeAllLanguages || ALLOWED_LANGUAGES.has(language);
      const genre = detectGenre(cur.id, cur.rawName, cleanGroup);
      const isHD = /\b(HD\+?|FHD|4K|UHD|1080p|720p)\b/i.test(cur.rawName);

      const rawLicenseType = cur.kodiprop['inputstream.adaptive.license_type'] || 'none';
      const licenseKeyRaw = (cur.kodiprop['inputstream.adaptive.license_key'] || '').trim();
      const licenseUrl = /^https?:\/\//i.test(licenseKeyRaw) ? licenseKeyRaw : '';
      const clearKeys = licenseUrl ? null : parseClearKeys(rawLicenseType, licenseKeyRaw);
      const drm = buildDrmConfig(clearKeys);
      const licenseType = drm || licenseUrl ? 'clearkey' : rawLicenseType;

      const kodiManifest = cur.kodiprop['inputstream.adaptive.manifest_type'] || '';
      const manifestType = detectStreamManifestType(kodiManifest, urlInfo.innerUrl);

      const tokenExpiry = extractTokenExpiry(cur.cookie);
      if (tokenExpiry && (!globalTokenExpiry || tokenExpiry < globalTokenExpiry)) {
        globalTokenExpiry = tokenExpiry;
      }

      const isGlobalPlayable =
        urlInfo.targetHost.includes('akamaized.net') ||
        (manifestType === 'hls' && !urlInfo.isProxied);
      const basePriority =
        PRIORITY_MAP.get(cur.id) || getPriorityByName(name) || (isHD ? 45 : 30);

      if (!isTest && !isRawTsStream && languageAllowed) {
        const masterFallbackNo = channels.length + 1;
        const resolvedChNo = cur.parsedChno > 0 ? cur.parsedChno : masterFallbackNo;
        channels.push({
          id: cur.id,
          channelNo: resolvedChNo,
          channelNumber: cur.parsedChno > 0 ? cur.parsedChno : 0,
          name,
          logo: cur.logo,
          language,
          genre,
          rawGroup: cleanGroup,
          isHD,
          priority: basePriority,
          manifestType,
          licenseType,
          ...(licenseUrl ? { licenseUrl } : {}),
          clearKeys,
          ...(drm ? { drm } : {}),
          cookie: cur.cookie,
          userAgent: cur.userAgent,
          referrer: cur.referrer,
          ...(Object.keys(mergedHeaders).length > 0 ? { headers: mergedHeaders } : {}),
          streamUrl: urlInfo.streamUrl,
          innerUrl: urlInfo.innerUrl,
          proxyBase: urlInfo.proxyBase,
          targetHost: urlInfo.targetHost,
          isGlobalPlayable,
        });
      }
      cur = null;
    }
  }

  return {
    channels,
    tokenExpiry: globalTokenExpiry,
  };
}

export function mergeParsedPlaylists(parsedResults) {
  const merged = [];
  const seenUrls = new Set();
  const usedIds = new Set();
  let globalTokenExpiry = null;

  for (let srcIdx = 0; srcIdx < parsedResults.length; srcIdx++) {
    const result = parsedResults[srcIdx];
    if (!result || !Array.isArray(result.channels)) continue;

    if (
      result.tokenExpiry &&
      (!globalTokenExpiry || result.tokenExpiry < globalTokenExpiry)
    ) {
      globalTokenExpiry = result.tokenExpiry;
    }

    for (const ch of result.channels) {
      const urlKey = (ch.innerUrl || ch.streamUrl || '').trim();
      if (!urlKey || seenUrls.has(urlKey)) continue;
      seenUrls.add(urlKey);

      let uniqueId = String(ch.id || '').trim() || `ch_${srcIdx + 1}_${merged.length + 1}`;
      if (usedIds.has(uniqueId)) {
        let suffix = 2;
        while (usedIds.has(`${uniqueId}__${suffix}`)) {
          suffix++;
        }
        uniqueId = `${uniqueId}__${suffix}`;
      }
      usedIds.add(uniqueId);

      merged.push({
        ...ch,
        id: uniqueId,
        channelNo: Number(ch.channelNo) || merged.length + 1,
      });
    }
  }

  merged.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.isHD !== b.isHD) return a.isHD ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  // Preserve exact M3U tvg-chno when present; assign unique 1-based master index fallback otherwise
  const usedNumbers = new Set();
  for (const ch of merged) {
    if (Number.isInteger(ch.channelNumber) && ch.channelNumber > 0) {
      usedNumbers.add(ch.channelNumber);
    }
  }
  for (let i = 0; i < merged.length; i++) {
    const ch = merged[i];
    if (Number.isInteger(ch.channelNumber) && ch.channelNumber > 0) {
      ch.channelNo = ch.channelNumber;
    } else {
      let candidate = i + 1;
      while (usedNumbers.has(candidate)) {
        candidate++;
      }
      usedNumbers.add(candidate);
      ch.channelNumber = candidate;
      ch.channelNo = candidate;
    }
  }

  const byLanguage = {};
  const byGenre = {};
  for (const ch of merged) {
    byLanguage[ch.language] = (byLanguage[ch.language] || 0) + 1;
    byGenre[ch.genre] = (byGenre[ch.genre] || 0) + 1;
  }

  return {
    total: merged.length,
    tokenExpiry: globalTokenExpiry,
    byLanguage,
    byGenre,
    channels: merged,
  };
}

export function parseM3U(rawText) {
  return mergeParsedPlaylists([parseM3URaw(rawText)]);
}