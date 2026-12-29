import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { BlobNotFoundError } from '@vercel/blob';
import {
  DEDUP_WINDOW_MS,
  MAX_RECENT,
  STATE_BLOB_PATH,
  applyVisit,
  buildCorsHeaders,
  buildPublicPayload,
  computeClientHash,
  createVisitorsHandlers,
  formatRelativeTime,
  getShanghaiDay,
  isAllowedOrigin,
  parseGeoFromHeaders,
  safeDecodeCity,
} from '../api/_visitors-core.js';

function makeStream(obj) {
  const bytes = new TextEncoder().encode(typeof obj === 'string' ? obj : JSON.stringify(obj));
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

function makeMemoryBlobStore(initialState = null, { throwNotFound = false } = {}) {
  let content = initialState ? JSON.stringify(initialState) : null;
  let version = initialState ? 1 : 0;
  let getCalls = 0;
  let putCalls = 0;
  let lastPutOptions = null;

  return {
    get stats() {
      return { getCalls, putCalls, version, lastPutOptions, raw: content };
    },
    async blobGet(pathname, options) {
      getCalls += 1;
      assert.equal(pathname, STATE_BLOB_PATH);
      assert.equal(options.access, 'private');
      assert.equal(options.useCache, false);
      if (content === null) {
        if (throwNotFound) throw new BlobNotFoundError();
        return null;
      }
      return {
        statusCode: 200,
        stream: makeStream(content),
        blob: { etag: `"v${version}"`, pathname },
      };
    },
    async blobPut(pathname, body, options) {
      putCalls += 1;
      lastPutOptions = options;
      assert.equal(pathname, STATE_BLOB_PATH);
      assert.equal(options.access, 'private');
      assert.equal(options.allowOverwrite, true);
      assert.equal(options.addRandomSuffix, false);
      assert.equal(options.contentType, 'application/json');
      assert.equal(options.cacheControlMaxAge, 60);
      assert.equal(Object.hasOwn(options, 'ifMatch'), false);
      content = String(body);
      version += 1;
      return { url: 'https://private.blob.example/visitors/state.json', etag: `"v${version}"` };
    },
    mutateExternally(updater) {
      const parsed = content ? JSON.parse(content) : null;
      content = JSON.stringify(updater(parsed));
      version += 1;
    },
  };
}

test('geo parsing: valid Vercel headers, RFC3986 decoding, and bilingual city/country mapping', () => {
  const wuhan = parseGeoFromHeaders(
    new Headers({
      'x-vercel-ip-city': 'Wuhan',
      'x-vercel-ip-country': 'CN',
      'x-vercel-ip-latitude': '30.5928',
      'x-vercel-ip-longitude': '114.3055',
    }),
  );
  assert.deepEqual(wuhan, {
    key: 'cn:wuhan',
    city: 'Wuhan',
    cityZh: '武汉',
    countryCode: 'CN',
    country: 'China',
    countryZh: '中国',
    lat: 30.59,
    lon: 114.31,
  });

  const sf = parseGeoFromHeaders({
    'x-vercel-ip-city': 'San%20Francisco',
    'x-vercel-ip-country': 'us',
    'x-vercel-ip-latitude': '37.7749',
    'x-vercel-ip-longitude': '-122.4194',
  });
  assert.equal(sf.key, 'us:san-francisco');
  assert.equal(sf.city, 'San Francisco');
  assert.equal(sf.cityZh, '旧金山');
  assert.equal(sf.countryCode, 'US');
  assert.equal(sf.country, 'United States');
  assert.equal(sf.countryZh, '美国');

  const xian = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Xi%27an',
    'x-vercel-ip-country': 'CN',
    'x-vercel-ip-latitude': '34.3416',
    'x-vercel-ip-longitude': '108.9398',
  });
  assert.equal(xian.key, 'cn:xian');
  assert.equal(xian.city, "Xi'an");
  assert.equal(xian.cityZh, '西安');

  const saoPaulo = parseGeoFromHeaders({
    'x-vercel-ip-city': 'S%C3%A3o%20Paulo',
    'x-vercel-ip-country': 'BR',
    'x-vercel-ip-latitude': '-23.5505',
    'x-vercel-ip-longitude': '-46.6333',
  });
  assert.equal(saoPaulo.city, 'São Paulo');
  assert.equal(saoPaulo.cityZh, '圣保罗');
  assert.equal(saoPaulo.countryZh, '巴西');

  const hk = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Hong%20Kong',
    'x-vercel-ip-country': 'HK',
    'x-vercel-ip-latitude': '22.3193',
    'x-vercel-ip-longitude': '114.1694',
  });
  assert.equal(hk.cityZh, '香港');
  assert.equal(hk.country, 'Hong Kong');
  assert.equal(hk.countryZh, '中国香港');

  const tuenMun = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Tuen%20Mun',
    'x-vercel-ip-country': 'HK',
    'x-vercel-ip-latitude': '22.3916',
    'x-vercel-ip-longitude': '113.9771',
  });
  assert.equal(tuenMun.key, 'hk:tuen-mun');
  assert.equal(tuenMun.city, 'Tuen Mun');
  assert.equal(tuenMun.cityZh, '屯门');
  assert.equal(tuenMun.country, 'Hong Kong');
  assert.equal(tuenMun.countryZh, '中国香港');

  const shaTin = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Sha%20Tin',
    'x-vercel-ip-country': 'HK',
    'x-vercel-ip-latitude': '22.3871',
    'x-vercel-ip-longitude': '114.1953',
  });
  assert.equal(shaTin.cityZh, '沙田');

  const kowloon = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Kowloon',
    'x-vercel-ip-country': 'HK',
    'x-vercel-ip-latitude': '22.3167',
    'x-vercel-ip-longitude': '114.1833',
  });
  assert.equal(kowloon.cityZh, '九龙');

  const unmapped = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Reykjavik',
    'x-vercel-ip-country': 'IS',
    'x-vercel-ip-latitude': '64.1466',
    'x-vercel-ip-longitude': '-21.9426',
  });
  assert.equal(unmapped.city, 'Reykjavik');
  assert.equal(unmapped.cityZh, 'Reykjavik');
  assert.equal(unmapped.country, 'Iceland');
  assert.equal(unmapped.countryZh, '冰岛');

  // Malformed percent-encoding does not throw
  assert.equal(safeDecodeCity('%E0%A4%A'), '%E0%A4%A');
});

