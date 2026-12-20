// English counterparts of the safety and data wording that is Thai-only elsewhere:
//   - the same exports as src/ui/strings-th.js (selected through strings.js by the language switch),
//   - twins of the tables in src/ui/area-text.js (SEA_REASON, SEA_LEVEL, NO_SPOTS_*, CONFIDENCE) and of the two labels in
//     src/config.js (LEGAL_INCOMPLETE_LABEL, DEMO_FALLBACK_LABEL).
// The Thai text stays the source of truth. These lines say the same thing and keep the same warnings: red means do not
// go, the points are not advice, the data is a trial, the legal data is incomplete. No accuracy figure is claimed.
// tests/frontend/check-en-safety.mjs fails when a Thai key has no English twin.
// Status: WRITTEN BY AN AI, NOT YET READ BY A NATIVE ENGLISH SPEAKER OR A FISHERIES EXPERT (the species names below
// especially: where an English market name is not certain, the Thai name is romanised instead of guessed).

export const NO_PLACE_NAME = 'This point is a grid cell about 5 km wide. It has no place name and no distance-to-port data yet.';

export const SEA_BANNER = {
  red: ['The sea is at a dangerous level. Do not go out in a boat.', 'The points below are only a ranking of sea conditions. They are not advice to go out in a boat.'],
  yellow: ['The sea is at caution level', 'Always check the waves, wind and official warnings before deciding. The points below are not advice to go out in a boat.'],
  green: ['The sea is below the caution level for small boats', 'You still must check official warnings before going out. The points below are not advice to go out in a boat.'],
};

export const LEGAL_BANNER_DETAIL = 'The system has not checked no-catch zones, closed seasons or protected areas. These points are not a signal to go out in a boat.';

export const DATA_ATTRIBUTION = 'Marine boundaries: Flanders Marine Institute (VLIZ), Maritime Boundaries Geodatabase (Marine Regions), CC BY 4.0. Coastline: Natural Earth. Not a legal boundary.';

export const HOW_TO_READ = {
  title: 'How to read these values',
  items: [
    'FSI is a ranking score of the sea conditions at each point, from 0 to 100. It is not the amount of fish you will catch, and it does not guarantee any fish.',
    'Confidence says how complete and fresh the data behind the score is. It has not been checked against real catches.',
    'Data age is the number of days since the satellite measured that value. The older it is, the less the score can be trusted.',
    'Before going out, always check the official warnings and the real sea conditions.',
  ],
};

export const CONFIDENCE_REASON = {
  sst_missing: 'No sea-surface temperature data',
  sst_stale: 'Sea-surface temperature data is too old',
  sst_invalid: 'Sea-surface temperature data failed validation',
  front_missing: 'No temperature front data',
  front_invalid: 'Temperature front data failed validation',
  chl_missing: 'No chlorophyll data',
  chl_stale: 'Chlorophyll data is too old',
  chl_invalid: 'Chlorophyll data failed validation',
  depth_missing: 'No depth data',
  depth_invalid: 'Depth data failed validation',
  no_verified_catch_logs: 'No verified catch logs yet, so confidence is limited',
};

export function whySentence({ sst, depth, moonIllumination, sstAge, chlAge, chlMissing = false, confidenceReasons = [] }) {
  const used = [`sea-surface temperature ${sst.toFixed(1)} °C`];
  if (depth != null) used.push(`depth ${Math.round(depth)} m`);
  used.push(`moon ${Math.round(moonIllumination * 100)}% lit`);
  const age = d => (Number.isInteger(d) ? `${d} ${d === 1 ? 'day' : 'days'}` : 'unknown age');
  const ages = chlMissing
    ? `temperature data ${age(sstAge)} old · no chlorophyll data yet`
    : `temperature data ${age(sstAge)} old, chlorophyll data ${age(chlAge)} old`;
  const reasons = Array.isArray(confidenceReasons)
    ? [...new Set(confidenceReasons.filter(code => Object.hasOwn(CONFIDENCE_REASON, code) && !(chlMissing && code === 'chl_missing')))].map(code => CONFIDENCE_REASON[code])
    : [];
  return `Reason: the score uses ${used.join(' · ')} · ${ages}`
    + (reasons.length ? ` · confidence limits: ${reasons.join(' · ')}` : '');
}

