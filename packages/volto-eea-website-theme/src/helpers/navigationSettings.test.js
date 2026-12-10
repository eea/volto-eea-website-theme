import config from '@plone/volto/registry';
import {
  getSavedNavigationSettings,
  normalizeNavigationRouteId,
  upsertNavigationSettings,
} from './navigationSettings';

describe('navigationSettings helpers', () => {
  const originalSettings = { ...config.settings };

  afterEach(() => {
    config.settings = { ...originalSettings };
  });

  describe('normalizeNavigationRouteId', () => {
    it('returns relative paths without trailing slashes', () => {
      expect(normalizeNavigationRouteId('/en/network')).toBe('/en/network');
      expect(normalizeNavigationRouteId('/en/network/')).toBe('/en/network');
      expect(normalizeNavigationRouteId('/')).toBe('/');
      expect(normalizeNavigationRouteId('*')).toBe('*');
    });

    it('strips matching apiPath and publicURL prefixes', () => {
      config.settings = {
        ...config.settings,
        apiPath: 'http://localhost:8080/Plone',
        publicURL: 'https://example.org',
      };

      expect(
        normalizeNavigationRouteId('http://localhost:8080/Plone/en/network'),
      ).toBe('/en/network');
      expect(normalizeNavigationRouteId('https://example.org/en/network')).toBe(
        '/en/network',
      );
      expect(normalizeNavigationRouteId('https://example.org')).toBe('/');
    });

    it('extracts pathname from full URLs saved on a different origin', () => {
      config.settings = {
        ...config.settings,
        apiPath: '',
        publicURL: 'https://example.org',
      };

      expect(
        normalizeNavigationRouteId('https://staging.example.org/en/network/'),
      ).toBe('/en/network');
    });

    it('returns empty string for non-string or blank values', () => {
      expect(normalizeNavigationRouteId('')).toBe('');
      expect(normalizeNavigationRouteId('   ')).toBe('');
      expect(normalizeNavigationRouteId(null)).toBe('');
      expect(normalizeNavigationRouteId(undefined)).toBe('');
    });
  });

  describe('getSavedNavigationSettings', () => {
    it('prefers the exact normalized key over legacy full-URL keys', () => {
      const saved = {
        'https://example.org/en/network': {
          hideChildrenFromNavigation: true,
        },
        '/en/network': {
          hideChildrenFromNavigation: false,
        },
      };

      expect(getSavedNavigationSettings(saved, '/en/network')).toEqual({
        hideChildrenFromNavigation: false,
      });
    });

    it('falls back to a matching legacy full-URL key', () => {
      const saved = {
        'https://example.org/en/network': {
          hideChildrenFromNavigation: false,
        },
      };

      expect(getSavedNavigationSettings(saved, '/en/network')).toEqual({
        hideChildrenFromNavigation: false,
      });
    });
  });

  describe('upsertNavigationSettings', () => {
    it('stores settings under the normalized path and drops legacy duplicates', () => {
      const existing = {
        'https://example.org/en/network': {
          hideChildrenFromNavigation: true,
        },
        'https://example.org/en/topics': {
          hideChildrenFromNavigation: false,
        },
      };

      const next = upsertNavigationSettings(
        existing,
        'https://example.org/en/network',
        { hideChildrenFromNavigation: false },
      );

      expect(next).toEqual({
        'https://example.org/en/topics': {
          hideChildrenFromNavigation: false,
        },
        '/en/network': {
          hideChildrenFromNavigation: false,
        },
      });
    });
  });
});