test('geo parsing: rejects missing or invalid coordinates and headers', () => {
  assert.equal(parseGeoFromHeaders({}), null);
  assert.equal(
    parseGeoFromHeaders({
      'x-vercel-ip-city': 'Wuhan',
      'x-vercel-ip-country': 'CN',
      'x-vercel-ip-latitude': '95',
      'x-vercel-ip-longitude': '114.3',
    }),
    null,
  );
  assert.equal(
    parseGeoFromHeaders({
      'x-vercel-ip-city': 'Wuhan',
      'x-vercel-ip-country': 'CN',
      'x-vercel-ip-latitude': '30.6',
      'x-vercel-ip-longitude': '-181',
    }),
    null,
  );
  assert.equal(
    parseGeoFromHeaders({
      'x-vercel-ip-city': 'Wuhan',
      'x-vercel-ip-country': 'CN',
      'x-vercel-ip-latitude': 'NaN',
      'x-vercel-ip-longitude': '114.3',
    }),
    null,
  );
  assert.equal(
    parseGeoFromHeaders({
      'x-vercel-ip-city': 'unknown',
      'x-vercel-ip-country': 'CN',
      'x-vercel-ip-latitude': '30.6',
      'x-vercel-ip-longitude': '114.3',
    }),
    null,
  );
  assert.equal(
    parseGeoFromHeaders({
      'x-vercel-ip-city': 'Wuhan',
      'x-vercel-ip-country': 'INVALID',
      'x-vercel-ip-latitude': '30.6',
      'x-vercel-ip-longitude': '114.3',
    }),
    null,
  );
});

