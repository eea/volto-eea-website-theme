import zlib from 'zlib';
import config from '@plone/volto/registry';
import { generateSitemap, generateSitemapIndex } from './Sitemap';

const mocks = vi.hoisted(() => ({ body: {}, duringQuery: null }));

vi.mock('superagent', () => ({
  default: {
    get: () => ({
      set: () => {},
      use: () => {},
      end: (callback) => {
        // Runs between sending the query and its callback, where a health
        // check request would land.
        if (mocks.duringQuery) mocks.duringQuery();
        callback(null, { body: mocks.body });
      },
    }),
  },
}));

const INTERNAL = 'http://backend:8080/Plone';
const PUBLIC = 'https://www.example.eu';
const POD = 'http://10.42.96.12:3000';

const request = (headers = { host: 'www.example.eu' }) => ({
  headers: { 'x-forwarded-proto': 'https', ...headers },
  protocol: 'http',
  universalCookies: { get: () => undefined },
});

const probe = () => {
  config.settings.apiPath = POD;
  config.settings.publicURL = POD;
};

describe('Sitemap', () => {
  let settings;
  let razzleApiPath;

  beforeEach(() => {
    settings = { ...config.settings };
    razzleApiPath = process.env.RAZZLE_API_PATH;
    delete process.env.RAZZLE_API_PATH;
    Object.assign(config.settings, {
      internalApiPath: INTERNAL,
      apiPath: PUBLIC,
      publicURL: PUBLIC,
    });
    mocks.body = {
      items: [{ '@id': `${PUBLIC}/en/page`, modified: '2026-12-01' }],
      items_total: 12000,
    };
    mocks.duringQuery = null;
  });

  afterEach(() => {
    config.settings = settings;
    if (razzleApiPath === undefined) delete process.env.RAZZLE_API_PATH;
    else process.env.RAZZLE_API_PATH = razzleApiPath;
  });

  const sitemap = async (req) =>
    zlib.gunzipSync(await generateSitemap(req)).toString('utf8');

  it('keeps the public URL when a probe overwrites the settings during the query', async () => {
    mocks.duringQuery = probe;
    const xml = await sitemap(request());
    expect(xml).toContain(`<loc>${PUBLIC}/en/page</loc>`);
    expect(xml).not.toContain('10.42.96.12');
  });

  it('keeps the public URL in the sitemap index too', async () => {
    mocks.duringQuery = probe;
    const xml = await generateSitemapIndex(request());
    expect(xml).toContain(`<loc>${PUBLIC}/sitemap1.xml.gz</loc>`);
    expect(xml).toContain(`<loc>${PUBLIC}/sitemap3.xml.gz</loc>`);
    expect(xml).not.toContain('10.42.96.12');
  });

  it('uses the host of the request, like server.jsx', async () => {
    mocks.body.items = [
      { '@id': 'https://other.example.eu/en/page', modified: '2026-12-01' },
    ];
    const xml = await sitemap(request({ host: 'other.example.eu' }));
    expect(xml).toContain('<loc>https://other.example.eu/en/page</loc>');
  });

  it('flattens @id values that come with the internal API path', async () => {
    mocks.body.items = [{ '@id': `${INTERNAL}/en/page`, modified: '2026' }];
    const xml = await sitemap(request());
    expect(xml).toContain(`<loc>${PUBLIC}/en/page</loc>`);
  });

  it('uses the settings when RAZZLE_API_PATH is set', async () => {
    process.env.RAZZLE_API_PATH = PUBLIC;
    const xml = await sitemap(request({ host: '10.42.96.12:3000' }));
    expect(xml).toContain(`<loc>${PUBLIC}/en/page</loc>`);
  });
});
