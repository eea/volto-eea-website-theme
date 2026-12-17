import { flattenToAppURL } from '@plone/volto/helpers/Url/Url';
import config from '@plone/volto/registry';

/**
 * Normalize a navigation settings route key to an app-relative path so TTW
 * entries match menu item URLs regardless of origin or trailing slashes.
 */
export function normalizeNavigationRouteId(routeId) {
  if (typeof routeId !== 'string') return '';

  const trimmed = routeId.trim();
  if (!trimmed || trimmed === '*') return trimmed;

  const settings = config.settings || {};
  const hasKnownPrefix = [
    settings.internalApiPath,
    settings.apiPath,
    settings.publicURL,
  ].some((prefix) => Boolean(prefix) && trimmed.startsWith(prefix));

  let path = hasKnownPrefix ? flattenToAppURL(trimmed) || '/' : trimmed;

  if (/^https?:\/\//i.test(path)) {
    try {
      path = new URL(path).pathname;
    } catch {
      return trimmed;
    }
  }

  if (path.length > 1) {
    path = path.replace(/\/+$/, '');
  }

  return path;
}

/**
 * Look up saved TTW navigation settings for a normalized route key, falling
 * back to any legacy full-URL entry that resolves to the same path.
 */
export function getSavedNavigationSettings(routeSettings, routeId) {
  if (!routeSettings || typeof routeSettings !== 'object' || !routeId) {
    return {};
  }

  if (routeSettings[routeId]) {
    return routeSettings[routeId];
  }

  const legacyKey = Object.keys(routeSettings).find(
    (key) => normalizeNavigationRouteId(key) === routeId,
  );

  return legacyKey ? routeSettings[legacyKey] : {};
}

/**
 * Return a new navigation settings map with the route stored under its
 * normalized relative path and any duplicate legacy keys for that path removed.
 */
export function upsertNavigationSettings(routeSettings, routeId, settings) {
  const normalizedRouteId = normalizeNavigationRouteId(routeId) || routeId;
  const nextSettings = {};

  Object.entries(routeSettings || {}).forEach(([key, value]) => {
    if (normalizeNavigationRouteId(key) !== normalizedRouteId) {
      nextSettings[key] = value;
    }
  });

  nextSettings[normalizedRouteId] = settings;
  return nextSettings;
}
