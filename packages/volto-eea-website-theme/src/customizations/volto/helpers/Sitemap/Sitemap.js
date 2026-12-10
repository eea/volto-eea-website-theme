/**
 * Sitemap helper.
 *
 * Customized from @plone/volto (helpers/Sitemap/Sitemap.js, same in Volto 18
 * and 19) so that the sitemap URLs use the host of the sitemap request itself.
 *
 * Without RAZZLE_API_PATH, server.jsx writes the host of every request into
 * the shared `config.settings.apiPath` and `publicURL`, health checks on /ok
 * included. Kubernetes probes send the pod IP as Host. Upstream reads these
 * settings in the `@search` callback, after the query, so a probe that comes
 * in meanwhile ends up in every URL of the batch, e.g.
 * `http://10.42.96.12:3000https://climate-adapt.eea.europa.eu/...`
 * (see plone/volto#8593).
 *
 * Both values are now taken from the request before the query is sent, the
 * same way server.jsx detects them, and used instead of the shared settings.
 *
 * @module helpers/Sitemap
 */

import superagent from 'superagent';
import map from 'lodash/map';
import zlib from 'zlib';
import { getApiSuffix } from '@plone/volto/helpers/Url/Url';
import { addHeadersFactory } from '@plone/volto/helpers/Proxy/Proxy';

import config from '@plone/volto/registry';

export const SITEMAP_BATCH_SIZE = 5000;

/**
 * The apiPath and publicURL that server.jsx sets for this request.
 * @function getRequestURLs
 * @param {Object} req Request object
 * @return {Object} apiPath and publicURL
 */
const getRequestURLs = (req) => {
  const { settings } = config;
  if (process.env.RAZZLE_API_PATH || !req.headers?.host) {
    return { apiPath: settings.apiPath, publicURL: settings.publicURL };
  }
  const detectedHost = `${
    req.headers['x-forwarded-proto'] || req.protocol
  }://${req.headers.host}${settings.subpathPrefix || ''}`;
  return { apiPath: detectedHost, publicURL: detectedHost };
};

/**
 * Same as toPublicURL in @plone/volto/helpers/Url/Url, with the apiPath and
 * publicURL of the request instead of the shared settings.
 * @function toPublicURL
 * @param {string} url URL of the object
 * @param {Object} urls apiPath and publicURL from getRequestURLs
 * @return {string} Public URL
 */
const toPublicURL = (url, { apiPath, publicURL }) =>
  publicURL.concat(
    url &&
      url
        .replace(config.settings.internalApiPath, '')
        .replace(apiPath, '')
        .replace(publicURL, ''),
  );

/**
 * Generate sitemap
 * @function generateSitemap
 * @param {Object} _req Request object
 * @return {string} Generated sitemap
 */
export const generateSitemap = (_req, start = 0, size = undefined) =>
  new Promise((resolve) => {
    const { settings } = config;
    const apiSuffix = getApiSuffix();
    const apiPath = settings.internalApiPath ?? settings.apiPath;
    const urls = getRequestURLs(_req);
    const request = superagent.get(
      `${apiPath}${apiSuffix}/@search?metadata_fields=modified&b_start=${start}&b_size=${
        size !== undefined ? size : 100000000
      }&use_site_search_settings=1`,
    );
    request.set('Accept', 'application/json');
    request.use(addHeadersFactory(_req));
    const authToken = _req.universalCookies.get('auth_token');
    if (authToken) {
      request.set('Authorization', `Bearer ${authToken}`);
    }
    request.end((error, { body } = {}) => {
      if (error) {
        resolve(body || error);
      } else {
        const items = map(
          body.items,
          (item) =>
            `  <url>\n    <loc>${toPublicURL(item['@id'], urls)}</loc>\n
            <lastmod>${item.modified}</lastmod>\n  </url>`,
        );
        const result = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n${items.join(
          '\n',
        )}\n</urlset>`;
        zlib.gzip(Buffer.from(result, 'utf8'), (_err, buffer) => {
          resolve(buffer);
        });
      }
    });
  });

/**
 * Generate sitemap
 * @function generateSitemapIndex
 * @param {Object} _req Request object
 * @return {string} Generated sitemap index
 */
export const generateSitemapIndex = (_req, gzip = false) =>
  new Promise((resolve) => {
    const { settings } = config;
    const apiSuffix = getApiSuffix();
    const apiPath = settings.internalApiPath ?? settings.apiPath;
    const urls = getRequestURLs(_req);
    const request = superagent.get(
      `${apiPath}${apiSuffix}/@search?metadata_fields=modified&b_size=0&use_site_search_settings=1`,
    );
    request.set('Accept', 'application/json');
    const authToken = _req.universalCookies.get('auth_token');
    if (authToken) {
      request.set('Authorization', `Bearer ${authToken}`);
    }
    request.end((error, { body } = {}) => {
      if (error) {
        resolve(body || error);
      } else {
        const items = Array.from(
          { length: Math.ceil(body.items_total / SITEMAP_BATCH_SIZE) },
          (_, i) =>
            `  <sitemap>
    <loc>${toPublicURL('/sitemap' + (i + 1) + '.xml.gz', urls)}</loc>
  </sitemap>`,
        );
        const result = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items.join('\n')}\n</sitemapindex>`;

        if (gzip) {
          zlib.gzip(Buffer.from(result, 'utf8'), (_err, buffer) => {
            resolve(buffer);
          });
        } else {
          resolve(result);
        }
      }
    });
  });
