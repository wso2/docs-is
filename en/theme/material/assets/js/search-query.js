/**
 * Copyright (c) 2026, WSO2 LLC. (https://www.wso2.com).
 *
 * WSO2 LLC. licenses this file to you under the Apache License,
 * Version 2.0 (the "License"); you may not use this file except
 * in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

(function (global) {
  'use strict';

  var SEARCH_OPTIONS = {
    fields: ['title', 'text'],
    storeFields: ['title', 'text', 'location', 'displayTitle', 'displayText'],
    boost: { title: 2 }
  };
  var SEARCH_QUERY_OPTS = { combineWith: 'AND', fuzzy: 0.2 };
  var RESULT_LIMIT = 20;

  // Indexed text keeps &lt; encoded; display text decodes it (see normalizeDocs tests).
  var NAMED_ENTITIES = {
    amp: '&',
    quot: '"',
    apos: "'",
    nbsp: ' '
  };

  function copySearchOptions() {
    return {
      fields: SEARCH_OPTIONS.fields.slice(),
      storeFields: SEARCH_OPTIONS.storeFields.slice(),
      boost: { title: SEARCH_OPTIONS.boost.title }
    };
  }

  function decodeEntities(text, decodeAngleBrackets) {
    return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z]+);/g, function (match, entity) {
      if (entity.charAt(0) === '#') {
        var codePoint = entity.charAt(1) === 'x' || entity.charAt(1) === 'X'
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
        if (isNaN(codePoint) || (!decodeAngleBrackets && (codePoint === 60 || codePoint === 62))) {
          return match;
        }
        try {
          return String.fromCodePoint(codePoint);
        } catch (e) {
          return match;
        }
      }
      var lowered = entity.toLowerCase();
      if (decodeAngleBrackets && lowered === 'lt') {
        return '<';
      }
      if (decodeAngleBrackets && lowered === 'gt') {
        return '>';
      }
      var decoded = NAMED_ENTITIES[lowered];
      return decoded === undefined ? match : decoded;
    });
  }

  function plainText(value, decodeAngleBrackets) {
    var text = value === null || value === undefined ? '' : String(value);
    return decodeEntities(text.replace(/<[^>]*>/g, ' '), decodeAngleBrackets).replace(/\s+/g, ' ').trim();
  }

  function docsOf(rawIndex) {
    if (Array.isArray(rawIndex)) {
      return rawIndex;
    }
    if (rawIndex && Array.isArray(rawIndex.docs)) {
      return rawIndex.docs;
    }
    throw new TypeError('Search index must provide a docs array');
  }

  function normalizeDocs(rawIndex) {
    return docsOf(rawIndex).map(function (doc, index) {
      var source = doc || {};
      return {
        id: index,
        location: source.location === null || source.location === undefined ? '' : String(source.location),
        title: plainText(source.title),
        text: plainText(source.text),
        displayTitle: plainText(source.title, true),
        displayText: plainText(source.text, true)
      };
    });
  }

  function createIndex(MiniSearchCtor, rawDocs) {
    if (typeof MiniSearchCtor !== 'function') {
      throw new TypeError('createIndex requires a MiniSearch constructor');
    }
    var index = new MiniSearchCtor(copySearchOptions());
    index.addAll(normalizeDocs(rawDocs));
    return index;
  }

  // Prefix retry when the last term matched nothing exactly; fuzzy alone shadows partial terms.
  function searchAll(index, query) {
    var text = query === null || query === undefined ? '' : String(query).trim();
    if (!text) {
      return [];
    }
    if (!index || typeof index.search !== 'function') {
      throw new TypeError('searchResults requires a MiniSearch index');
    }
    var results = index.search(text, SEARCH_QUERY_OPTS);
    if (results && results.length) {
      var lastTerm = text.toLowerCase().split(/\s+/).filter(Boolean).pop().replace(/[^a-z0-9]/g, '');
      var exact = results.some(function (result) {
        return flattenTerms(result.terms).some(function (term) { return term.toLowerCase() === lastTerm; });
      });
      if (exact) {
        return results;
      }
    }
    return index.search(text, Object.assign({}, SEARCH_QUERY_OPTS, { prefix: true }));
  }

  function searchResults(index, query) {
    var text = query === null || query === undefined ? '' : String(query).trim();
    if (!text) {
      return [];
    }
    return searchAll(index, text).slice(0, RESULT_LIMIT).map(function (result) {
      return {
        location: result.location || '',
        title: result.displayTitle !== null && result.displayTitle !== undefined ? result.displayTitle : (result.title || ''),
        text: result.displayText !== null && result.displayText !== undefined ? result.displayText : (result.text || ''),
        score: typeof result.score === 'number' ? result.score : 0,
        terms: result.terms || [],
        queryTerms: result.queryTerms || []
      };
    });
  }

  function flattenTerms(terms) {
    var flat = [];
    function collect(value) {
      if (Array.isArray(value)) {
        value.forEach(collect);
      } else if (value && typeof value === 'object') {
        Object.keys(value).forEach(function (key) { collect(value[key]); });
      } else if (value !== null && value !== undefined) {
        flat.push(String(value));
      }
    }
    collect(terms);
    return flat;
  }

  function excerptSegments(text, terms, options) {
    var radius = 60;
    var maxLen = 180;
    if (options) {
      if (typeof options.radius === 'number') radius = options.radius;
      if (typeof options.maxLen === 'number') maxLen = options.maxLen;
    }
    var source = text === null || text === undefined ? '' : String(text);
    var termList = [];
    var seen = {};
    flattenTerms(terms).forEach(function (term) {
      var lowered = term.toLowerCase();
      if (lowered && !seen[lowered]) {
        seen[lowered] = true;
        termList.push(lowered);
      }
    });

    var loweredText = source.toLowerCase();
    var best = null;
    termList.forEach(function (term) {
      var at = loweredText.indexOf(term);
      if (at !== -1 && (!best || at < best.index || (at === best.index && term.length > best.length))) {
        best = { index: at, length: term.length };
      }
    });

    if (!best) {
      var head = source.slice(0, maxLen);
      return {
        prefix: '',
        suffix: source.length > maxLen ? '\u2026' : '',
        segments: [{ text: head, highlighted: false }]
      };
    }

    var start = Math.max(0, best.index - radius);
    var end = Math.min(source.length, best.index + best.length + radius);
    if (end - start > maxLen) {
      start = Math.max(0, Math.min(start + Math.floor((end - start - maxLen) / 2), best.index));
      end = start + maxLen;
      if (end > source.length) {
        end = source.length;
        start = Math.max(0, end - maxLen);
      }
      if (best.index + best.length > end) {
        end = Math.min(source.length, best.index + best.length);
        start = Math.max(0, end - maxLen);
      }
    }

    var byLength = termList.slice().sort(function (a, b) { return b.length - a.length; });
    var segments = [];
    var plain = '';
    var position = start;
    while (position < end) {
      var matched = null;
      for (var i = 0; i < byLength.length; i++) {
        var term = byLength[i];
        if (position + term.length <= end && loweredText.substr(position, term.length) === term) {
          matched = term;
          break;
        }
      }
      if (matched) {
        if (plain) {
          segments.push({ text: plain, highlighted: false });
          plain = '';
        }
        segments.push({ text: source.slice(position, position + matched.length), highlighted: true });
        position += matched.length;
      } else {
        plain += source.charAt(position);
        position++;
      }
    }
    if (plain) {
      segments.push({ text: plain, highlighted: false });
    }
    if (!segments.length) {
      segments.push({ text: '', highlighted: false });
    }

    return {
      prefix: start > 0 ? '\u2026' : '',
      suffix: end < source.length ? '\u2026' : '',
      segments: segments
    };
  }

  function suggestionFor(index, query) {
    if (!index || typeof index.autoSuggest !== 'function') {
      return '';
    }
    var words = String(query === null || query === undefined ? '' : query).trim().split(/\s+/).filter(Boolean);
    if (!words.length) {
      return '';
    }
    var lastWord = words[words.length - 1].toLowerCase();
    var suggestions;
    try {
      suggestions = index.autoSuggest(lastWord);
    } catch (e) {
      return '';
    }
    var suggestion = suggestions && suggestions[0] && typeof suggestions[0].suggestion === 'string'
      ? suggestions[0].suggestion
      : '';
    return suggestion.toLowerCase().startsWith(lastWord) ? suggestion : '';
  }

  var api = {
    normalizeDocs: normalizeDocs,
    createIndex: createIndex,
    searchAll: searchAll,
    searchResults: searchResults,
    excerptSegments: excerptSegments,
    suggestionFor: suggestionFor,
    SEARCH_OPTIONS: SEARCH_OPTIONS,
    SEARCH_QUERY_OPTS: SEARCH_QUERY_OPTS,
    RESULT_LIMIT: RESULT_LIMIT
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.WSO2SearchQuery = api;

  if (typeof document === 'undefined') {
    return;
  }

  var translationsCache = null;
  var sharedState = { ms: null, siteRoot: null, promise: null };
  var globalShortcutBound = false;

  function getTranslation(key, fallback) {
    if (translationsCache === null) {
      translationsCache = {};
      try {
        var configElement = document.getElementById('__config');
        if (configElement) {
          var config = JSON.parse(configElement.textContent);
          if (config && config.translations) {
            translationsCache = config.translations;
          }
        }
      } catch (e) {
        translationsCache = {};
      }
    }
    var value = translationsCache[key];
    return typeof value === 'string' && value ? value : fallback;
  }

  function searchToggle() {
    return document.getElementById('__search');
  }

  function setSearchOpen(open) {
    var toggle = searchToggle();
    if (toggle) {
      toggle.checked = !!open;
    }
  }

  function removeQueryParam() {
    try {
      var url = new URL(window.location.href);
      if (url.searchParams.has('q')) {
        url.searchParams.delete('q');
        window.history.replaceState(window.history.state, '', url.href);
      }
    } catch (e) {
      // history.replaceState can throw in sandboxed contexts.
    }
  }

  function loadIndex(root) {
    if (sharedState.ms) {
      return Promise.resolve(sharedState);
    }
    if (sharedState.promise) {
      return sharedState.promise;
    }
    var MiniSearchCtor = global.MiniSearch;
    var indexUrl = root.getAttribute('data-search-index-url');
    var promise = Promise.resolve().then(function () {
      if (typeof MiniSearchCtor !== 'function') {
        throw new Error('MiniSearch is not available');
      }
      if (!indexUrl) {
        throw new Error('Search index URL is missing');
      }
      var indexAbs = new URL(indexUrl, document.baseURI);
      var siteRoot = new URL('../', indexAbs);
      return fetch(indexAbs.href, { credentials: 'same-origin' }).then(function (response) {
        if (!response.ok) {
          throw new Error('Search index request failed with status ' + response.status);
        }
        return response.json();
      }).then(function (rawIndex) {
        var docs = normalizeDocs(rawIndex);
        var index = new MiniSearchCtor(copySearchOptions());
        function addChunk(start) {
          index.addAll(docs.slice(start, start + 500));
          if (start + 500 < docs.length) {
            return new Promise(function (resolve) { setTimeout(resolve, 0); })
              .then(function () { return addChunk(start + 500); });
          }
          sharedState.ms = index;
          sharedState.siteRoot = siteRoot;
          return sharedState;
        }
        return addChunk(0);
      });
    }).catch(function (error) {
      sharedState.promise = null;
      sharedState.ms = null;
      sharedState.siteRoot = null;
      throw error;
    });
    sharedState.promise = promise;
    return promise;
  }

  function initSearchRoot(root) {
    var form = root.querySelector('.md-search__form');
    var input = root.querySelector('.md-search__input');
    var meta = root.querySelector('.md-search-result__meta');
    var list = root.querySelector('.md-search-result__list');
    var suggest = root.querySelector('.md-search__suggest');
    var share = root.querySelector('[data-clipboard-text]');
    if (!form || !input || !meta || !list) {
      return;
    }

    function setMeta(text) {
      meta.textContent = text;
    }

    function clearList() {
      list.textContent = '';
    }

    function placeholderText() {
      return getTranslation('search.result.placeholder', 'Type to start searching');
    }

    function showPlaceholder() {
      clearList();
      setMeta(placeholderText());
    }

    function showFailure() {
      clearList();
      if (suggest) {
        suggest.textContent = '';
      }
      setMeta('Search unavailable. Please try again.');
    }

    function updateShare(query) {
      if (!share) {
        return;
      }
      try {
        var url = new URL(window.location.href);
        url.hash = '';
        var encoded = String(query || '').replace(/\s+/g, '+').replace(/&/g, '%26').replace(/=/g, '%3D');
        url.search = encoded ? 'q=' + encoded : '';
        share.href = url.href;
        share.setAttribute('data-clipboard-text', url.href);
      } catch (e) {
      }
    }

    function updateSuggest() {
      if (!suggest) {
        return;
      }
      if (!input.value.trim() || !sharedState.ms) {
        suggest.textContent = '';
        return;
      }
      var suggestion = suggestionFor(sharedState.ms, input.value);
      if (!suggestion) {
        suggest.textContent = '';
        return;
      }
      var words = input.value.trim().split(/\s+/).filter(Boolean);
      suggest.textContent = words.slice(0, -1).concat([suggestion]).join(' ').replace(/ /g, '\u00a0');
    }

    function renderResults(state) {
      var query = input.value.trim();
      clearList();
      if (!query) {
        setMeta(placeholderText());
        return;
      }
      var results = searchResults(state.ms, query);
      if (!results.length) {
        setMeta(getTranslation('search.result.none', 'No matching documents'));
        updateSuggest();
        return;
      }
      results.forEach(function (result) {
        var item = document.createElement('li');
        item.className = 'md-search-result__item';
        var link = document.createElement('a');
        link.className = 'md-search-result__link';
        try {
          link.href = new URL(result.location, state.siteRoot).href;
        } catch (e) {
          link.href = result.location;
        }
        var article = document.createElement('article');
        article.className = 'md-search-result__article md-typeset';
        var heading = document.createElement('h2');
        heading.textContent = result.title || result.location;
        var paragraph = document.createElement('p');
        var excerpt = excerptSegments(result.text, result.terms && result.terms.length ? result.terms : result.queryTerms);
        if (excerpt.prefix) {
          paragraph.appendChild(document.createTextNode(excerpt.prefix));
        }
        excerpt.segments.forEach(function (segment) {
          if (segment.highlighted) {
            var mark = document.createElement('mark');
            mark.textContent = segment.text;
            paragraph.appendChild(mark);
          } else if (segment.text) {
            paragraph.appendChild(document.createTextNode(segment.text));
          }
        });
        if (excerpt.suffix) {
          paragraph.appendChild(document.createTextNode(excerpt.suffix));
        }
        article.appendChild(heading);
        article.appendChild(paragraph);
        link.appendChild(article);
        item.appendChild(link);
        list.appendChild(item);
      });
      var total = results.length;
      if (results.length === RESULT_LIMIT) {
        try {
          total = searchAll(state.ms, query).length;
        } catch (e) {
          total = results.length;
        }
      }
      if (total === 1) {
        setMeta(getTranslation('search.result.one', '1 matching document'));
      } else {
        setMeta(getTranslation('search.result.other', '# matching documents').replace('#', String(total)));
      }
      updateSuggest();
    }

    function runSearch() {
      updateShare(input.value);
      if (!input.value.trim()) {
        clearList();
        setMeta(placeholderText());
        if (suggest) {
          suggest.textContent = '';
        }
        return;
      }
      if (!sharedState.ms) {
        setMeta(getTranslation('search.result.initializer', 'Initializing search'));
      }
      loadIndex(root).then(function (state) {
        renderResults(state);
      }, function () {
        showFailure();
      });
    }

    function loadAndRender() {
      loadIndex(root).then(function (state) {
        if (input.value.trim()) {
          renderResults(state);
        } else {
          showPlaceholder();
        }
      }, function () {
        showFailure();
      });
    }

    function submitFirstResult() {
      var first = list.querySelector('a.md-search-result__link');
      if (first) {
        first.click();
      }
    }

    function closeSearch(blur) {
      setSearchOpen(false);
      removeQueryParam();
      if (blur) {
        input.blur();
      }
    }

    function cycleFocus(direction) {
      var items = [input].concat(Array.prototype.slice.call(list.querySelectorAll('a.md-search-result__link')));
      var current = items.indexOf(document.activeElement);
      if (current === -1) {
        current = 0;
      }
      var next = items[(current + items.length + direction) % items.length];
      if (next) {
        next.focus();
      }
    }

    function handleNavigationKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch(true);
      } else if (event.key === 'Tab') {
        closeSearch(false);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        cycleFocus(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        cycleFocus(-1);
      }
    }

    function acceptSuggestion(event) {
      if (!suggest || !suggest.textContent) {
        return false;
      }
      if (input.selectionStart !== input.value.length) {
        return false;
      }
      event.preventDefault();
      input.value = suggest.textContent.replace(/\u00a0/g, ' ');
      try {
        input.setSelectionRange(input.value.length, input.value.length);
      } catch (e) {
        // Selection APIs are best-effort in some embedded views.
      }
      runSearch();
      return true;
    }

    input.addEventListener('focus', function () {
      setSearchOpen(true);
      if (input.value.trim()) {
        runSearch();
      } else {
        loadAndRender();
      }
    });
    input.addEventListener('input', runSearch);
    input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' && acceptSuggestion(event)) {
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        submitFirstResult();
        return;
      }
      handleNavigationKey(event);
    });
    list.addEventListener('keydown', handleNavigationKey);
    list.addEventListener('click', function (event) {
      var target = event.target;
      var link = target && typeof target.closest === 'function'
        ? target.closest('a.md-search-result__link')
        : null;
      if (link) {
        setSearchOpen(false);
      }
    });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submitFirstResult();
    });
    form.addEventListener('reset', function () {
      setTimeout(function () {
        input.value = '';
        clearList();
        setMeta(placeholderText());
        if (suggest) {
          suggest.textContent = '';
        }
        updateShare('');
        input.focus();
      }, 0);
    });
    if (share) {
      share.addEventListener('click', function (event) {
        event.preventDefault();
      });
    }
    root.addEventListener('click', function (event) {
      var target = event.target;
      if (target && typeof target.closest === 'function' && target.closest('a.md-search-result__link')) {
        return;
      }
      var toggle = searchToggle();
      var wasOpen = toggle ? toggle.checked : false;
      loadIndex(root).then(function (state) {
        if (input.value.trim()) {
          renderResults(state);
        }
      }, function () {
        showFailure();
      });
      if (!wasOpen) {
        setTimeout(function () {
          setSearchOpen(true);
          input.focus();
        }, 0);
      }
    });
    var toggleEl = searchToggle();
    if (toggleEl && toggleEl.addEventListener) {
      toggleEl.addEventListener('change', function () {
        if (toggleEl.checked) {
          input.focus();
        }
      });
    }

    if (!globalShortcutBound) {
      globalShortcutBound = true;
      document.addEventListener('keydown', function (event) {
        if (event.metaKey || event.ctrlKey || event.altKey) {
          return;
        }
        if (event.key !== 'f' && event.key !== 's' && event.key !== '/') {
          return;
        }
        var target = event.target;
        if (target) {
          var tag = target.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
            return;
          }
        }
        event.preventDefault();
        setSearchOpen(true);
        loadAndRender();
        input.focus();
        if (typeof input.select === 'function') {
          input.select();
        }
      });
    }

    var initialQuery = '';
    try {
      initialQuery = new URL(window.location.href).searchParams.get('q') || '';
    } catch (e) {
      initialQuery = '';
    }
    if (initialQuery) {
      input.value = initialQuery;
      setSearchOpen(true);
      updateShare(initialQuery);
      loadAndRender();
    }
  }

  function initSearch() {
    var roots = document.querySelectorAll('.md-search[data-search-index-url]');
    for (var i = 0; i < roots.length; i++) {
      initSearchRoot(roots[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearch);
  } else {
    initSearch();
  }
})(typeof window !== 'undefined' ? window : globalThis);
