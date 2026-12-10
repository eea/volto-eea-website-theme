import React from 'react';
import { render, fireEvent, getByText } from '@testing-library/react';
import '@testing-library/jest-dom';
import configureStore from 'redux-mock-store';
import { Router } from 'react-router-dom';
import { createMemoryHistory } from 'history';
import { Provider } from 'react-intl-redux';
import config from '@plone/volto/registry';
import { waitFor } from '@testing-library/react';
import Header, { buildEnhancedLayouts } from './Header';

const mockStore = configureStore();
let history = createMemoryHistory();

const item = {
  '@id': 'en',
  description: 'Description of item',
  items: [],
  review_state: 'published',
  title: 'Test english article',
};

vi.mock('@plone/volto/helpers/Loadable/Loadable');
beforeAll(
  async () =>
    await (
      await import('@plone/volto/helpers/Loadable/Loadable')
    ).__setLoadables(),
);

vi.mock('semantic-ui-react', async () => {
  const React = (await vi.importActual('react')).default;
  const actual = await vi.importActual('semantic-ui-react');
  const Dropdown = React.forwardRef(({ text, trigger, ...props }, ref) => {
    const resolvedTrigger =
      trigger || (typeof text === 'function' ? text() : text);
    return <actual.Dropdown {...props} ref={ref} trigger={resolvedTrigger} />;
  });
  Dropdown.Menu = actual.Dropdown.Menu;
  Dropdown.Item = actual.Dropdown.Item;
  Dropdown.Header = actual.Dropdown.Header;
  Dropdown.Divider = actual.Dropdown.Divider;
  return { ...actual, Dropdown };
});

