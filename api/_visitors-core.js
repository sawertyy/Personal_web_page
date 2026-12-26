import { createHash } from 'node:crypto';

export const STATE_BLOB_PATH = 'visitors/state.json';
export const DEDUP_WINDOW_MS = 15 * 60 * 1000;
export const MAX_RECENT = 20;
export const MAX_CONFLICT_RETRIES = 3;

const DEFAULT_HASH_SALT = 'personal-web-page-visitors-v1';

const ALLOWED_EXACT_ORIGINS = new Set([
  'https://sawertyy.github.io',
  'https://personal-web-page-visitors.vercel.app',
]);

const LOCALHOST_ORIGIN_RE = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/;

const regionNamesEn = new Intl.DisplayNames(['en'], { type: 'region' });
const regionNamesZh = new Intl.DisplayNames(['zh-Hans'], { type: 'region' });

const COUNTRY_OVERRIDES = {
  HK: { en: 'Hong Kong', zh: '中国香港' },
  MO: { en: 'Macao', zh: '中国澳门' },
};

const CITY_ZH_MAP = {
  // China (Mainland)
  wuhan: '武汉',
  beijing: '北京',
  shanghai: '上海',
  shenzhen: '深圳',
  guangzhou: '广州',
  hangzhou: '杭州',
  chengdu: '成都',
  nanjing: '南京',
  xian: '西安',
  chongqing: '重庆',
  suzhou: '苏州',
  tianjin: '天津',
  changsha: '长沙',
  zhengzhou: '郑州',
  hefei: '合肥',
  qingdao: '青岛',
  dalian: '大连',
  xiamen: '厦门',
  fuzhou: '福州',
  kunming: '昆明',
  harbin: '哈尔滨',
  shenyang: '沈阳',
  jinan: '济南',
  ningbo: '宁波',
  wuxi: '无锡',
  dongguan: '东莞',
  foshan: '佛山',
  zhuhai: '珠海',
  nanning: '南宁',
  guiyang: '贵阳',
  nanchang: '南昌',
  taiyuan: '太原',
  shijiazhuang: '石家庄',
  changchun: '长春',
  lanzhou: '兰州',
  urumqi: '乌鲁木齐',
  haikou: '海口',
  sanya: '三亚',
  wenzhou: '温州',
  changzhou: '常州',
  nantong: '南通',
  xuzhou: '徐州',
  yangzhou: '扬州',
  shaoxing: '绍兴',
  jiaxing: '嘉兴',
  yantai: '烟台',
  weifang: '潍坊',
  quanzhou: '泉州',
  zhongshan: '中山',
  huizhou: '惠州',
  guilin: '桂林',
  luoyang: '洛阳',
  yichang: '宜昌',
  xiangyang: '襄阳',
  // Hong Kong, Macao, Taiwan
  'hong kong': '香港',
  macau: '澳门',
  macao: '澳门',
  taipei: '台北',
  'new taipei': '新北',
  taichung: '台中',
  kaohsiung: '高雄',
  tainan: '台南',
  hsinchu: '新竹',
  // Asia-Pacific
  singapore: '新加坡',
  tokyo: '东京',
  osaka: '大阪',
  kyoto: '京都',
  yokohama: '横滨',
  nagoya: '名古屋',
  fukuoka: '福冈',
  sapporo: '札幌',
  kobe: '神户',
  seoul: '首尔',
  busan: '釜山',
  incheon: '仁川',
  bangkok: '曼谷',
  'kuala lumpur': '吉隆坡',
  jakarta: '雅加达',
  manila: '马尼拉',
  'ho chi minh city': '胡志明市',
  hanoi: '河内',
  mumbai: '孟买',
  delhi: '德里',
  'new delhi': '新德里',
  bengaluru: '班加罗尔',
  bangalore: '班加罗尔',
  dubai: '迪拜',
  'abu dhabi': '阿布扎比',
  sydney: '悉尼',
  melbourne: '墨尔本',
  brisbane: '布里斯班',
  perth: '珀斯',
  adelaide: '阿德莱德',
  canberra: '堪培拉',
  auckland: '奥克兰',
  wellington: '惠灵顿',
  // Europe
  london: '伦敦',
  manchester: '曼彻斯特',
  edinburgh: '爱丁堡',
  birmingham: '伯明翰',
  cambridge: '剑桥',
  oxford: '牛津',
  bristol: '布里斯托',
  glasgow: '格拉斯哥',
  paris: '巴黎',
  lyon: '里昂',
  marseille: '马赛',
  berlin: '柏林',
  munich: '慕尼黑',
  frankfurt: '法兰克福',
  hamburg: '汉堡',
  cologne: '科隆',
  stuttgart: '斯图加特',
  amsterdam: '阿姆斯特丹',
  rotterdam: '鹿特丹',
  brussels: '布鲁塞尔',
  zurich: '苏黎世',
  geneva: '日内瓦',
  basel: '巴塞尔',
  milan: '米兰',
  rome: '罗马',
  florence: '佛罗伦萨',
  madrid: '马德里',
  barcelona: '巴塞罗那',
  lisbon: '里斯本',
  dublin: '都柏林',
  vienna: '维也纳',
  prague: '布拉格',
  warsaw: '华沙',
  stockholm: '斯德哥尔摩',
  copenhagen: '哥本哈根',
  oslo: '奥斯陆',
  helsinki: '赫尔辛基',
  athens: '雅典',
  istanbul: '伊斯坦布尔',
  moscow: '莫斯科',
  // Americas
  'new york': '纽约',
  'new york city': '纽约',
  'san francisco': '旧金山',
  'los angeles': '洛杉矶',
  seattle: '西雅图',
  boston: '波士顿',
  chicago: '芝加哥',
  washington: '华盛顿',
  'san jose': '圣何塞',
  'mountain view': '山景城',
  'palo alto': '帕洛阿尔托',
  sunnyvale: '桑尼维尔',
  austin: '奥斯汀',
  dallas: '达拉斯',
  houston: '休斯顿',
  atlanta: '亚特兰大',
  miami: '迈阿密',
  philadelphia: '费城',
  'san diego': '圣地亚哥',
  denver: '丹佛',
  portland: '波特兰',
  phoenix: '菲尼克斯',
  minneapolis: '明尼阿波利斯',
  detroit: '底特律',
  pittsburgh: '匹兹堡',
  'ann arbor': '安娜堡',
  toronto: '多伦多',
  vancouver: '温哥华',
  montreal: '蒙特利尔',
  ottawa: '渥太华',
  calgary: '卡尔加里',
  waterloo: '滑铁卢',
  'mexico city': '墨西哥城',
  'sao paulo': '圣保罗',
  'rio de janeiro': '里约热内卢',
  'buenos aires': '布宜诺斯艾利斯',
};

const shanghaiDayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getShanghaiDay(date = new Date()) {
  const parts = shanghaiDayFormatter.formatToParts(date);
  let year = '';
  let month = '';
  let day = '';
  for (const p of parts) {
    if (p.type === 'year') year = p.value;
    else if (p.type === 'month') month = p.value;
    else if (p.type === 'day') day = p.value;
  }
  return `${year}-${month}-${day}`;
}

export function isAllowedOrigin(origin) {
  if (typeof origin !== 'string' || !origin) return false;
  if (ALLOWED_EXACT_ORIGINS.has(origin)) return true;
  const match = LOCALHOST_ORIGIN_RE.exec(origin);
  if (!match) return false;
  if (match[1] !== undefined) {
    const port = Number(match[1]);
    return port >= 1 && port <= 65535;
  }
  return true;
}

export function buildCorsHeaders(origin) {
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
    'Cache-Control': 'no-store',
  };
  if (isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

export function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') {
    return headers.get(name);
  }
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      return Array.isArray(v) ? v[0] : (v ?? null);
    }
  }
  return null;
}

export function safeDecodeCity(raw) {
  if (typeof raw !== 'string') return '';
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  return decoded.replace(/\s+/g, ' ').trim();
}

export function normalizeCityLookup(city) {
  return String(city || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fff]+/g, ' ')
    .trim()
    .toLowerCase();
}

export function mapCityToZh(city) {
  const key = normalizeCityLookup(city);
  return CITY_ZH_MAP[key] || city;
}

export function getCountryNames(countryCode) {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) {
    return { country: '', countryZh: '' };
  }
  if (COUNTRY_OVERRIDES[code]) {
    return {
      country: COUNTRY_OVERRIDES[code].en,
      countryZh: COUNTRY_OVERRIDES[code].zh,
    };
  }
  let country = code;
  let countryZh = code;
  try {
    country = regionNamesEn.of(code) || code;
  } catch {
    country = code;
  }
  try {
    countryZh = regionNamesZh.of(code) || country;
  } catch {
    countryZh = country;
  }
  return { country, countryZh };
}

function slugifyCity(city) {
  const ascii = String(city || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii) return ascii;
  return String(city || '').trim().toLowerCase().replace(/\s+/g, '-');
}