export const WAKING_TEXT = 'Waking up the data system. The first time can take up to 1 minute. Please wait.';
export const frozenTitle = dateText => `Data from ${dateText}, not from today`;
export const FROZEN_DETAIL = 'This is a calculation frozen for the demo. It is not today\'s forecast.';
export const FROZEN_SPOTS_LABEL = 'Points from the frozen data date';
export const FROZEN_CHIP_NOTE = 'Past data';
export const AREA_SCOPE = 'This screen is about: Sattahip, Chonburi';
export const NOT_FOR_SELECTED = place => `This answer is not for ${place}, the place you selected`;
export const SEA_UNKNOWN_AT = place => `The sea state of ${place} is unknown. Do not use this to decide to go out in a boat.`;
export const FROZEN_LAYER = 'Score from past data';
export const FROZEN_SIDE_NOTE = 'Point scores come from past data of the frozen date. The chlorophyll colour on the map is from NASA MODIS Aqua. This is not a fishing permit.';

export const LANDING_TEXT = {
  open: 'AI: fish landings',
  openShort: 'AI: fish',
  title: 'Ask AI: seafood landed at port',
  scope: 'Answers only about the amount of seafood that commercial fishing boats land at port, by province and month.',
  province: 'Province',
  provinceHint: 'e.g. Chonburi',
  month: 'Month (1–12)',
  ask: 'Ask the model',
  close: 'Close',
  loading: 'Asking the model...',
  invalidTitle: 'Invalid input',
  invalid: {
    province: 'This province is not in the data. Pick or type a coastal province name from the list.',
    month: 'The month must be a number from 1 to 12.',
    other: 'This question is not in a form the model can answer.',
  },
  empty: 'There is not enough data for this province to make an estimate.',
  unavailable: 'The model cannot be used now: the server cannot be reached, or it has no model.',
  busy: 'Too many questions. Please wait a moment and try again.',
  error: 'The answer from the server was malformed, so it is not shown.',
  qLabel: 'Type a question',
  qAsk: 'Ask',
  examplesLabel: 'Example questions (tap to ask)',
  examples: ['What lands most in Chonburi in December?', 'Which province lands the most squid in December?', 'What is the price of anchovy in Rayong?'],
  understood: 'Understood as',
  fields: { province: 'Province', month: 'Month', species: 'Species' },
  needMore: list => `Still needed: ${list}. Add it to the question, or fill the fields below.`,
  notUnderstood: 'This question could not be read. Tap an example above.',
  outOfScope: 'This model only knows seafood landed at port. It cannot answer other things.',
  toGo: 'Open the “Leave shore today?” screen',
  askInvalid: 'Type a question of 1 to 200 characters.',
  placesTitle: species => `Where the most ${species} is landed`,
  pricesTitle: species => `Price of ${species}`,
  tonnes: n => `About ${n} tonnes`,
  noData: 'There is no data for this question.',
  noneThere: (species, province) => `${species} is not among the landings for ${province}.`,
  noPrice: species => `There is no price data for ${species}.`,
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  heading: (province, month) => `${province} province · ${month}`,
  basis: years => `Typical-month estimate from the data of ${years}. Not a forecast for this year.`,
  amount: (estimate, low, high) => `About ${estimate} tonnes (seen ${low}–${high} tonnes)`,
  price: (baht, year) => `Price about ${baht} baht/kg (data of ${year})`,
  measured: (year, model, baseline, top5) => `Tested on ${year}: average error ${model} tonnes per species per month (simple method ${baseline} tonnes) · top-5 species matched ${top5}%`,
  baseline: 'Uses a simple reference value because the model did not win in testing.',
  limits: 'Limits: commercial fishing only · the province where it is landed, not where the fish were caught · not a promise of any catch.',
};