describe('Header', () => {
  it('renders a header component with homepage_inverse_view layout', () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'en',
        messages: {},
      },
      navigation: {
        items: [item],
      },
      content: {
        data: {
          layout: 'homepage_inverse_view',
        },
      },
      router: {
        location: {
          pathname: '/home/',
        },
      },
    });

    config.settings = {
      ...config.settings,
      eea: {
        ...config.settings.eea,
        headerOpts: { logo: 'eea-logo.svg' },
        logoTargetUrl: '/',
      },
    };

    const { container } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/home" />
        </Router>
      </Provider>,
    );
    expect(container.querySelector('header.eea.header')).toBeInTheDocument();
    expect(container.querySelector('.main.bar')).toHaveClass('transparency');
    expect(container.querySelector('img.eea-logo')).toHaveAttribute(
      'src',
      'eea-logo.svg',
    );
    expect(
      container.querySelector('nav a[title="Test english article"]'),
    ).toHaveAttribute('href', '/');
  });

  it('renders a header component with homepage_view layout and translations', async () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'en',
        messages: {},
      },
      navigation: {
        items: [item],
      },
      content: {
        data: {
          layout: 'homepage_view',
          '@components': {
            translations: {
              items: [{ language: 'en' }, { language: 'ro' }],
            },
          },
        },
      },
      router: {
        location: {
          pathname: '/home/',
        },
      },
    });

    config.settings = {
      ...config.settings,
      eea: {
        ...config.settings.eea,
        headerOpts: {
          partnerLinks: {
            links: [{ href: '/link1', title: 'link 1' }],
          },
        },
        defaultLanguage: 'en',
        languages: [{ code: 'en' }, { code: 'ro' }],
      },
      isMultilingual: true,
      supportedLanguages: ['en', 'ro'],
      hasLanguageDropdown: true,
    };

    const { container, rerender } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/blog" />
        </Router>
      </Provider>,
    );

    fireEvent.click(container.querySelector('.content'));
    await waitFor(() => {
      expect(container.querySelector('.country-code')).not.toBeNull();
    });
    fireEvent.keyDown(container.querySelector('.content'), { keyCode: 37 });
    fireEvent.keyDown(container.querySelector('.content a'), { keyCode: 37 });
    fireEvent.keyDown(container.querySelector('a[href="/link1"]'), {
      keyCode: 37,
    });
    fireEvent.click(container.querySelector('.country-code'));

    expect(getByText(container, 'RO')).toBeInTheDocument();

    rerender(
      <Provider store={{ ...store, userSession: { token: '1234' } }}>
        <Router history={history}>
          <Header pathname="/blog" />
        </Router>
      </Provider>,
    );
  });

  it('renders a header component with a subsite', async () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'en',
        messages: {},
      },
      navigation: {
        items: [item],
      },
      content: {
        data: {
          layout: 'homepage_view',
          '@components': {
            subsite: {
              '@type': 'Subsite',
              '@id': 'http://localhost:8080/Plone/subsite',
              title: 'Home Page',
              subsite_logo: {
                scales: {
                  mini: {
                    download:
                      'http://localhost:8080/Plone/subsite_logo/@@images/image/mini',
                    width: 80,
                    height: 80,
                  },
                },
              },
            },
            translations: {
              items: [{ language: 'ro' }],
            },
          },
        },
      },
      router: {
        location: {
          pathname: '/home/',
        },
      },
    });

    config.settings = {
      ...config.settings,
      eea: {
        ...config.settings.eea,
        headerOpts: {
          partnerLinks: {
            links: [{ href: '/link1', title: 'link 1' }],
          },
        },
        defaultLanguage: 'en',
        languages: [{ code: 'en' }, { code: 'ro' }],
      },
      isMultilingual: true,
      supportedLanguages: ['en', 'ro'],
      hasLanguageDropdown: true,
    };

    const { container, rerender } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/blog" />
        </Router>
      </Provider>,
    );

    fireEvent.click(container.querySelector('.content'));
    await waitFor(() => {
      expect(container.querySelector('.country-code')).not.toBeNull();
    });
    fireEvent.keyDown(container.querySelector('.content'), { keyCode: 37 });
    fireEvent.keyDown(container.querySelector('.content a'), { keyCode: 37 });
    fireEvent.keyDown(container.querySelector('a[href="/link1"]'), {
      keyCode: 37,
    });
    fireEvent.click(container.querySelector('.country-code'));

    expect(getByText(container, 'RO')).toBeInTheDocument();

    rerender(
      <Provider store={{ ...store, userSession: { token: '1234' } }}>
        <Router history={history}>
          <Header pathname="/blog" />
        </Router>
      </Provider>,
    );
  });

  it('renders a header component with a subsite and two children', async () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'en',
        messages: {},
      },
      navigation: {
        items: [
          { url: '/test1', title: 'test 1', nav_title: 'Test 1', items: [] },
          { url: '/test2', title: 'test 2', items: [] },
        ],
      },
      content: {
        data: {
          layout: 'homepage_view',
          '@components': {
            subsite: {
              '@type': 'Subsite',
              '@id': 'http://localhost:8080/Plone/subsite',
              title: 'Home Page',
              subsite_logo: undefined,
            },
            translations: {
              items: [{ language: 'ro' }],
            },
          },
        },
      },
      router: {
        location: {
          pathname: '/home/',
        },
      },
    });

    config.settings = {
      ...config.settings,
      eea: {
        ...config.settings.eea,
        headerOpts: {
          partnerLinks: {
            links: [{ href: '/link1', title: 'link 1' }],
          },
        },
        defaultLanguage: 'en',
        languages: [{ code: 'en' }, { code: 'ro' }],
      },
      isMultilingual: true,
      supportedLanguages: ['en', 'ro'],
      hasLanguageDropdown: true,
    };

    const { container, rerender } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/blog" />
        </Router>
      </Provider>,
    );

    fireEvent.click(container.querySelector('.content'));
    await waitFor(() => {
      expect(container.querySelector('.country-code')).not.toBeNull();
    });
    fireEvent.keyDown(container.querySelector('.content'), { keyCode: 37 });
    fireEvent.keyDown(container.querySelector('.content a'), { keyCode: 37 });
    fireEvent.keyDown(container.querySelector('a[href="/link1"]'), {
      keyCode: 37,
    });
    fireEvent.click(container.querySelector('.country-code'));
    fireEvent.click(container.querySelector('a[href="/test1"]'));

    expect(getByText(container, 'RO')).toBeInTheDocument();

    rerender(
      <Provider store={{ ...store, userSession: { token: '1234' } }}>
        <Router history={history}>
          <Header pathname="/blog" />
        </Router>
      </Provider>,
    );
  });

  it('uses navigationLanguage setting to fetch navigation from specific language', () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'fr',
        messages: {
          Site: 'Site',
          'European Environment Agency':
            "Agence européenne pour l'environnement",
        },
      },
      navigation: {
        items: [
          { url: '/en/topics', title: 'Topics', items: [] },
          { url: '/en/countries', title: 'Countries', items: [] },
        ],
      },
      content: {
        data: {
          layout: 'homepage_view',
        },
      },
      router: {
        location: {
          pathname: '/fr/some-page',
        },
      },
      navigationSettings: {
        loaded: true,
        settings: {},
      },
    });

    config.settings = {
      ...config.settings,
      navigationLanguage: 'en', // Always use English navigation
      eea: {
        ...config.settings.eea,
        headerOpts: undefined,
      },
    };

    const { container } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/fr/some-page" />
        </Router>
      </Provider>,
    );

    // Verify that navigation items from /en are rendered
    expect(container.querySelector('.eea.header')).toBeTruthy();
    expect(getByText(container, 'Topics')).toBeInTheDocument();
    expect(getByText(container, 'Countries')).toBeInTheDocument();
  });

  it('normalizes pathname for menu matching when navigationLanguage is set', () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'fr',
        messages: {
          Site: 'Site',
          'European Environment Agency':
            "Agence européenne pour l'environnement",
        },
      },
      navigation: {
        items: [
          { url: '/en/topics', title: 'Topics', items: [] },
          { url: '/en/countries', title: 'Countries', items: [] },
        ],
      },
      content: {
        data: {
          layout: 'homepage_view',
        },
      },
      router: {
        location: {
          pathname: '/fr/topics',
        },
      },
      navigationSettings: {
        loaded: true,
        settings: {},
      },
    });

    config.settings = {
      ...config.settings,
      navigationLanguage: 'en',
      eea: {
        ...config.settings.eea,
        headerOpts: undefined,
      },
    };

    const { container } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/fr/topics" />
        </Router>
      </Provider>,
    );

    // The Header.Main component should receive normalized pathname (/en/topics)
    // so that menu items from /en navigation match correctly
    expect(container.querySelector('.eea.header')).toBeTruthy();
    // Verify that the Topics menu item is active/matched
    const topicsLink = container.querySelector('a[href="/en/topics"]');
    expect(topicsLink).toBeInTheDocument();
  });

  it('uses current language navigation when navigationLanguage is not set', () => {
    const store = mockStore({
      userSession: { token: null },
      intl: {
        locale: 'fr',
        messages: {
          Site: 'Site',
          'European Environment Agency':
            "Agence européenne pour l'environnement",
        },
      },
      navigation: {
        items: [
          { url: '/fr/sujets', title: 'Sujets', items: [] },
          { url: '/fr/pays', title: 'Pays', items: [] },
        ],
      },
      content: {
        data: {
          layout: 'homepage_view',
        },
      },
      router: {
        location: {
          pathname: '/fr/sujets',
        },
      },
      navigationSettings: {
        loaded: true,
        settings: {},
      },
    });

    config.settings = {
      ...config.settings,
      navigationLanguage: null, // Use current language
      eea: {
        ...config.settings.eea,
        headerOpts: undefined,
      },
    };

    const { container, getByText, queryByText } = render(
      <Provider store={store}>
        <Router history={history}>
          <Header pathname="/fr/sujets" />
        </Router>
      </Provider>,
    );

    // Should use French navigation items
    expect(container.querySelector('.eea.header')).toBeTruthy();

    // Assert French nav texts are present
    expect(getByText('Sujets')).toBeInTheDocument();
    expect(getByText('Pays')).toBeInTheDocument();

    // The French nav items should link to paths containing "/fr/"
    const topicsLink = getByText('Sujets').closest('a');
    const countryLink = getByText('Pays').closest('a');
    expect(topicsLink).not.toBeNull();
    expect(countryLink).not.toBeNull();
    expect(topicsLink.getAttribute('href')).toEqual(
      expect.stringContaining('/fr/'),
    );
    expect(countryLink.getAttribute('href')).toEqual(
      expect.stringContaining('/fr/'),
    );

    // Ensure obvious English navigation text is NOT present
    expect(queryByText('Subjects')).toBeNull();
  });

  describe('EPANET subsite (hardcoded exceptions)', () => {
    const subsiteStore = (subsiteId) =>
      mockStore({
        userSession: { token: null },
        intl: { locale: 'en', messages: {} },
        navigation: { items: [item] },
        content: {
          data: {
            '@components': {
              subsite: {
                '@type': 'Subsite',
                '@id': `http://localhost:3000${subsiteId}`,
                title: 'EPANET',
                subsite_logo: {
                  scales: {
                    mini: { download: '/logo-mini.png', width: 80, height: 40 },
                    preview: {
                      download: '/logo-preview.png',
                      width: 400,
                      height: 150,
                    },
                  },
                },
              },
            },
          },
        },
        router: { location: { pathname: `${subsiteId}/page` } },
      });

    beforeEach(() => {
      config.settings = {
        ...config.settings,
        eea: {
          ...config.settings.eea,
          headerOpts: { logo: 'eea-logo.svg' },
          organisationName: 'European Environment Agency',
          subsiteMainLogoPaths: [/^\/[a-z]{2}\/epanet$/],
          subsiteHideTopHeaderPaths: [/^\/[a-z]{2}\/epanet$/],
        },
      };
    });

    it('replaces the EEA logo with the subsite logo on /en/epanet', () => {
      const { container, queryByAltText } = render(
        <Provider store={subsiteStore('/en/epanet')}>
          <Router history={history}>
            <Header pathname="/en/epanet/page" />
          </Router>
        </Provider>,
      );

      expect(queryByAltText('European Environment Agency')).toBeNull();
      const logo = queryByAltText('EPANET');
      expect(logo).not.toBeNull();
      expect(logo.getAttribute('src')).toBe('/logo-preview.png');
      expect(logo.getAttribute('fetchpriority')).toBe('high');
      expect(logo.closest('a').getAttribute('href')).toBe('/en/epanet');
      expect(container.querySelector('.subsite-logo')).toBeNull();
    });

    it('hides the header top bar on /en/epanet', () => {
      const { container } = render(
        <Provider store={subsiteStore('/en/epanet')}>
          <Router history={history}>
            <Header pathname="/en/epanet/page" />
          </Router>
        </Provider>,
      );

      expect(container.querySelector('.top.bar')).toBeNull();
      expect(container.querySelector('.main.bar')).not.toBeNull();
    });

    it('keeps the EEA logo for other subsites', () => {
      const { container, queryByAltText } = render(
        <Provider store={subsiteStore('/en/other')}>
          <Router history={history}>
            <Header pathname="/en/other/page" />
          </Router>
        </Provider>,
      );

      expect(queryByAltText('European Environment Agency')).not.toBeNull();
      expect(container.querySelector('.top.bar')).not.toBeNull();
      expect(
        container.querySelector('.subsite-logo img').getAttribute('src'),
      ).toBe('/logo-mini.png');
    });
  });

  describe('buildEnhancedLayouts', () => {
    it('normalizes full-URL backend navigation settings keys to relative paths', () => {
      config.settings = {
        ...config.settings,
        menuItemsLayouts: {
          '/en/topics': {
            hideChildrenFromNavigation: false,
          },
        },
      };

      const layouts = buildEnhancedLayouts([{ url: '/en/network' }], {
        'https://example.org/en/network/': {
          hideChildrenFromNavigation: false,
          menuItemColumns: ['eight wide column', 'four wide column'],
          menuItemChildrenListColumns: ['5', 2],
        },
      });

      expect(layouts['/en/network']).toEqual({
        hideChildrenFromNavigation: false,
        menuItemColumns: ['eight wide column', 'four wide column'],
        menuItemChildrenListColumns: [5, 2],
      });
      expect(layouts['https://example.org/en/network/']).toBeUndefined();
    });

    it('lets relative keys override legacy full-URL keys and normalizes empty menuItemColumns to null', () => {
      config.settings = {
        ...config.settings,
        menuItemsLayouts: {},
      };

      const layouts = buildEnhancedLayouts([{ url: '/en/network' }], {
        '/en/network': {
          hideChildrenFromNavigation: false,
          menuItemColumns: [],
        },
        'https://example.org/en/network': {
          hideChildrenFromNavigation: true,
          menuItemColumns: ['eight wide column', 'four wide column'],
        },
      });

      expect(layouts['/en/network']).toEqual({
        hideChildrenFromNavigation: false,
        menuItemColumns: null,
      });
    });
  });
});