test('day rollover in Asia/Shanghai resets daily counts while preserving cumulative totals', () => {
  const beforeMidnight = new Date('2026-12-26T15:59:59.000Z'); // 23:59:59 Asia/Shanghai
  const afterMidnight = new Date('2026-12-26T16:00:00.000Z'); // 00:00:00 Asia/Shanghai (Dec 27)
  assert.equal(getShanghaiDay(beforeMidnight), '2026-12-26');
  assert.equal(getShanghaiDay(afterMidnight), '2026-12-27');

  const wuhan = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Wuhan',
    'x-vercel-ip-country': 'CN',
    'x-vercel-ip-latitude': '30.6',
    'x-vercel-ip-longitude': '114.3',
  });
  const tokyo = parseGeoFromHeaders({
    'x-vercel-ip-city': 'Tokyo',
    'x-vercel-ip-country': 'JP',
    'x-vercel-ip-latitude': '35.7',
    'x-vercel-ip-longitude': '139.7',
  });

  const step1 = applyVisit(null, wuhan, 'hash-1', beforeMidnight);
  const step2 = applyVisit(step1.state, tokyo, 'hash-2', beforeMidnight);
  assert.equal(step2.state.day, '2026-12-26');
  assert.equal(step2.state.total, 2);
  assert.equal(step2.state.today, 2);

  // Read-only payload on the next Shanghai day resets today to 0 without losing totals
  const rolledRead = buildPublicPayload(step2.state, {
    currentDay: getShanghaiDay(afterMidnight),
  });
  assert.equal(rolledRead.day, '2026-12-27');
  assert.equal(rolledRead.total, 2);
  assert.equal(rolledRead.today, 0);
  assert.equal(rolledRead.places.every((p) => p.today === 0 && p.count === 1), true);

  // New visit on the next Shanghai day increments today from 0 -> 1 and total from 2 -> 3
  const step3 = applyVisit(step2.state, wuhan, 'hash-3', afterMidnight);
  assert.equal(step3.recorded, true);
  assert.equal(step3.state.day, '2026-12-27');
  assert.equal(step3.state.total, 3);
  assert.equal(step3.state.today, 1);
  assert.equal(step3.state.places['cn:wuhan'].count, 2);
  assert.equal(step3.state.places['cn:wuhan'].today, 1);
  assert.equal(step3.state.places['jp:tokyo'].count, 1);
  assert.equal(step3.state.places['jp:tokyo'].today, 0);
});

test('15-min dedup skips writes, prunes expired hashes, caps recent at 20, and never stores raw IPs', async () => {
  const store = makeMemoryBlobStore();
  let currentMs = Date.parse('2026-12-26T10:00:00.000Z');
  const handlers = createVisitorsHandlers({
    blobGet: store.blobGet,
    blobPut: store.blobPut,
    now: () => new Date(currentMs),
    salt: 'test-salt',
  });

  const clientIp = '203.0.113.42';
  const makePost = (ip = clientIp, ua = 'Mozilla/5.0', city = 'London', country = 'GB', lat = '51.51', lon = '-0.13') =>
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors', {
      method: 'POST',
      headers: {
        origin: 'https://sawertyy.github.io',
        'x-forwarded-for': `${ip}, 10.0.0.1`,
        'user-agent': ua,
        'x-vercel-ip-city': city,
        'x-vercel-ip-country': country,
        'x-vercel-ip-latitude': lat,
        'x-vercel-ip-longitude': lon,
      },
    });

  // 1st visit writes
  const res1 = await handlers.POST(makePost());
  const body1 = await res1.json();
  assert.equal(res1.status, 200);
  assert.equal(body1.live, true);
  assert.equal(body1.recorded, true);
  assert.equal(body1.total, 1);
  assert.equal(body1.today, 1);
  assert.equal(body1.you.cityZh, '伦敦');
  assert.equal(store.stats.putCalls, 1);
  assert.equal(store.stats.lastPutOptions.ifMatch, undefined);
  assert.equal(store.stats.raw.includes(clientIp), false);
  assert.equal(body1.dedup, undefined);

  // 2nd visit 5 minutes later from same client skips put()
  currentMs += 5 * 60 * 1000;
  const res2 = await handlers.POST(makePost());
  const body2 = await res2.json();
  assert.equal(body2.recorded, false);
  assert.equal(body2.total, 1);
  assert.equal(store.stats.putCalls, 1);

  // Visit from another client records with expected put options and without ifMatch
  const res3 = await handlers.POST(makePost('198.51.100.7', 'Safari/18'));
  const body3 = await res3.json();
  assert.equal(body3.recorded, true);
  assert.equal(body3.total, 2);
  assert.equal(store.stats.putCalls, 2);
  assert.equal(store.stats.lastPutOptions.allowOverwrite, true);
  assert.equal(store.stats.lastPutOptions.addRandomSuffix, false);
  assert.equal(store.stats.lastPutOptions.cacheControlMaxAge, 60);
  assert.equal(store.stats.lastPutOptions.ifMatch, undefined);
  assert.equal(Object.hasOwn(store.stats.lastPutOptions, 'ifMatch'), false);

  // After 15 minutes pass, original client can record again and expired hashes get pruned
  currentMs += DEDUP_WINDOW_MS + 1000;
  const res4 = await handlers.POST(makePost());
  const body4 = await res4.json();
  assert.equal(body4.recorded, true);
  assert.equal(body4.total, 3);
  assert.equal(store.stats.putCalls, 3);
  const stored = JSON.parse(store.stats.raw);
  assert.equal(Object.keys(stored.dedup).length, 1);

  // Cap recent visits at 20
  for (let i = 0; i < 25; i++) {
    currentMs += 1000;
    await handlers.POST(makePost(`192.0.2.${i + 1}`, `Bot/${i}`));
  }
  const latestRes = await handlers.GET(
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors', {
      headers: { origin: 'https://sawertyy.github.io' },
    }),
  );
  const latestBody = await latestRes.json();
  assert.equal(latestBody.recent.length, MAX_RECENT);
  assert.equal(latestBody.total, 28);
});