function parseCoordinate(raw, min, max) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return Math.round(num * 100) / 100;
}

export function parseGeoFromHeaders(headers) {
  const rawCity = getHeader(headers, 'x-vercel-ip-city');
  const rawCountry = getHeader(headers, 'x-vercel-ip-country');
  const rawLat = getHeader(headers, 'x-vercel-ip-latitude');
  const rawLon = getHeader(headers, 'x-vercel-ip-longitude');

  const city = safeDecodeCity(rawCity);
  if (!city || city.length > 100 || /^(?:unknown|null|undefined)$/i.test(city)) {
    return null;
  }

  const countryCode = String(rawCountry || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return null;
  }

  const lat = parseCoordinate(rawLat, -90, 90);
  const lon = parseCoordinate(rawLon, -180, 180);
  if (lat === null || lon === null) {
    return null;
  }

  const slug = slugifyCity(city);
  if (!slug) return null;

  const { country, countryZh } = getCountryNames(countryCode);
  const cityZh = mapCityToZh(city);

  return {
    key: `${countryCode.toLowerCase()}:${slug}`,
    city,
    cityZh,
    countryCode,
    country,
    countryZh,
    lat,
    lon,
  };
}

export function extractClientIp(headers) {
  const xff = getHeader(headers, 'x-forwarded-for');
  if (xff) {
    const first = String(xff).split(',')[0].trim();
    if (first) return first;
  }
  const realIp = getHeader(headers, 'x-real-ip');
  if (realIp && String(realIp).trim()) {
    return String(realIp).trim();
  }
  return 'unknown';
}

export function computeClientHash(headers, cityKey, salt = DEFAULT_HASH_SALT) {
  const ip = extractClientIp(headers);
  const ua = String(getHeader(headers, 'user-agent') || '').trim();
  return createHash('sha256')
    .update(`${salt}|${ip}|${ua}|${cityKey}`)
    .digest('hex');
}

export function createEmptyState(day) {
  return {
    version: 1,
    day,
    total: 0,
    today: 0,
    places: {},
    recent: [],
    dedup: {},
  };
}

export function normalizeState(raw, currentDay) {
  if (!raw || typeof raw !== 'object') {
    return createEmptyState(currentDay);
  }

  const sameDay = typeof raw.day === 'string' && raw.day === currentDay;
  const total = Number.isFinite(raw.total) && raw.total >= 0 ? Math.floor(raw.total) : 0;
  const today = sameDay && Number.isFinite(raw.today) && raw.today >= 0 ? Math.floor(raw.today) : 0;

  const places = {};
  if (raw.places && typeof raw.places === 'object' && !Array.isArray(raw.places)) {
    for (const [key, item] of Object.entries(raw.places)) {
      if (!item || typeof item !== 'object') continue;
      const lat = parseCoordinate(item.lat, -90, 90);
      const lon = parseCoordinate(item.lon, -180, 180);
      if (lat === null || lon === null) continue;
      const count = Number.isFinite(item.count) && item.count >= 0 ? Math.floor(item.count) : 0;
      const itemToday =
        sameDay && Number.isFinite(item.today) && item.today >= 0 ? Math.floor(item.today) : 0;
      places[key] = {
        key: String(item.key || key),
        city: String(item.city || ''),
        cityZh: String(item.cityZh || item.city || ''),
        countryCode: String(item.countryCode || '').toUpperCase(),
        country: String(item.country || item.countryCode || ''),
        countryZh: String(item.countryZh || item.country || item.countryCode || ''),
        lat,
        lon,
        count,
        today: itemToday,
        lastSeen: typeof item.lastSeen === 'string' ? item.lastSeen : '',
      };
    }
  }

  const recent = Array.isArray(raw.recent)
    ? raw.recent
        .filter((r) => r && typeof r === 'object' && typeof r.key === 'string')
        .slice(0, MAX_RECENT)
        .map((r) => ({
          key: r.key,
          city: String(r.city || ''),
          cityZh: String(r.cityZh || r.city || ''),
          countryCode: String(r.countryCode || '').toUpperCase(),
          country: String(r.country || r.countryCode || ''),
          countryZh: String(r.countryZh || r.country || r.countryCode || ''),
          at: typeof r.at === 'string' ? r.at : '',
        }))
    : [];

  const dedup = {};
  if (raw.dedup && typeof raw.dedup === 'object' && !Array.isArray(raw.dedup)) {
    for (const [hash, ts] of Object.entries(raw.dedup)) {
      if (Number.isFinite(ts)) {
        dedup[hash] = ts;
      }
    }
  }

  return {
    version: 1,
    day: currentDay,
    total,
    today,
    places,
    recent,
    dedup,
  };
}

