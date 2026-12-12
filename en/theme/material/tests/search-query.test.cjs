const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const {
  normalizeDocs,
  createIndex,
  searchAll,
  searchResults,
  excerptSegments,
  suggestionFor,
  SEARCH_OPTIONS,
  SEARCH_QUERY_OPTS,
  RESULT_LIMIT
} = require('../assets/js/search-query.js');

const TARGET_LOCATION = 'references/app-settings/oidc-settings-for-app/#access-token';
const ATTRIBUTES_LOCATION = 'references/app-settings/access-token-attributes/';
const ACCESSIBILITY_LOCATION = 'guides/accessibility/';
const TOKEN_ONLY_LOCATION = 'guides/token-only/';

function loadMiniSearch() {
  const source = readFileSync(`${__dirname}/../assets/libs/minisearch/7.2.0/index.min.js`, 'utf8');
  const sandbox = {};
  vm.runInNewContext(source, sandbox);
  return sandbox.MiniSearch;
}

const MiniSearch = loadMiniSearch();

const FILLER = 'Applications integrate sign in flows for web and mobile clients. '
  + 'Administrators configure identity providers, protocols, clients, scopes, grants and policies '
  + 'for each environment and review audit logs regularly. ';

// Mirrors wso2/product-is#24239: the target title is only "Access Token",
// so the asserted rank must come from its body text, not fixture titles.
const RAW_INDEX = {
  config: { lang: ['en'], separator: '[^\\w._]+' },
  docs: [
    {
      location: TARGET_LOCATION,
      title: 'Access Token',
      text: '<p>The following configurations are related to the access token. Token type: select the access token type to issue for this application. Access Token Attributes: for JWT access tokens, this feature enables you to specify which user attributes are included in the access token. When a user logs in to an application, only the chosen attributes are shared, regardless of the requested scopes. Note: all configured user attributes are included in the access token. For custom attributes to appear in the access token, add them explicitly.</p>'
    },
    {
      location: 'references/app-settings/access-token-attributes/',
      title: 'Access Token Attributes',
      text: `<p>How token handling works in applications, and how administrators review token policies for each client.</p>${FILLER}${FILLER}`
    },
    {
      location: ACCESSIBILITY_LOCATION,
      title: 'Accessibility',
      text: `<p>Accessibility conformance and accessibility features in the product. Accessibility statement and accessibility testing notes for administrators.</p>${FILLER}`
    },
    {
      location: 'guides/getting-started/',
      title: 'Getting started with applications',
      text: `<p>An access token lets an application call APIs after sign-in. Tokens expire according to the session policy for the client application.</p>${FILLER}`
    },
    {
      location: 'references/attributes-overview/',
      title: 'Attributes overview',
      text: `<p>User attributes and token claims overview for administrators in each environment.</p>${FILLER}`
    },
    {
      location: 'guides/access-management/',
      title: 'Access management',
      text: `<p>Manage access for users and applications with tokens.</p>${FILLER}`
    },
    {
      location: TOKEN_ONLY_LOCATION,
      title: 'Token',
      text: '<p>token token token token token token token token</p>'
    }
  ]
};

const index = createIndex(MiniSearch, RAW_INDEX);

function rankOf(results, location) {
  const at = results.findIndex(result => result.location === location);
  return at === -1 ? null : at + 1;
}

test('the vendored MiniSearch build loads as a standalone global', () => {
  assert.equal(typeof MiniSearch, 'function');
});

test('ranking options keep title boost at construction and AND plus fuzzy per search', () => {
  assert.deepEqual(SEARCH_OPTIONS.fields, ['title', 'text']);
  assert.deepEqual(SEARCH_OPTIONS.storeFields, ['title', 'text', 'location', 'displayTitle', 'displayText']);
  assert.equal(SEARCH_OPTIONS.boost.title, 2);
  assert.equal(SEARCH_OPTIONS.combineWith, undefined);
  assert.equal(SEARCH_OPTIONS.fuzzy, undefined);
  assert.deepEqual(SEARCH_QUERY_OPTS, { combineWith: 'AND', fuzzy: 0.2 });
  assert.equal(RESULT_LIMIT, 20);
});