test('empty GET never writes (both null and BlobNotFoundError) and invalid geo POST never writes', async () => {
  // Case A: get() returns null
  const storeNull = makeMemoryBlobStore(null, { throwNotFound: false });
  const handlersNull = createVisitorsHandlers({
    blobGet: storeNull.blobGet,
    blobPut: storeNull.blobPut,
    now: () => new Date('2026-12-26T12:00:00.000Z'),
  });
  const resNull = await handlersNull.GET(
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors', {
      headers: { origin: 'https://sawertyy.github.io' },
    }),
  );
  const bodyNull = await resNull.json();
  assert.equal(resNull.status, 200);
  assert.equal(storeNull.stats.putCalls, 0);
  assert.deepEqual(bodyNull, {
    live: true,
    recorded: false,
    day: '2026-12-26',
    total: 0,
    today: 0,
    countries: [],
    places: [],
    recent: [],
    you: null,
  });

  // Case B: get() throws BlobNotFoundError
  const storeErr = makeMemoryBlobStore(null, { throwNotFound: true });
  const handlersErr = createVisitorsHandlers({
    blobGet: storeErr.blobGet,
    blobPut: storeErr.blobPut,
    now: () => new Date('2026-12-26T12:00:00.000Z'),
    isNotFound: (err) => err instanceof BlobNotFoundError || err?.name === 'BlobNotFoundError',
  });
  const resErr = await handlersErr.GET(
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors'),
  );
  const bodyErr = await resErr.json();
  assert.equal(resErr.status, 200);
  assert.equal(storeErr.stats.putCalls, 0);
  assert.equal(bodyErr.total, 0);

  // Case C: POST without geo headers does not write
  const resNoGeo = await handlersNull.POST(
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors', {
      method: 'POST',
    }),
  );
  const bodyNoGeo = await resNoGeo.json();
  assert.equal(resNoGeo.status, 200);
  assert.equal(bodyNoGeo.recorded, false);
  assert.equal(bodyNoGeo.you, null);
  assert.equal(storeNull.stats.putCalls, 0);
});