export function pruneDedup(dedup, nowMs, windowMs = DEDUP_WINDOW_MS) {
  const next = {};
  if (!dedup || typeof dedup !== 'object') return next;
  for (const [hash, ts] of Object.entries(dedup)) {
    if (Number.isFinite(ts) && nowMs - ts < windowMs && ts <= nowMs + 60_000) {
      next[hash] = ts;
    }
  }
  return next;
}

export function isDuplicateVisit(state, clientHash, nowMs, windowMs = DEDUP_WINDOW_MS) {
  const prev = state?.dedup?.[clientHash];
  return Number.isFinite(prev) && nowMs - prev < windowMs;
}

export function applyVisit(
  rawState,
  geo,
  clientHash,
  now = new Date(),
  { windowMs = DEDUP_WINDOW_MS, maxRecent = MAX_RECENT } = {},
) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();
  const nowIso = nowDate.toISOString();
  const currentDay = getShanghaiDay(nowDate);
  const state = normalizeState(rawState, currentDay);

  if (!geo) {
    return { state, recorded: false };
  }

  if (clientHash && isDuplicateVisit(state, clientHash, nowMs, windowMs)) {
    return { state, recorded: false };
  }

  const nextDedup = pruneDedup(state.dedup, nowMs, windowMs);
  if (clientHash) {
    nextDedup[clientHash] = nowMs;
  }

  const existing = state.places[geo.key];
  const updatedPlace = {
    key: geo.key,
    city: geo.city,
    cityZh: geo.cityZh,
    countryCode: geo.countryCode,
    country: geo.country,
    countryZh: geo.countryZh,
    lat: geo.lat,
    lon: geo.lon,
    count: (existing?.count || 0) + 1,
    today: (existing?.today || 0) + 1,
    lastSeen: nowIso,
  };

  const recentEntry = {
    key: geo.key,
    city: geo.city,
    cityZh: geo.cityZh,
    countryCode: geo.countryCode,
    country: geo.country,
    countryZh: geo.countryZh,
    at: nowIso,
  };

  const nextState = {
    version: 1,
    day: currentDay,
    total: state.total + 1,
    today: state.today + 1,
    places: {
      ...state.places,
      [geo.key]: updatedPlace,
    },
    recent: [recentEntry, ...state.recent].slice(0, maxRecent),
    dedup: nextDedup,
  };

  return { state: nextState, recorded: true };
}

export function buildPublicPayload(rawState, { recorded = false, you = null, currentDay } = {}) {
  const day = currentDay || (typeof rawState?.day === 'string' ? rawState.day : getShanghaiDay());
  const state = normalizeState(rawState, day);

  const places = Object.values(state.places).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return String(b.lastSeen || '').localeCompare(String(a.lastSeen || ''));
  });

  const countryMap = new Map();
  for (const p of places) {
    const code = p.countryCode || p.country || 'UNKNOWN';
    let entry = countryMap.get(code);
    if (!entry) {
      entry = {
        code,
        country: p.country || code,
        countryZh: p.countryZh || p.country || code,
        count: 0,
        today: 0,
        cities: 0,
      };
      countryMap.set(code, entry);
    }
    entry.count += p.count;
    entry.today += p.today;
    entry.cities += 1;
  }

  const countries = [...countryMap.values()].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.code.localeCompare(b.code);
  });

  return {
    live: true,
    recorded: Boolean(recorded),
    day: state.day,
    total: state.total,
    today: state.today,
    countries,
    places,
    recent: state.recent.slice(0, MAX_RECENT),
    you: you
      ? {
          key: you.key,
          city: you.city,
          cityZh: you.cityZh,
          countryCode: you.countryCode,
          country: you.country,
          countryZh: you.countryZh,
          lat: you.lat,
          lon: you.lon,
        }
      : null,
  };
}

export function formatRelativeTime(iso, isEn = true, nowMs = Date.now()) {
  if (!iso) return '';
  const ts = typeof iso === 'number' ? iso : Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diff = Math.max(0, nowMs - ts);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return isEn ? 'Just now' : '刚刚';
  if (diff < hour) {
    const m = Math.floor(diff / minute);
    return isEn ? `${m}m ago` : `${m} 分钟前`;
  }
  if (diff < day) {
    const h = Math.floor(diff / hour);
    return isEn ? `${h}h ago` : `${h} 小时前`;
  }
  if (diff < 2 * day) return isEn ? 'Yesterday' : '昨天';
  const d = Math.floor(diff / day);
  return isEn ? `${d}d ago` : `${d} 天前`;
}