// ---- twins of src/ui/area-text.js ----
export const SEA_REASON = {
  calm: 'Waves and wind are below the caution level for small boats',
  wave_caution: 'Waves are at the caution level for small boats',
  wind_caution: 'Wind is at the caution level for small boats',
  wave_wind_caution: 'Waves and wind are at the caution level for small boats',
  wave_danger: 'Waves are at a dangerous level for small boats',
  wind_danger: 'Wind is at a dangerous level for small boats',
  wave_wind_danger: 'Waves and wind are at a dangerous level for small boats',
  forecast_missing: 'The wave and wind forecast is missing for part of the area',
  forecast_stale: 'The wave and wind forecast for part of the area is too old',
};
export const SEA_REASON_DEFAULT = 'See the forecast for details';
export const SEA_LEVEL = { green: 'Normal', yellow: 'Caution', red: 'Dangerous' };
export const SEA_STATE_LINE = (level, reason) => `Sea state of the area (small boat): ${level} · ${reason}`;
export const CONFIDENCE = { high: 'high', medium: 'medium', low: 'low' };
export const NO_SPOTS_TEXT = {
  no_run: 'There is no result for today yet, so the system does not suggest points',
  no_data: 'There is no sea-surface temperature data, so no points are suggested',
  no_eligible_cells: 'No point passes the safety conditions with complete data, so the system does not suggest points',
  withheld_sea_red: 'The sea is at a dangerous level for small boats, so the system does not suggest points',
  withheld_legal_incomplete: 'The legal data of the area is incomplete, so the system does not show suggested points',
};
export const NO_SPOTS_DEFAULT = 'The system has no suggested points for this area';
export const NO_SPOTS_TITLES = { loading: 'Loading', empty: 'No suggested points', error: 'Cannot read the data' };
export const NO_SPOTS_LOADING = 'Reading the suggestion from the system';
export const NO_SPOTS_ERROR = reason => `The suggestion could not be read from the system, so no points are shown (code ${reason})`;

// ---- twins of the labels in src/config.js ----
export const LEGAL_INCOMPLETE_LABEL = 'Trial: legal data is incomplete. Not for real use.';
export const DEMO_FALLBACK_LABEL = 'Sample, unfiltered, not advice';

// Coastal provinces of the landing data and of the Thai catalog: Thai name -> English name (the landing API itself only
// accepts the Thai name, so the AI panel sends the Thai name for the English one picked).
export const PROVINCE_EN = {
  'กระบี่': 'Krabi', 'จันทบุรี': 'Chanthaburi', 'ชลบุรี': 'Chonburi', 'ชุมพร': 'Chumphon', 'ตรัง': 'Trang', 'ตราด': 'Trat',
  'นครศรีธรรมราช': 'Nakhon Si Thammarat', 'นราธิวาส': 'Narathiwat', 'ประจวบคีรีขันธ์': 'Prachuap Khiri Khan', 'ปัตตานี': 'Pattani',
  'พังงา': 'Phang Nga', 'ภูเก็ต': 'Phuket', 'ระนอง': 'Ranong', 'ระยอง': 'Rayong', 'สงขลา': 'Songkhla', 'สตูล': 'Satun',
  'สมุทรปราการ': 'Samut Prakan', 'สมุทรสงคราม': 'Samut Songkhram', 'สมุทรสาคร': 'Samut Sakhon', 'สุราษฎร์ธานี': 'Surat Thani', 'เพชรบุรี': 'Phetchaburi',
};