test('POST writes without ifMatch, degrades gracefully to 200 on blobPut failure, and returns 500 on blobGet failure', async () => {
  const seed = {
    version: 1,
    day: '2026-12-26',
    total: 42,
    today: 5,
    places: {
      'cn:wuhan': {
        key: 'cn:wuhan',
        city: 'Wuhan',
        cityZh: '武汉',
        countryCode: 'CN',
        country: 'China',
        countryZh: '中国',
        lat: 30.59,
        lon: 114.31,
        count: 42,
        today: 5,
        lastSeen: '2026-12-26T08:00:00.000Z',
      },
    },
    recent: [
      {
        key: 'cn:wuhan',
        city: 'Wuhan',
        cityZh: '武汉',
        countryCode: 'CN',
        country: 'China',
        countryZh: '中国',
        at: '2026-12-26T08:00:00.000Z',
      },
    ],
    dedup: {},
  };

  // Case A: blobGet returns an edge/compressed ETag, blobPut receives expected options without ifMatch
  let capturedPutOptions = null;
  const writeOkHandlers = createVisitorsHandlers({
    blobGet: async () => ({
      statusCode: 200,
      stream: makeStream(seed),
      blob: { etag: 'W/"compressed-edge-etag"', pathname: STATE_BLOB_PATH },
    }),
    blobPut: async (_pathname, _body, options) => {
      capturedPutOptions = options;
      return { url: 'https://private.blob.example/visitors/state.json', etag: '"v2"' };
    },
    now: () => new Date('2026-12-26T10:00:00.000Z'),
  });

  const makePostReq = (ip = '198.51.100.99') =>
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors', {
      method: 'POST',
      headers: {
        origin: 'https://sawertyy.github.io',
        'x-forwarded-for': ip,
        'user-agent': 'TestAgent/1',
        'x-vercel-ip-city': 'Beijing',
        'x-vercel-ip-country': 'CN',
        'x-vercel-ip-latitude': '39.9042',
        'x-vercel-ip-longitude': '116.4074',
      },
    });

  const okRes = await writeOkHandlers.POST(makePostReq());
  const okBody = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.equal(okBody.live, true);
  assert.equal(okBody.recorded, true);
  assert.equal(okBody.total, 43);
  assert.deepEqual(capturedPutOptions, {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
  assert.equal(Object.hasOwn(capturedPutOptions, 'ifMatch'), false);

  // Case B: blobGet succeeds, blobPut throws -> graceful degradation to 200 with existing live state (recorded: false)
  const store = makeMemoryBlobStore(seed);
  const writeFailHandlers = createVisitorsHandlers({
    blobGet: store.blobGet,
    blobPut: async () => {
      throw new Error('Transient blob write error');
    },
    now: () => new Date('2026-12-26T10:05:00.000Z'),
  });
  const degradedRes = await writeFailHandlers.POST(makePostReq('203.0.113.88'));
  const degradedBody = await degradedRes.json();
  assert.equal(degradedRes.status, 200);
  assert.equal(degradedRes.headers.get('Access-Control-Allow-Origin'), 'https://sawertyy.github.io');
  assert.equal(degradedRes.headers.get('Cache-Control'), 'no-store');
  assert.equal(degradedBody.live, true);
  assert.equal(degradedBody.recorded, false);
  assert.equal(degradedBody.total, 42);
  assert.equal(degradedBody.today, 5);
  assert.equal(degradedBody.places.length, 1);
  assert.equal(degradedBody.places[0].key, 'cn:wuhan');
  assert.equal(degradedBody.you?.key, 'cn:beijing');

  // Case C: blobGet itself fails -> HTTP 500 with CORS headers
  const readFailHandlers = createVisitorsHandlers({
    blobGet: async () => {
      throw new Error('Blob read unavailable');
    },
    blobPut: store.blobPut,
    now: () => new Date('2026-12-26T10:10:00.000Z'),
  });
  const res500 = await readFailHandlers.POST(makePostReq('203.0.113.77'));
  const body500 = await res500.json();
  assert.equal(res500.status, 500);
  assert.equal(res500.headers.get('Access-Control-Allow-Origin'), 'https://sawertyy.github.io');
  assert.equal(res500.headers.get('Cache-Control'), 'no-store');
  assert.equal(body500.live, false);
});

test('CORS headers allow configured origins and localhost, and reject others', async () => {
  assert.equal(isAllowedOrigin('https://sawertyy.github.io'), true);
  assert.equal(isAllowedOrigin('https://personal-web-page-visitors.vercel.app'), true);
  assert.equal(isAllowedOrigin('http://localhost:3000'), true);
  assert.equal(isAllowedOrigin('http://localhost'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:8080'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1'), true);

  assert.equal(isAllowedOrigin('https://evil.example'), false);
  assert.equal(isAllowedOrigin('https://sawertyy.github.io.evil.com'), false);
  assert.equal(isAllowedOrigin('http://localhost.evil.com:3000'), false);
  assert.equal(isAllowedOrigin('https://localhost:3000'), false);
  assert.equal(isAllowedOrigin(''), false);

  const allowed = buildCorsHeaders('https://sawertyy.github.io');
  assert.equal(allowed['Access-Control-Allow-Origin'], 'https://sawertyy.github.io');
  assert.equal(allowed['Access-Control-Allow-Methods'], 'GET, POST, OPTIONS');
  assert.equal(allowed['Access-Control-Allow-Headers'], 'Content-Type');
  assert.equal(allowed.Vary, 'Origin');
  assert.equal(allowed['Cache-Control'], 'no-store');

  const disallowed = buildCorsHeaders('https://evil.example');
  assert.equal(disallowed['Access-Control-Allow-Origin'], undefined);
  assert.equal(disallowed.Vary, 'Origin');
  assert.equal(disallowed['Cache-Control'], 'no-store');

  const store = makeMemoryBlobStore();
  const handlers = createVisitorsHandlers({
    blobGet: store.blobGet,
    blobPut: store.blobPut,
  });
  const optRes = await handlers.OPTIONS(
    new Request('https://personal-web-page-visitors.vercel.app/api/visitors', {
      method: 'OPTIONS',
      headers: { origin: 'http://localhost:5173' },
    }),
  );
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('Access-Control-Allow-Origin'), 'http://localhost:5173');
  assert.equal(optRes.headers.get('Access-Control-Allow-Methods'), 'GET, POST, OPTIONS');
  assert.equal(optRes.headers.get('Access-Control-Allow-Headers'), 'Content-Type');
  assert.equal(optRes.headers.get('Vary'), 'Origin');
  assert.equal(optRes.headers.get('Cache-Control'), 'no-store');
});

