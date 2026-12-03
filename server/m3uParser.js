// Smart M3U Parser + Indian Broadcast Categorization Engine

export const PLAYLIST_SOURCES = [
  {
    id: 's1',
    label: 'S1',
    name: 'Server 1',
    subtitle: 'JioTV+ HD',
    url: 'https://jiobkl.ytzinadabaad.workers.dev/',

  },
  {
    id: 's2',
    label: 'S2',
    name: 'Server 2',
    subtitle: 'Stream-x',
    url: 'https://saregojoone.gojosareone1.workers.dev/',
  },
  {
    id: 's3',
    label: 'S3',
    name: 'Server 3',
    subtitle: 'Live Portal',
    url: 'https://snv-tv.dipubadatya113.workers.dev/m3u',

  },
  {
    id: 'freetv',
    label: 'Free TV',
    name: 'Free TV',
    subtitle: 'Free IPTV',
    url: 'https://iptv-org.github.io/iptv/countries/in.m3u',
  },
];

export const DEFAULT_SOURCE_ID = 's1';
export const DEFAULT_M3U_URLS = PLAYLIST_SOURCES.map((s) => s.url);
export const DEFAULT_M3U_URL = DEFAULT_M3U_URLS[0];

// Only expose clean Indian Hindi, Odia, and National/Indian English channels
export const ALLOWED_LANGUAGES = new Set(['Hindi', 'Odia', 'english']);