test('normalizeDocs strips tags, decodes entities and coerces missing fields', () => {
  const docs = normalizeDocs([
    {
      location: 'a/',
      title: '<b>Access &amp; Token</b>',
      text: '<p>Tom &amp; Jerry&#39;s&nbsp;tokens</p>\n<p>&quot;quoted&quot; &#x41;ttributes</p>'
    },
    { location: 'b/', title: null, text: undefined }
  ]);
  assert.deepEqual(docs[0], {
    id: 0,
    location: 'a/',
    title: 'Access & Token',
    text: 'Tom & Jerry\'s tokens "quoted" Attributes',
    displayTitle: 'Access & Token',
    displayText: 'Tom & Jerry\'s tokens "quoted" Attributes'
  });
  assert.deepEqual(docs[1], { id: 1, location: 'b/', title: '', text: '', displayTitle: '', displayText: '' });
});

test('normalizeDocs keeps angle-bracket entities encoded in indexed text and decodes display text', () => {
  const docs = normalizeDocs([{
    location: 'a/',
    title: 'Tokens',
    text: '<p>&lt;div&gt; &amp; &#x3c;span&#62; &#60;b&#x3e;</p>'
  }]);
  assert.equal(docs[0].text, '&lt;div&gt; & &#x3c;span&#62; &#60;b&#x3e;');
  assert.equal(docs[0].displayTitle, 'Tokens');
  assert.equal(docs[0].displayText, '<div> & <span> <b>');
});

test('normalizeDocs and createIndex reject a missing docs array', () => {
  assert.throws(() => normalizeDocs({}), TypeError);
  assert.throws(() => normalizeDocs(null), TypeError);
  assert.throws(() => createIndex(MiniSearch, { config: {} }), TypeError);
});

test('A1: the exact phrase ranks the access token section first', () => {
  const results = searchResults(index, 'Access Token Attributes');
  assert.equal(rankOf(results, TARGET_LOCATION), 1);
});

test('A3: a one character typo still ranks the access token section in the top two', () => {
  const results = searchResults(index, 'Acces Token');
  const rank = rankOf(results, TARGET_LOCATION);
  assert.ok(rank !== null && rank <= 2, `expected rank <= 2, got ${rank}`);
});

test('A5: accessibility returns the accessibility page first', () => {
  const results = searchResults(index, 'accessibility');
  assert.equal(results[0].location, ACCESSIBILITY_LOCATION);
  assert.equal(results[0].title, 'Accessibility');
});

test('AND search excludes a document matching only one query term', () => {
  const results = searchResults(index, 'Access Token Attributes');
  const locations = Array.from(results, result => result.location).sort();
  assert.ok(!locations.includes(TOKEN_ONLY_LOCATION), 'token-only document must not appear');
  assert.deepEqual(locations, [TARGET_LOCATION, ATTRIBUTES_LOCATION].sort());
});

test('a partial word still finds the accessibility page first while typing', () => {
  const results = searchResults(index, 'accessib');
  assert.equal(results[0].location, ACCESSIBILITY_LOCATION);
  assert.equal(results[0].title, 'Accessibility');
});

test('a partial last word still finds the access token section first', () => {
  const results = searchResults(index, 'access token att');
  assert.equal(rankOf(results, TARGET_LOCATION), 1);
});

test('searchResults returns stored title, text, location, scores and terms', () => {
  const [first] = searchResults(index, 'Access Token Attributes');
  assert.equal(first.title, 'Access Token');
  assert.match(first.text, /Access Token Attributes/);
  assert.equal(typeof first.score, 'number');
  assert.deepEqual([...first.queryTerms], ['access', 'token', 'attributes']);
  assert.ok(first.terms.includes('access'));
});