test('computeClientHash is deterministic, salted, and opaque', () => {
  const h1 = computeClientHash(
    { 'x-forwarded-for': '203.0.113.10, 10.0.0.1', 'user-agent': 'UA/1' },
    'cn:wuhan',
    'salt-a',
  );
  const h2 = computeClientHash(
    { 'x-forwarded-for': '203.0.113.10', 'user-agent': 'UA/1' },
    'cn:wuhan',
    'salt-a',
  );
  const h3 = computeClientHash(
    { 'x-forwarded-for': '203.0.113.10', 'user-agent': 'UA/1' },
    'cn:wuhan',
    'salt-b',
  );
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.equal(/^[a-f0-9]{64}$/.test(h1), true);
  assert.equal(h1.includes('203.0.113.10'), false);
});

test('relative time formatting matches bilingual spec in both backend helper and chapters.js', () => {
  const chaptersSrc = readFileSync(new URL('../chapters.js', import.meta.url), 'utf8');
  const sandbox = {
    window: {},
    en: true,
    t: (zh, eng) => eng,
    visitorSamples: [],
  };
  vm.createContext(sandbox);
  vm.runInContext(chaptersSrc, sandbox);
  const frontendFormat = sandbox.formatRelativeTime;
  assert.equal(typeof frontendFormat, 'function');

  const now = Date.parse('2026-12-26T12:00:00.000Z');
  const cases = [
    [new Date(now - 10_000).toISOString(), '刚刚', 'Just now'],
    [new Date(now + 5_000).toISOString(), '刚刚', 'Just now'],
    [new Date(now - 60_000).toISOString(), '1 分钟前', '1m ago'],
    [new Date(now - 17 * 60_000).toISOString(), '17 分钟前', '17m ago'],
    [new Date(now - 3 * 3_600_000).toISOString(), '3 小时前', '3h ago'],
    [new Date(now - 26 * 3_600_000).toISOString(), '昨天', 'Yesterday'],
    [new Date(now - 5 * 86_400_000).toISOString(), '5 天前', '5d ago'],
    ['', '', ''],
    ['not-a-date', '', ''],
  ];

  for (const [iso, expectedZh, expectedEn] of cases) {
    assert.equal(formatRelativeTime(iso, false, now), expectedZh);
    assert.equal(formatRelativeTime(iso, true, now), expectedEn);
    assert.equal(frontendFormat(iso, false, now), expectedZh);
    assert.equal(frontendFormat(iso, true, now), expectedEn);
  }
});