// Explicit Odia channels (including those dumped into Unknown in raw M3U)
const ODIA_IDS = new Set([
  '631', '686', '696', '702', '703', '704', '718', '722', '751',
  '779', '781', '1427', '1481', '1510', '1692', '1956', '1957', '1958', '3115', '3267', '595',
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

// Flagship channel priority rankings so top HD & iconic channels appear first
const PRIORITY_MAP = new Map([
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
  ['3383', 85],  // Nazara
  ['3223', 84],  // Shark Tank India S5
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
  ['182', 88],   // B4U Movies
  ['1295', 87],  // B4U Kadak
  ['487', 86],   // Zee Bollywood
  ['488', 85],   // Zee Action
  ['1691', 84],  // Zee Classic
  ['3097', 83],  // Star Gold Romance
  ['3098', 82],  // Star Gold Thrills
  // Odia Flagships
  ['703', 100],  // Tarang
  ['722', 99],   // Zee Sarthak
  ['3267', 98],  // Star Kiran
  ['1956', 97],  // Sidharth TV
  ['704', 96],   // OTV
  ['686', 95],   // Alankar (Odia Movies)
  ['751', 94],   // Tarang Music
  ['595', 93],   // Prarthana Life (Odia Devotional)
  ['1958', 92],  // Sidharth Bhakti
  ['1957', 91],  // Sidharth Gold
  ['718', 90],   // Kanak News
  ['696', 89],   // News18 Odia
  ['781', 88],   // Kalinga TV
  ['779', 87],   // Prameya News 7
  ['1427', 86],  // Nandighosha
  ['1481', 85],  // Argus News
  ['702', 84],   // DD Oriya
  ['631', 82],   // MBC
  ['1692', 80],  // Badakhabar
  // Kids Flagships
  ['3436', 100], // Cartoon Network HD+ Hindi
  ['816', 99],   // Cartoon Network Hindi
  ['559', 98],   // Pogo Hindi
  ['545', 97],   // Nick Hindi
  ['1373', 96],  // Disney Channel
  ['1391', 95],  // Hungama
  ['1392', 94],  // Super Hungama
  ['815', 93],   // Sonic Hindi
  ['554', 92],   // Discovery Kids Hindi
  ['1374', 91],  // Disney Junior
  ['548', 90],   // Nickelodeon Jr.
  ['1226', 89],  // Nick HD+
  ['1079', 88],  // Cartoon Network HD+ English
  ['1375', 87],  // Disney International HD
  ['3385', 86],  // Gubbare
  ['3467', 85],  // Green Gold TV
  ['2258', 84],  // Animax
  ['2774', 83],  // Power Kids TV
  // Devotional Flagships
  ['175', 100],  // Aastha
  ['288', 99],   // Sanskar
  ['595', 98],   // Prarthana Life
  ['1958', 97],  // Sidharth Bhakti
  ['594', 96],   // Aastha Bhajan
  ['597', 95],   // Satsang TV
  ['593', 94],   // Sadhna
  ['879', 93],   // Hare Krsna
  ['2784', 92],  // ISKCON Bangalore
  ['596', 91],   // Jinvani TV
  ['794', 90],   // Peace of Mind
  ['1407', 89],  // Sai Leela
  ['1554', 88],  // Sanatan TV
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
  // News Flagships
  ['173', 100],  // Aaj Tak
  ['177', 99],   // ABP News India
  ['235', 98],   // India TV
  ['258', 97],   // NDTV India
  ['231', 96],   // News 18 India
  ['504', 95],   // Zee News
  ['1403', 94],  // Republic Bharat
  ['203', 93],   // DD News
  ['255', 92],   // NDTV 24x7
  ['383', 91],   // Times NOW
  ['493', 90],   // India Today
  ['492', 89],   // CNN NEWS18
  ['143', 88],   // CNBC TV18 Prime
  ['193', 87],   // CNN
  // English Movies / Global Playable
  ['151', 99],   // Movies Now HD
  ['477', 98],   // MN+ HD
  ['877', 97],   // MNX HD
  ['1401', 96],  // Romedy Now
  // Infotainment
  ['3444', 100], // Discovery HD Hindi
  ['3451', 99],  // Animal Planet HD Hindi
  ['146', 98],   // History TV18 HD
  ['463', 97],   // Discovery HD English
  ['1332', 96],  // Nat Geo Wild HD
  ['286', 95],   // Animal Planet HD English
  ['164', 94],   // Travelxp HD
  // Music
  ['1145', 100], // MTV HD
  ['587', 99],   // 9XM
  ['183', 98],   // B4U Music
  ['440', 97],   // 9X Jalwa
  ['585', 96],   // Zing
  ['592', 95],   // ZOOM
]);

// Name-based priority rankings so flagship Indian channels appear first on all servers (even when tvg-id differs)
const NAME_PRIORITY_RULES = [
  [/\bstar plus\b/i, 100],
  [/\b(?:aapka )?colors\b(?!.*cineplex)(?!.*rishtey)(?!.*infinity)/i, 99],
  [/\b(?:set|sony tv|sony entertainment)\b/i, 98],
  [/\bzee tv\b/i, 97],
  [/\b(?:sony )?sab\b/i, 96],
  [/\bstar bharat\b/i, 95],
  [/\b(?:&|and)\s*tv\b/i, 94],
  [/\bdd national\b/i, 92],
  [/\bdangal\b(?!\s*2)/i, 91],
  [/\bcolors rishtey\b/i, 90],
  [/\bstar utsav\b(?!\s*movies)/i, 89],
  [/\bstar gold\b(?!\s*(?:2|select|romance|thrills))/i, 100],
  [/\bzee cinema\b/i, 99],
  [/\bcolors cineplex\b(?!\s*(?:bollywood|superhit))/i, 98],
  [/\b(?:&|and)\s*pictures\b/i, 97],
  [/\bsony max\b(?!\s*2)/i, 97],
  [/\bgoldmines\b(?!\s*(?:2|bollywood|action|movies))/i, 93],
  [/\bb4u movies\b/i, 88],
  [/\btarang\b(?!\s*music)/i, 100],
  [/\bzee sarthak\b/i, 99],
  [/\bstar kiran\b/i, 98],
  [/\bsidharth tv\b/i, 97],
  [/\b(?:otv|odisha tv)\b/i, 96],
  [/\balankar\b/i, 95],
  [/\btarang music\b/i, 94],
  [/\bprarthana\b/i, 93],
  [/\bkanak news\b/i, 90],
  [/\bnews\s*18 odi/i, 89],
  [/\bkalinga tv\b/i, 88],
  [/\bcartoon network\b/i, 100],
  [/\bpogo\b/i, 98],
  [/\bnick(?:elodeon)?\b(?!\s*jr)/i, 97],
  [/\bdisney channel\b|\bdisney tv\b/i, 96],
  [/\bhungama\b/i, 95],
  [/\bdiscovery kids\b/i, 92],
  [/\bsonic\b/i, 92],
  [/\bsony yay\b/i, 91],
  [/\baaj tak\b/i, 100],
  [/\babp news\b/i, 99],
  [/\bindia tv\b/i, 98],
  [/\bndtv india\b/i, 97],
  [/\bnews\s*18 india\b/i, 96],
  [/\bzee news\b/i, 95],
  [/\brepublic bharat\b/i, 94],
  [/\bstar sports 1 hindi\b/i, 100],
  [/\bstar sports 1\b/i, 99],
  [/\bstar sports 2\b/i, 98],
  [/\bdd sports\b/i, 92],
  [/\bmtv\b/i, 100],
  [/\b9xm\b/i, 99],
  [/\bb4u music\b/i, 98],
  [/\b9x jalwa\b/i, 97],
  [/\bzing\b/i, 96],
  [/\bzoom\b/i, 95],
  [/\baastha\b/i, 100],
  [/\bsanskar\b/i, 99],
  [/\bdiscovery\b(?!\s*kids)/i, 98],
  [/\banimal planet\b/i, 97],
  [/\bhistory tv/i, 96],
  [/\bnat geo\b|\bnational geographic\b/i, 95],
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
  // Strip redundant Stalker portal language prefixes like "ODIA | ZEE SARTHAK TV" or "HINDI | STAR PLUS"
  clean = clean.replace(/^(?:ODIA|ODITVA|HINDI)\s*\|\s*/i, '').trim();
  // Clean trailing dots from NW18 mirror entries like "News18 Odia."
  if (clean.endsWith('.') && !clean.endsWith('Jr.')) {
    clean = clean.replace(/\.+$/, '').trim() + ' (Alt)';
  }
  return clean;
}

const EXCLUDED_STALKER_GROUP_PREFIXES = new Set([
  'afghani', 'africa', 'albanian', 'arabic', 'bengali', 'bhojpuri', 'caribbean',
  'ex-yu', 'french', 'german', 'greek', 'gujarati', 'hungarian', 'iran',
  'italian', 'kannada', 'malayalam', 'mandarin', 'marathi', 'nepali', 'polish',
  'portuguese', 'punjabi', 'romanian', 'russian', 'sinhala', 'spanish', 'tamil',
  'telugu', 'turkish', 'urdu',
]);

const EXCLUDED_ENGLISH_SUBGROUPS = new Set([
  'usa regional', 'uk', 'usa', 'canada', 'australia', 'new zealand', 'christmas',
  '24x7 actors', '24x7 classic series', '24x7 ott series',
]);

const ALLOWED_SPORTS_SUBGROUPS = new Set([
  'cricket', 'cricket replay',
]);

function detectLanguage(id, title, cleanGroup, innerUrl = '') {
  const tl = title.toLowerCase();
  const gl = cleanGroup.toLowerCase();
  const idl = String(id || '').toLowerCase();
  const urlLower = String(innerUrl || '').toLowerCase();

  // 0. Stalker portal "GROUP | SUBGROUP" prefix detection (used in S2)
  if (gl.includes('|')) {
    const [prefixRaw, subRaw = ''] = gl.split('|').map((s) => s.trim());
    if (prefixRaw === 'odia' || prefixRaw === 'oditva') return 'Odia';
    if (prefixRaw === 'hindi') {
      // Check if an explicit regional token is embedded inside a Hindi group
      if (/\b(tamil|telugu|malayalam|kannada|bengali|marathi|gujarati|punjabi|bhojpuri|urdu|nepali)\b/i.test(tl)) {
        return 'Regional';
      }
      return 'Hindi';
    }
    if (EXCLUDED_STALKER_GROUP_PREFIXES.has(prefixRaw)) return 'Regional';
    if (prefixRaw === 'religious' && subRaw === 'islam') return 'Foreign';
    if (prefixRaw === 'english') {
      if (EXCLUDED_ENGLISH_SUBGROUPS.has(subRaw)) return 'Foreign';
      if (/\b(french|spanish|german|portuguese|italian|polish|lebanon|polska|arabic|turkish)\b/i.test(tl)) {
        return 'Foreign';
      }
      if (/\b(uk|usa|canada|australia|nz)\b/i.test(tl) && !/\b(india|hindi|sony|star|zee|colors|discovery|nat geo|history|animal planet|cartoon network|pogo|nick|disney|cnbc|ndtv|wion|times now|bbc|cnn)\b/i.test(tl)) {
        return 'Foreign';
      }
      return 'English';
    }
    if (prefixRaw === 'sports') {
      if (/\b(tamil|telugu|malayalam|kannada|bengali|marathi|punjabi)\b/i.test(tl)) return 'Regional';
      if (/\bhindi\b/i.test(tl)) return 'Hindi';
      if (
        ALLOWED_SPORTS_SUBGROUPS.has(subRaw) ||
        /\b(star sports|sony sports|sony ten|sony six|jio sports|dd sports|eurosport|willow|cricket|india)\b/i.test(tl)
      ) {
        return 'English';
      }
      return 'Foreign';
    }
  }

  // 0b. Explicit tvg-id language tags from iptv-org (e.g. WOWKidz.in@Hindi, @Tamil, @Nepal)
  if (/@odia\b/i.test(idl)) return 'Odia';
  if (/@hindi\b/i.test(idl)) return 'Hindi';
  if (/@english\b/i.test(idl)) return 'English';
  if (/@(tamil|telugu|malayalam|kannada|bengali|marathi|gujarati|punjabi|bhojpuri|assamese|urdu|konkani|manipuri|kashmiri|sindhi|maithili|santali)\b/i.test(idl)) {
    return 'Regional';
  }
  if (/@(nepal|nepali|bangladesh|pakistan|srilanka|bhutan)\b/i.test(idl)) return 'Foreign';

  // 1. Explicit Odia detection first
  if (
    ODIA_IDS.has(id) ||
    gl === 'odia' ||
    /\b(odia|oriya|odisha|orissa|oditva|tarang|sarthak|kalinga|zee kalinga|kanak news|prameya|nandighosha|argus news|badakhabar|naxatra|smbc insight|sidharth|star kiran|alankar|prarthana life|prarthana|otv|mbc|jay jagannath)\b/i.test(title)
  ) {
    return 'Odia';
  }

  // 2. Explicit regional Indian & foreign language exclusion
  if (
    /\b(tamil|tamilan|sun tv|vijay|kalaignar|jaya tv|puthiya|polimer|thanthi|captain|makkal|suriya tv|roja tv|roja movies|aryaa tv|isai aruvi|isaiaruvi|chithiram|dhool tv|7s music|vaanavil|suriyan|thalaa|peppers tv|raj digital|tunes 6|dd podhigai|chutti|adithya|sirippoli|seithigal|sathiyam|vendhar|k tv|ktv|murasa|vasanth)\b/i.test(tl) ||
    gl === 'tamil'
  ) {
    return 'Tamil';
  }
  if (
    /\b(telugu|etv|gemini|maa tv|star maa|sakshi|tv9 telugu|ntv|abn|mahaa|t sat|venkateshwar|bhakthi siri|bhakti tv|6 tv|10 tv|99tv|dd yadagiri|dd saptagiri|kushi tv|tollywood|tolly tv|vanitha|cvr|hm tv|hmtv|v6 news|t news|svbc|subhavaartha|aradhana)\b/i.test(tl) ||
    gl === 'telugu'
  ) {
    return 'Telugu';
  }
  if (
    /\b(malayalam|kerala|asianet|mazhavil|manorama|mathrubhumi|kaumudy|kairali|amrita|surya|flowers|reporter|24 news|kochu tv|wayanad|jeevan tv|jaihind|mediaone|janam tv|we tv|kappa tv|safari tv|shaloam|shalom|dd malayalam)\b/i.test(tl) ||
    gl === 'malayalam'
  ) {
    return 'Malayalam';
  }
  if (
    /\b(kannada|karnataka|udaya|suvarna|public tv|public movies|public music|tv9 kannada|kasturi|ashwaveega|janataa tv|r maxx|chintu tv|dd chandana|colors kannada|zee kannada|sirikannada|newsfirst kannada|dighvijay|vistara|ayush tv)\b/i.test(tl) ||
    gl === 'kannada'
  ) {
    return 'Kannada';
  }
  if (
    /\b(bengali|bangla|kolkata|tripura|abp ananda|zee bangla|star jalsha|jalsha|colors bangla|aakaash|sangeet bangla|rupashi|cine jomjomat|zillar barta|stv bangla|dd bangla|calcutta news|cn tv|r plus|tara muzic|dhoom music|ctvn|high news|enterr10 bangla|sony aath)\b/i.test(tl) ||
    gl === 'bengali' ||
    gl === 'bangla'
  ) {
    return 'Bengali';
  }
  if (
    /\b(marathi|lokmat|maharashtra|zee marathi|zee talkies|zee yuva|zee chitramandir|star pravah|pravah picture|colors marathi|abp majha|saam|fakt marathi|shemaroo marathibana|9x jhakaas|sangeet marathi|sony marathi|dd sahyadri|soneri cinema|maiboli|jai maharashtra)\b/i.test(tl) ||
    gl === 'marathi'
  ) {
    return 'Marathi';
  }
  if (
    /\b(gujarati|gujarat|sandesh|vtv|gstv|abp asmita|colors gujarati|cnbc bazaar|salangpur|dayro|garvi gujarat|dd girnar|vande gujarat|mantavya|vr live)\b/i.test(tl) ||
    gl === 'gujarati'
  ) {
    return 'Gujarati';
  }
  if (
    /\b(punjabi|punjab|ptc|mh one|mh1|mh 1|chardikla|pitara|pitaara|gtc punjabi|punjabi shorts|9x tashan|balle balle|tabbar hits|andy haryana|dd punjabi|7x music|only music|brit asia|global punjab|jus punjabi|hamdard)\b/i.test(tl) ||
    gl === 'punjabi' ||
    urlLower.includes('7xpunjabi')
  ) {
    return 'Punjabi';
  }
  if (
    /\b(bhojpuri|bhoj|anjantv|anjan tv|mahua|dabangg|b4u bhojpuri|filamchi|zee ganga|zee biskope|epic bhojpuri|sangeet bhojpuri|oscar movies bhojpuri|passand|dd bihar)\b/i.test(tl) ||
    gl === 'bhojpuri'
  ) {
    return 'Bhojpuri';
  }
  if (
    /\b(assamese|assam|north east|ne bharat|prag|dy365|pratidin|jonack|rang|ramdhenu|dd arunprabha|dd north east|hornbill|assam talks|nk tv|news live)\b/i.test(tl) ||
    gl === 'assamese'
  ) {
    return 'Assamese';
  }
  if (/\b(urdu|kashmir|gulistan|jklh|dd kashir|eemaan|tehzeeb|munsif)\b/i.test(tl) || gl === 'urdu') return 'Urdu';
  if (gl === 'nepali' || /\bnepali|nepal\b/i.test(tl)) return 'Nepali';
  if (gl === 'french' || /\btv5 monde\b/i.test(tl)) return 'French';
  if (
    /\b(nhk world|rt india|tsn \d|loveworld|lancs tv|russia today|cgtn|trt world|france 24|arirang|kbs world|spanish|portuguese|french|german|turkish|albanian|italian|polish|polska|lebanon|romanian|russian|greek|arabic|persian|afghan|somalia|nigeria|caribbean|tagalog|sinhala|mandarin|fox news|fox business|fox sports|c span|cp24|ctv news|bnn bloomberg|cbs news|abc news|abc -|cw -|cheddar news|sky news -|sky sports news|espn|nhl|nfl|nba|mlb|ncaa|wnba|dazn|bein|fubo|peacock|bally|triller|benfica|rtp |sic |utsav plus|utsav gold|utsav bharat|sony kal|cartoonito|semillitas|plim plim|game toon|ultra kids|fastway|desi junction)\b/i.test(tl) ||
    /\|\s*(?:uk|usa|us|ca|au|nz|de|fr|es|it|pt|br|tr|al|pl|ro|ru|gr|nl|ar|af|ir|pk|bd|np|bk)\b/i.test(tl) ||
    /\b(?:hd usa|hd uk|usa hd|uk hd|canada)\b/i.test(tl) ||
    /\b(?:uk|usa)\s*$/i.test(tl)
  ) {
    return 'Foreign';
  }

  // 3. Explicit Hindi keyword in title
  if (/\bhindi\b/i.test(tl)) return 'Hindi';

  // 4. Explicit English keyword or known Indian/National English channels
  if (
    /\b(english|bbc world|bbc news|cnn|cnbc tv18|et now|times now|mirror now|india today|wion|al jazeera|news x|newsx|dw\b|euro news|channel news asia|bloomberg|yahoo finance|firstpost|toi global|republic tv|movies now|mn\+|mnx|romedy|hbo|star movies|sony pix|colors infinity|lionsgate|travelxp|luxe tv|stingray|qello|docubay|inwild|intravel|journy|red bull|brave tv|eurosport|pickleball|pentathlon|animax|disney international|good times|pocket films|nat geo|nick junior|nick jr|nick hd\+|investigation discovery english|ftv hd|wild earth|doraemon|shin-chan|mr bean|sky sports cricket|willow)\b/i.test(tl)
  ) {
    return 'English';
  }

  // 4b. For flattened Stalker portal dumps (like snv-tv where group-title was stripped to News/Entertainment/Movies/Kids/Music/Sports),
  // require a positive Indian/Hindi channel match rather than defaulting 9,000+ foreign channels to Hindi!
  const isFlattenedStalker = !gl.includes('|') && urlLower.includes('streamunlimitedportal');
  if (isFlattenedStalker) {
    if (
      /\b(star plus|star bharat|star gold|star utsav|star sports|colors|set\b|sony|sab tv|zee|aaj tak|abp|ndtv|republic|india tv|india news|news\s*18|news nation|news 24|dd |doordarshan|sansad|dangal|anmol|b4u|goldmines|shemaroo|big magic|epic\b|nazara|pogo|cartoon network|hungama|nick|disney|discovery|animal planet|history tv|nat geo|travelxp|mtv|9xm|9x |zing|zoom|mastiii|e\s*24|music india|showbox|aastha|sanskar|satsang|sadhna|bhakti|shri |ishwar|jinvani|divya|vedic|hare krsna|sanatan|sai |amrit|peace of mind|maha movie|manoranjan|filmy|bollywood|bolly|hindi|india|bharat|desh|hindustan|samachar|khabar|cnbc awaaz|cnbc tv18|et now|times now|mirror now|wion|bigg boss|kapil|taarak|cid|crime patrol)\b/i.test(tl)
    ) {
      if (/\b(cnbc tv18|et now|times now|mirror now|india today|wion|ndtv 24|cnn|bbc|discovery|animal planet|history|nat geo|movies now|mn\+|mnx|romedy|sony pix|star movies|hbo|star sports 1 english|star sports 2|star sports select|eurosport|sky sports cricket|willow|disney international|nick jr)\b/i.test(tl) && !/\bhindi\b/i.test(tl)) {
        return 'English';
      }
      return 'Hindi';
    }
    return 'Foreign';
  }

  // 5. Known Hindi-language groups
  if (['entertainment', 'movies', 'kids', 'devotional', 'religious', 'news', 'music', 'infotainment', 'documentary', 'business', 'business news', 'general', 'comedy', 'family', 'classic', 'culture', 'education', 'educational', 'legislative'].includes(gl)) {
    if (gl.includes('business') && /cnbc tv18|et now|ndtv profit|bloomberg/i.test(tl)) return 'English';
    if (gl === 'sports') {
      if (/hindi/i.test(tl)) return 'Hindi';
      if (/dd sports/i.test(tl)) return 'Hindi';
      return 'English';
    }
    return 'Hindi';
  }

  if (gl === 'english') {
    if (/pm e vidya|swayam prabha/i.test(tl)) return 'Hindi';
    if (/bhakti|adhya/i.test(tl)) return 'Hindi';
    return 'English';
  }

  // 6. Unknown / General group heuristic -> Hindi vs English
  if (
    /\b(cnbc awaaz|news18 india|news18 mp|news18 up|news18 bihar|news18 rajasthan|shemaroo|bolly|bollywood|shark tank|amar ujala|hind24|national today|mp today|rashtriya|kadak|nazara|swastik|sanatan|manas bhakti|shri shyam|aagaaz|awaaz india|zb |epic tv|superfine films|brio tv|godlywood|aaryaa|aaj tak|aaj ki khabar|dd national|dd news|colors|star plus|star bharat|zee tv|sony sab|sony max|dangal|anmol)\b/i.test(tl)
  ) {
    return 'Hindi';
  }

  if (/\b(news|tv|india|bharat|times|nation|khabar)\b/i.test(tl)) return 'Hindi';

  return 'English';
}

function detectGenre(id, title, cleanGroup) {
  const tl = title.toLowerCase();
  const gl = cleanGroup.toLowerCase();
  // Support both "Movies;Music" and Stalker "HINDI | 24X7 MOVIES"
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
    /\b(aastha|sanskar|bhakti|bhakthi|satsang|sadhna\b|prarthana|jinvani|ishwar|paras tv|dharma|dharm|darshan|divya|vedic|hare krsna|sanatan|sai leela|santvani|iskcon|amritwani|peace of mind|atmadarshan|sharnam|soham|nimbark|manav dharam|amarnathji|kripa tv|adhyatma|salangpur|shri shyam|godlywood|gospel|loveworld|angel tv|swastik tv|aadinath|aaseervatham|jay jagannath|bhajan)\b/i.test(tl)
  ) {
    return 'Devotional';
  }

  // 3. Sports
  if (
    hasGroup('sports', 'cricket', 'cricket replay') ||
    /\b(star sports|jio sports|dd sports|eurosport|sports|jiogames|mi tv|brave tv|red bull|lancs tv|pickleball|pentathlon|ten sports|sony ten|sony six|sky sports cricket|fox sports|willow|cric \d)\b/i.test(tl)
  ) {
    return 'Sports';
  }

  // 4. Educational
  if (
    hasGroup('educational', 'education') ||
    /\b(pm e vidya|swayam prabha|gyandarshan|t sat nipuna|t sat vidya|vande gujarat|kalvi|kite victers)\b/i.test(tl)
  ) {
    return 'Educational';
  }

  // 5. Infotainment / Documentary
  if (
    hasGroup('infotainment', 'documentary', '24x7 documentary', 'science') ||
    /\b(discovery(?! kids)|animal planet|history|nat geo|national geographic|investigation discovery|docubay|inwild|intravel|travelxp|epic tv|epic bhojpuri|tlc|science|turbo)\b/i.test(tl)
  ) {
    return 'Infotainment';
  }

  // 6. Lifestyle
  if (
    hasGroup('lifestyle', 'cooking', 'travel') ||
    /\b(luxe tv|good times|journy|zenlife|naturescape|holidaycapes|cozy cafe|the spa|fashion|food food|living foodz|zee zest|ftv hd)\b/i.test(tl)
  ) {
    return 'Lifestyle';
  }

  // 7. Business News
  if (
    hasGroup('business', 'business news') ||
    /\b(cnbc|et now|ndtv profit|bloomberg|yahoo finance|zee business)\b/i.test(tl)
  ) {
    return 'Business';
  }

  // 8. News
  if (
    hasGroup('news') ||
    /\b(news\d*|aaj tak|abp |india tv|india today|ndtv|republic|times now|mirror now|wion|al jazeera|cnn|bbc|dw\b|firstpost|sansad|samachar|khabar|prathamkhabar|otv|odisha tv|kanak|prameya|kalinga tv|zee kalinga|nandighosha|argus|badakhabar|naxatra|smbc insight|mbc\b|headlines|barta|amar ujala|hind24|mp today|rashtriya|nation update|rajya 24|kbc news|taaza|sudarshan|ibc24|good news today|india ahead|toi global|raatdin|ashwaveega|janataa tv|pradesh24|newz room|ne bharat|aagaaz times|mirror media|awaaz india|guarantee|4tv|6 tv|10 tv|99tv)\b/i.test(tl)
  ) {
    return 'News';
  }

  // 9. Music
  if (
    hasGroup('music', '24x7 music') ||
    /\b(music|mtv|9xm|9x jalwa|9x tashan|9x jhakaas|zing|zoom|e 24|e24|tarang music|filmy gaane|filmi gaane|bollyraga|stingray|qello|djazz|beats|songdew|insync|yrf music|sangeet|mastiii|showbox|zb music|dayro|hindi hits)\b/i.test(tl)
  ) {
    return 'Music';
  }

  // 10. Movies
  if (
    (hasGroup('movies', 'classic', 'cinema', '24x7 movies', 'movie channels') && !/\bentertainment\b/i.test(tl)) ||
    id === '686' ||
    id === '1957' ||
    /\b(movies|movie|cinema|cineplex|star gold|and pictures|&pictures|and xplor|&xplor|zee talkies|zee action|zee classic|zee bollywood|b4u kadak|kadak|alankar|roja movies|mn\+|mnx|romedy|sony pix|star movies|hbo|lionsgate|bollyflix|bollygold|superfine films|pocket films|shemaroo bollywood|zb cinema|cine jomjomat|hiff movies|biskope|filamchi|udaya movies|gemini movies|k tv|surya movies|jalsha movies|zee bangla cinema|colors cineplex|goldmines|sony max|sony wah|anmol cinema|star utsav movies|maha movie|manoranjan|shubh cinema)\b/i.test(tl)
  ) {
    return 'Movies';
  }

  // 11. Entertainment (default for GECs, General, Comedy, Family, 24x7 Series/Actors)
  return 'Entertainment';
}

function extractTokenExpiry(cookieStr) {
  if (!cookieStr) return null;
  const m = cookieStr.match(/exp=(\d+)/);
  if (!m) return null;
  return Number(m[1]) * 1000;
}

function unwrapProxyUrl(rawUrl) {
  let current = rawUrl;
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
    } catch {
      // ignore
    }
    break;
  }

  let targetHost = '';
  try {
    targetHost = new URL(current).hostname;
  } catch {
    targetHost = '';
  }

  return {
    streamUrl: rawUrl,
    innerUrl: current,
    proxyBase,
    isProxied,
    targetHost,
  };
}