test('searchResults caps output at the result limit and returns nothing for an empty query', () => {
  const many = createIndex(MiniSearch, Array.from({ length: 25 }, (_, i) => ({
    location: `page-${i}/`,
    title: `Token page ${i}`,
    text: 'token token token'
  })));
  assert.equal(searchResults(many, 'token').length, RESULT_LIMIT);
  assert.equal(searchAll(many, 'token').length, 25);
  assert.deepEqual(searchResults(index, ''), []);
  assert.deepEqual(searchResults(index, '   '), []);
});

test('excerptSegments joins to the exact window text and marks matched terms', () => {
  const text = `${'filler words before the match occur here '.repeat(4)}Access Token Attributes are configured per application. ${'trailing words after the match continue here '.repeat(4)}`;
  const excerpt = excerptSegments(text, ['access', 'token']);
  const joined = excerpt.segments.map(segment => segment.text).join('');
  assert.notEqual(text.indexOf(joined), -1);
  assert.ok(joined.length <= 180, `window length ${joined.length} exceeds 180`);
  assert.equal(excerpt.prefix, '\u2026');
  assert.equal(excerpt.suffix, '\u2026');
  const highlighted = excerpt.segments.filter(segment => segment.highlighted).map(segment => segment.text.toLowerCase());
  assert.ok(highlighted.includes('access'));
  assert.ok(highlighted.includes('token'));
});

test('excerptSegments accepts MiniSearch term objects', () => {
  const excerpt = excerptSegments('Configure Access Token Attributes carefully', { text: ['attributes'] });
  const highlighted = excerpt.segments.filter(segment => segment.highlighted).map(segment => segment.text);
  assert.deepEqual(highlighted, ['Attributes']);
});

test('excerptSegments falls back to the head window when nothing matches', () => {
  const excerpt = excerptSegments('hello world', ['absent']);
  assert.deepEqual(excerpt, {
    prefix: '',
    suffix: '',
    segments: [{ text: 'hello world', highlighted: false }]
  });
});

test('suggestionFor completes the last word or returns an empty string', () => {
  const suggestion = suggestionFor(index, 'acces');
  assert.ok(suggestion === '' || suggestion.toLowerCase().startsWith('acces'));
  assert.equal(suggestionFor(index, 'zzqq'), '');
  assert.equal(suggestionFor(index, ''), '');
  assert.equal(suggestionFor(null, 'acces'), '');
});

test('checking the header search toggle focuses the search input', () => {
  const source = readFileSync(`${__dirname}/../assets/js/search-query.js`, 'utf8');
  function fakeElement() {
    return {
      listeners: {},
      addEventListener(name, callback) { this.listeners[name] = callback; }
    };
  }
  const form = fakeElement();
  const input = fakeElement();
  input.value = '';
  input.focusCalls = 0;
  input.focus = function () { this.focusCalls += 1; };
  input.blur = function () {};
  const meta = fakeElement();
  meta.textContent = '';
  const list = fakeElement();
  const bySelector = {
    '.md-search__form': form,
    '.md-search__input': input,
    '.md-search-result__meta': meta,
    '.md-search-result__list': list,
    '.md-search__suggest': null,
    '[data-clipboard-text]': null
  };
  const root = fakeElement();
  root.querySelector = selector => bySelector[selector] ?? null;
  const checkbox = fakeElement();
  checkbox.checked = false;
  const documentStub = {
    readyState: 'complete',
    querySelectorAll: () => [root],
    getElementById: id => (id === '__search' ? checkbox : null),
    addEventListener: () => {}
  };
  const windowStub = {
    location: { href: 'https://example.com/en/latest/' },
    history: { replaceState() {} },
    addEventListener: () => {}
  };
  vm.runInNewContext(source, { window: windowStub, document: documentStub });
  assert.equal(typeof checkbox.listeners.change, 'function');
  checkbox.listeners.change();
  assert.equal(input.focusCalls, 0);
  checkbox.checked = true;
  checkbox.listeners.change();
  assert.equal(input.focusCalls, 1);
});