function createFrontendHarness({ fetchImpl, initialSession = {}, enInitial = true } = {}) {
  const chaptersSrc = readFileSync(new URL('../chapters.js', import.meta.url), 'utf8');
  const dataSrc = readFileSync(new URL('../data.js', import.meta.url), 'utf8');

  const makeEl = () => {
    const classes = new Set();
    const attrs = new Map();
    return {
      innerHTML: '',
      textContent: '',
      onclick: null,
      selection: null,
      choose: null,
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        toggle(c, force) {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c);
            else classes.add(c);
          } else if (force) classes.add(c);
          else classes.delete(c);
        },
        contains(c) { return classes.has(c); },
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
    };
  };

  const els = {
    '#atlas': makeEl(),
    '#atlas .fig-label': makeEl(),
    '#atlas .fig-status': makeEl(),
    '#atlas .back': makeEl(),
    '#chapter .lede': makeEl(),
    '.globe': makeEl(),
    '.vis-legend': makeEl(),
    '.vis-side': makeEl(),
    '.vis-lists': makeEl(),
    '.vis-lens': makeEl(),
  };
  els['#atlas .fig-status'].classList.add('sample');

  const globeCalls = [];
  const sessionMap = new Map(Object.entries(initialSession));

  const sandbox = {
    window: {},
    en: enInitial,
    route: 'visitors',
    globe: null,
    t(zh, eng) { return sandbox.en ? eng : zh; },
    $(sel) { return els[sel] || null; },
    all() { return []; },
    createGlobe() {
      return {
        setPlaces(p) { globeCalls.push(['setPlaces', p]); },
        setYou(y) { globeCalls.push(['setYou', y]); },
        look(lat, lon) { globeCalls.push(['look', lat, lon]); },
        focus(lat, lon) { globeCalls.push(['focus', lat, lon]); },
        ping(key) { globeCalls.push(['ping', key]); },
        mark(keys) { globeCalls.push(['mark', keys]); },
        setActive(on) { globeCalls.push(['setActive', on]); },
      };
    },
    sessionStorage: {
      getItem(k) { return sessionMap.has(k) ? sessionMap.get(k) : null; },
      setItem(k, v) { sessionMap.set(k, String(v)); },
    },
    fetch: fetchImpl,
    AbortController,
    setTimeout,
    clearTimeout,
    Date,
    Map,
    Set,
    Number,
    Math,
    Array,
    String,
    Promise,
  };

  vm.createContext(sandbox);
  vm.runInContext(dataSrc, sandbox);
  vm.runInContext(chaptersSrc, sandbox);
  return { sandbox, els, globeCalls, sessionMap };
}

test('frontend visitors integration: live POST -> sessionStorage -> live badge, ping, you legend, and language switch', async () => {
  const fetchCalls = [];
  const livePayload = {
    live: true,
    recorded: true,
    day: '2026-12-26',
    total: 5,
    today: 2,
    countries: [{ code: 'CN', country: 'China', countryZh: '中国', count: 5, today: 2, cities: 1 }],
    places: [
      {
        key: 'cn:wuhan',
        city: 'Wuhan',
        cityZh: '武汉',
        countryCode: 'CN',
        country: 'China',
        countryZh: '中国',
        lat: 30.59,
        lon: 114.31,
        count: 5,
        today: 2,
        lastSeen: new Date().toISOString(),
      },
    ],
    recent: [
      {
        key: 'cn:wuhan',
        city: 'Wuhan',
        cityZh: '武汉',
        countryCode: 'CN',
        country: 'China',
        countryZh: '中国',
        at: new Date().toISOString(),
      },
    ],
    you: {
      key: 'cn:wuhan',
      city: 'Wuhan',
      cityZh: '武汉',
      countryCode: 'CN',
      country: 'China',
      countryZh: '中国',
      lat: 30.59,
      lon: 114.31,
    },
  };

  const { sandbox, els, globeCalls, sessionMap } = createFrontendHarness({
    fetchImpl: async (url, init) => {
      fetchCalls.push({ url, method: init.method });
      return new Response(JSON.stringify(livePayload), { status: 200 });
    },
  });

  sandbox.renderGlobe();
  await vm.runInContext('visitorsState.promise', sandbox);

  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].method, 'POST');
  assert.equal(sessionMap.get('visitors_recorded_v1'), '1');
  assert.equal(els['#atlas .fig-status'].classList.contains('sample'), false);
  assert.equal(els['#atlas .fig-status'].textContent, 'Live');
  assert.equal(els['.vis-legend'].innerHTML.includes('key-you'), true);
  assert.equal(globeCalls.some(([fn, arg]) => fn === 'setYou' && arg?.key === 'cn:wuhan'), true);
  assert.equal(globeCalls.some(([fn, arg]) => fn === 'ping' && arg === 'cn:wuhan'), true);

  // Switch to ZH and re-render: no extra fetch, no flash to sample
  sandbox.en = false;
  sandbox.renderGlobe();
  assert.equal(fetchCalls.length, 1);
  assert.equal(els['#atlas .fig-status'].classList.contains('sample'), false);
  assert.equal(els['#atlas .fig-status'].textContent, '实时');
  assert.equal(els['.vis-legend'].innerHTML.includes('你的位置'), true);
});