async function readStreamText(stream) {
  if (typeof stream === 'string') return stream;
  if (stream instanceof Uint8Array) return new TextDecoder().decode(stream);
  return new Response(stream).text();
}

function jsonResponse(body, status, corsHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

export function createVisitorsHandlers({
  blobGet,
  blobPut,
  now = () => new Date(),
  salt = DEFAULT_HASH_SALT,
  isPreconditionFailed = (err) => err?.name === 'BlobPreconditionFailedError',
  isNotFound = (err) => err?.name === 'BlobNotFoundError' || err?.status === 404,
  maxRetries = MAX_CONFLICT_RETRIES,
  dedupWindowMs = DEDUP_WINDOW_MS,
} = {}) {
  async function readState() {
    let result = null;
    try {
      result = await blobGet(STATE_BLOB_PATH, {
        access: 'private',
        useCache: false,
      });
    } catch (err) {
      if (isNotFound(err)) {
        return { rawState: null, etag: null };
      }
      throw err;
    }

    if (!result || result.statusCode === 304 || !result.stream) {
      return { rawState: null, etag: result?.blob?.etag || null };
    }

    const text = await readStreamText(result.stream);
    const etag = result.blob?.etag || null;
    try {
      return { rawState: JSON.parse(text), etag };
    } catch {
      return { rawState: null, etag };
    }
  }

  async function OPTIONS(request) {
    const origin = getHeader(request?.headers, 'origin');
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(origin),
    });
  }

  async function GET(request) {
    const origin = getHeader(request?.headers, 'origin');
    const corsHeaders = buildCorsHeaders(origin);
    try {
      const { rawState } = await readState();
      const nowDate = now();
      const currentDay = getShanghaiDay(nowDate);
      const geo = parseGeoFromHeaders(request?.headers);
      const payload = buildPublicPayload(rawState, {
        recorded: false,
        you: geo,
        currentDay,
      });
      return jsonResponse(payload, 200, corsHeaders);
    } catch (err) {
      console.error('GET /api/visitors failed:', err?.message || err);
      return jsonResponse({ live: false, error: 'Failed to load visitor stats' }, 500, corsHeaders);
    }
  }

  async function POST(request) {
    const origin = getHeader(request?.headers, 'origin');
    const corsHeaders = buildCorsHeaders(origin);
    const geo = parseGeoFromHeaders(request?.headers);

    try {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const { rawState, etag } = await readState();
        const nowDate = now();
        const currentDay = getShanghaiDay(nowDate);

        if (!geo) {
          const payload = buildPublicPayload(rawState, {
            recorded: false,
            you: null,
            currentDay,
          });
          return jsonResponse(payload, 200, corsHeaders);
        }

        const clientHash = computeClientHash(request?.headers, geo.key, salt);
        const { state: nextState, recorded } = applyVisit(rawState, geo, clientHash, nowDate, {
          windowMs: dedupWindowMs,
        });

        if (!recorded) {
          const payload = buildPublicPayload(nextState, {
            recorded: false,
            you: geo,
            currentDay,
          });
          return jsonResponse(payload, 200, corsHeaders);
        }

        const putOptions = {
          access: 'private',
          allowOverwrite: true,
          addRandomSuffix: false,
          contentType: 'application/json',
        };
        if (etag) {
          putOptions.ifMatch = etag;
        }

        try {
          await blobPut(STATE_BLOB_PATH, JSON.stringify(nextState), putOptions);
          const payload = buildPublicPayload(nextState, {
            recorded: true,
            you: geo,
            currentDay,
          });
          return jsonResponse(payload, 200, corsHeaders);
        } catch (err) {
          if (isPreconditionFailed(err) && attempt < maxRetries) {
            continue;
          }
          throw err;
        }
      }

      return jsonResponse({ live: false, error: 'Visitor storage busy' }, 503, corsHeaders);
    } catch (err) {
      const status = isPreconditionFailed(err) ? 503 : 500;
      console.error('POST /api/visitors failed:', err?.message || err);
      return jsonResponse(
        { live: false, error: status === 503 ? 'Visitor storage busy' : 'Failed to record visit' },
        status,
        corsHeaders,
      );
    }
  }

  return { OPTIONS, GET, POST };
}