function normalizeHex32(val) {
  const cleaned = String(val || '').trim().replace(/-/g, '');
  return /^[0-9a-f]{32}$/i.test(cleaned) ? cleaned.toLowerCase() : String(val || '').trim();
}

function parseClearKeys(licenseType, licenseKeyRaw) {
  if (!licenseKeyRaw) return null;
  const lt = String(licenseType || '').trim().toLowerCase();
  const raw = licenseKeyRaw.trim();
  const clearKeys = {};

  const hasExplicitClearKey = lt === 'clearkey';
  const hasHexPair = /[0-9a-f-]{32,36}\s*:\s*[0-9a-f-]{32,36}/i.test(raw);
  if (!hasExplicitClearKey && !((!lt || lt === 'none') && hasHexPair)) {
    return null;
  }

  // Handle single or comma-separated KID:KEY pairs
  if (raw.includes(':')) {
    for (const pair of raw.split(',')) {
      const parts = pair.split(':').map((s) => s.trim());
      if (parts.length === 2 && parts[0] && parts[1]) {
        clearKeys[normalizeHex32(parts[0])] = normalizeHex32(parts[1]);
      }
    }
  } else if (raw.startsWith('{')) {
    // Handle JWK JSON ClearKey format if provided
    try {
      const obj = JSON.parse(raw);
      if (Array.isArray(obj.keys)) {
        for (const k of obj.keys) {
          if (k?.kid && k?.k) {
            clearKeys[k.kid] = k.k;
          }
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }

  return Object.keys(clearKeys).length > 0 ? clearKeys : null;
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

/**
 * Parse a single raw M3U text into normalized Channel items + tokenExpiry.
 * Filters to clean Indian Hindi, Odia, and National English channels by default.
 */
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
      const uaAttrMatch = line.match(/http-user-agent="([^"]*)"/);
      const refAttrMatch = line.match(/http-referr?er="([^"]*)"/);
      const commaIdx = line.lastIndexOf(',');
      const rawTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : (nameMatch?.[1] || 'Unknown Channel');

      cur = {
        id: idMatch?.[1] || String(channels.length + 1),
        rawName: rawTitle,
        tvgName: nameMatch?.[1] || rawTitle,
        logo: logoMatch?.[1] || '',
        rawGroup: grpMatch?.[1] || '',
        kodiprop: {},
        userAgent: uaAttrMatch?.[1] || '',
        referrer: refAttrMatch?.[1] || '',
        cookie: '',
      };
    } else if (cur && line.startsWith('#KODIPROP:')) {
      const kv = line.slice('#KODIPROP:'.length);
      const eq = kv.indexOf('=');
      if (eq > 0) {
        cur.kodiprop[kv.slice(0, eq).trim()] = kv.slice(eq + 1).trim();
      }
    } else if (cur && line.startsWith('#EXTVLCOPT:')) {
      const kv = line.slice('#EXTVLCOPT:'.length);
      if (kv.startsWith('http-user-agent=')) {
        cur.userAgent = kv.slice('http-user-agent='.length).trim();
      } else if (kv.startsWith('http-referrer=')) {
        cur.referrer = kv.slice('http-referrer='.length).trim();
      } else if (kv.startsWith('http-referer=')) {
        cur.referrer = kv.slice('http-referer='.length).trim();
      }
    } else if (cur && line.startsWith('#EXTHTTP:')) {
      try {
        const obj = JSON.parse(line.slice('#EXTHTTP:'.length));
        if (obj.cookie) cur.cookie = obj.cookie;
      } catch {
        // ignore malformed EXTHTTP
      }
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
      // Skip raw Tvheadend /stream/channelid/ MPEG-TS URLs that browsers/Shaka cannot decode
      const isRawTsStream = /\/stream\/channelid\//i.test(urlInfo.innerUrl);

      const language = detectLanguage(cur.id, cur.rawName, cleanGroup, urlInfo.innerUrl);
      const languageAllowed = includeAllLanguages || ALLOWED_LANGUAGES.has(language);
      const genre = detectGenre(cur.id, cur.rawName, cleanGroup);
      const isHD = /\b(HD\+?|FHD|4K|UHD|1080p|720p)\b/i.test(cur.rawName);

      // Parse ClearKey KID:KEY (single or comma-separated multi-key)
      const rawLicenseType = cur.kodiprop['inputstream.adaptive.license_type'] || 'none';
      const licenseKeyRaw = cur.kodiprop['inputstream.adaptive.license_key'] || '';
      const clearKeys = parseClearKeys(rawLicenseType, licenseKeyRaw);
      const drm = buildDrmConfig(clearKeys);
      const licenseType = drm ? 'clearkey' : rawLicenseType;

      // Only treat as MPD if explicitly specified by KODIPROP or .mpd URL; default IPTV/redirect URLs to HLS
      const kodiManifest = (cur.kodiprop['inputstream.adaptive.manifest_type'] || '').toLowerCase();
      const manifestType = kodiManifest
        ? kodiManifest
        : /\.mpd(\?|#|$)/i.test(urlInfo.innerUrl)
          ? 'mpd'
          : 'hls';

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
        channels.push({
          id: cur.id,
          channelNo: Number(cur.id) || channels.length + 1,
          name,
          logo: cur.logo,
          language,
          genre,
          rawGroup: cleanGroup,
          isHD,
          priority: basePriority,
          manifestType,
          licenseType,
          clearKeys,
          ...(drm ? { drm } : {}),
          cookie: cur.cookie,
          userAgent: cur.userAgent,
          referrer: cur.referrer,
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

/**
 * Merge channels from one or multiple parsed playlists, deduplicating exact stream URLs,
 * guaranteeing unique channel IDs/keys, merging categories, and sorting cleanly.
 */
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

      // Preserve original tvg-id whenever unique (keeps XMLTV/JioTV EPG matches intact);
      // disambiguate any collision across or within playlists so React keys & lookups never clash.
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

  // Sort channels by priority descending, then HD, then alphabetical
  merged.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.isHD !== b.isHD) return a.isHD ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  // Compute merged summary stats across all combined playlists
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

/**
 * Parse a single M3U playlist (kept 100% backwards compatible).
 */
export function parseM3U(rawText) {
  return mergeParsedPlaylists([parseM3URaw(rawText)]);
}