test('frontend visitors integration: uses GET when sessionStorage flag is set and handles 0-visit empty state', async () => {
  const fetchCalls = [];
  const emptyPayload = {
    live: true,
    recorded: false,
    day: '2026-12-26',
    total: 0,
    today: 0,
    countries: [],
    places: [],
    recent: [],
    you: null,
  };

  const { sandbox, els } = createFrontendHarness({
    initialSession: { visitors_recorded_v1: '1' },
    fetchImpl: async (url, init) => {
      fetchCalls.push({ url, method: init.method });
      return new Response(JSON.stringify(emptyPayload), { status: 200 });
    },
  });

  sandbox.renderGlobe();
  await vm.runInContext('visitorsState.promise', sandbox);

  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].method, 'GET');
  assert.equal(els['#atlas .fig-status'].classList.contains('sample'), false);
  assert.equal(els['.vis-legend'].innerHTML.includes('key-you'), false);
  assert.doesNotThrow(() => els['#atlas'].choose([]));
  assert.equal(els['.vis-lens'].innerHTML.includes('Waiting for the first visit'), true);
});

test('frontend visitors integration: falls back to GET once when initial POST fails before using sample data', async () => {
  const fetchCalls = [];
  const livePayload = {
    live: true,
    recorded: false,
    day: '2026-12-26',
    total: 42,
    today: 3,
    countries: [{ code: 'HK', country: 'Hong Kong', countryZh: '中国香港', count: 42, today: 3, cities: 1 }],
    places: [
      {
        key: 'hk:tuen-mun',
        city: 'Tuen Mun',
        cityZh: '屯门',
        countryCode: 'HK',
        country: 'Hong Kong',
        countryZh: '中国香港',
        lat: 22.39,
        lon: 113.98,
        count: 42,
        today: 3,
        lastSeen: new Date().toISOString(),
      },
    ],
    recent: [
      {
        key: 'hk:tuen-mun',
        city: 'Tuen Mun',
        cityZh: '屯门',
        countryCode: 'HK',
        country: 'Hong Kong',
        countryZh: '中国香港',
        at: new Date().toISOString(),
      },
    ],
    you: null,
  };

  const { sandbox, els, sessionMap } = createFrontendHarness({
    enInitial: false,
    fetchImpl: async (url, init) => {
      fetchCalls.push({ url, method: init.method });
      if (init.method === 'POST') {
        return new Response(JSON.stringify({ live: false, error: 'Visitor storage busy' }), { status: 503 });
      }
      return new Response(JSON.stringify(livePayload), { status: 200 });
    },
  });

  sandbox.renderGlobe();
  await vm.runInContext('visitorsState.promise', sandbox);

  assert.deepEqual(
    fetchCalls.map((c) => c.method),
    ['POST', 'GET'],
  );
  assert.equal(sessionMap.get('visitors_recorded_v1'), undefined);
  assert.equal(els['#atlas .fig-status'].classList.contains('sample'), false);
  assert.equal(els['#atlas .fig-status'].textContent, '实时');
  assert.equal(els['.vis-side'].innerHTML.includes('42'), true);
  assert.equal(els['.vis-side'].innerHTML.includes('118'), false);
});

test('frontend visitors integration: falls back cleanly to sample data when both POST and fallback GET fail', async () => {
  const fetchCalls = [];
  const { sandbox, els, sessionMap } = createFrontendHarness({
    enInitial: false,
    fetchImpl: async (url, init) => {
      fetchCalls.push({ url, method: init.method });
      throw new Error('Network down');
    },
  });

  sandbox.renderGlobe();
  await vm.runInContext('visitorsState.promise', sandbox);

  assert.deepEqual(
    fetchCalls.map((c) => c.method),
    ['POST', 'GET'],
  );
  assert.equal(sessionMap.get('visitors_recorded_v1'), undefined);
  assert.equal(els['#atlas .fig-status'].classList.contains('sample'), true);
  assert.equal(els['#atlas .fig-status'].textContent, '示例数据');
  assert.equal(els['#chapter .lede'].textContent.includes('仅展示示例，不记录访问'), true);
  assert.equal(els['.vis-side'].innerHTML.includes('118'), true);
});