// Species names the landing model returns in Thai (the 67 names of the landing data). Where the English market name is not
// certain, the Thai name is romanised and marked "(fish)" or the like, never guessed.
export const SPECIES_EN = {
  'ปลาเป็ด': 'Trash fish (mixed low-value catch)', 'ปลากะตัก': 'Anchovy', 'ปลาหลังเขียว': 'Sardine', 'ปลาเลยหน้าดิน': 'Pla loei na din (mixed bottom fish)',
  'หมึกกล้วย': 'Squid', 'ปลาทูแขก': 'Round scad', 'ปลาสีกุน': 'Trevally', 'ปลาลัง': 'Pla lang (fish)', 'ปลาทรายแดง': 'Threadfin bream',
  'ปลาเลย': 'Pla loei (mixed fish)', 'ปลาโอดำ': 'Little tuna', 'ปลาทู': 'Short mackerel', 'ปลาปากคม': 'Pla pak khom (fish)',
  'ปลาสีกุนตาโต': 'Bigeye trevally', 'ปลาโอลาย': 'Striped bonito', 'ปลาเลยผิวน้ำ': 'Pla loei phiu nam (mixed surface fish)', 'ปลาแข้งไก่': 'Pla khaeng kai (fish)',
  'ปลาน้ำดอกไม้': 'Pla nam dok mai (fish)', 'ปลาตาโต': 'Bigeye', 'หมึกกระดอง': 'Cuttlefish', 'ปลากะพงแดง': 'Red snapper', 'ปลาทรายขาว': 'Pla sai khao (fish)',
  'กุ้งอื่นๆ': 'Other shrimp', 'หอยแครง': 'Blood cockle', 'ปูม้า': 'Blue swimming crab', 'ปลาอินทรี': 'Spanish mackerel', 'หอยลาย': 'Short-necked clam',
  'ปลาโอหลอด': 'Bullet tuna', 'กุ้งโอคัก': 'Kung o-khak (small shrimp)', 'หมึกสาย': 'Octopus', 'ปลาจวด': 'Croaker', 'เคย': 'Paste shrimp (khoei)',
  'ปลาดาบเงิน': 'Cutlassfish', 'ปลาทูน่าท้องแถบ': 'Skipjack tuna', 'ปลาจะละเม็ดดำ': 'Black pomfret', 'ปูอื่นๆ': 'Other crab', 'ปลาดาบลาว': 'Cutlassfish (Lao type)',
  'หมึกหอม': 'Muek hom (squid)', 'ปลาเก๋า': 'Grouper', 'หอยเชลล์': 'Scallop', 'ปลาลิ้นหมา': 'Tongue sole', 'ปลาโอแกลบ': 'Frigate tuna',
  'ปลายอดจาก': 'Pla yot chak (fish)', 'กุ้งแชบ๊วย': 'Banana prawn', 'หอยอื่นๆ': 'Other shellfish', 'กั้งไข่': 'Mantis shrimp (roe-bearing)', 'ปลากระเบน': 'Ray',
  'ปูจักจั่น': 'Pu chakkachan (crab)', 'ปลาดุกทะเล': 'Eel catfish', 'ปลากดทะเล': 'Sea catfish', 'กุ้งกุลาลาย': 'Green tiger prawn', 'กั้งกระดาน': 'Mantis shrimp',
  'ปลาเห็ดโคน': 'Pla het khon (fish)', 'ปลาฉลาม': 'Shark', 'ปลากระบอก': 'Mullet', 'ปลาสำลี': 'Fusilier', 'ปลากระโทงแทง': 'Billfish', 'ปลาจักรผาน': 'Pla chakkraphan (fish)',
  'ปลากุเรา': 'Threadfin', 'ปลาจะละเม็ดขาว': 'Silver pomfret', 'สัตว์น้ำอื่นๆ': 'Other aquatic animals', 'ปลากระโทงแทงร่ม': 'Sailfish', 'กุ้งเหลือง': 'Kung lueang (shrimp)',
  'กุ้งกุลาดำ': 'Black tiger prawn', 'ปูทะเล': 'Mud crab', 'ปลาทูน่า': 'Tuna', 'ปลากะพงขาว': 'Barramundi',
};
export const SPECIES_UNKNOWN = 'Species (no English name yet)';
