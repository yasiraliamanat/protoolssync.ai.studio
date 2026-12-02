import { TOOL_CATEGORIES, TOOLS_CATALOG, type ToolCategoryId } from './data/toolsCatalog';
import {
  getCurrentLanguage,
  getInitialLanguage,
  initGoogleTranslateWidget,
  setCurrentLanguage,
  SUPPORTED_LANGUAGES,
  t,
  type LangCode,
} from './i18n/translations';
import { escapeHtml, getToolIconSvg, hydrateAdSlots, renderAdSlot } from './utils/helpers';
import { renderToolWorkspace } from './views/toolWorkspace';
import { renderBlogArticle, renderBlogList, renderStaticPage } from './views/infoPages';

let activeCategory: ToolCategoryId = 'all';
let searchQuery = '';

export function initProToolsSyncApp(): void {
  setCurrentLanguage(getInitialLanguage());
  initGoogleTranslateWidget();

  window.addEventListener('hashchange', () => {
    renderApp();
    window.scrollTo({ top: 0, behavior: 'auto' });
  });

  renderApp();
}

function parseRoute(): {
  view: 'home' | 'tool' | 'blog' | 'blog-post' | 'about' | 'contact' | 'privacy' | 'terms' | 'disclaimer' | 'cookies';
  param?: string;
} {
  const hash = (window.location.hash || '#home').replace(/^#/, '');
  if (!hash || hash === 'home' || hash === 'tools') return { view: 'home' };
  if (hash.startsWith('tool/')) return { view: 'tool', param: hash.slice(5) };
  if (hash === 'blog') return { view: 'blog' };
  if (hash.startsWith('blog/')) return { view: 'blog-post', param: hash.slice(5) };
  if (hash === 'about') return { view: 'about' };
  if (hash === 'contact') return { view: 'contact' };
  if (hash === 'privacy') return { view: 'privacy' };
  if (hash === 'terms') return { view: 'terms' };
  if (hash === 'disclaimer') return { view: 'disclaimer' };
  if (hash === 'cookies') return { view: 'cookies' };
  return { view: 'home' };
}

function renderApp(): void {
  const root = document.getElementById('root');
  if (!root) return;

  const route = parseRoute();
  const curLang = getCurrentLanguage();
  const popularTools = TOOLS_CATALOG.filter((tool) => tool.popular).slice(0, 8);
  const consentGiven = localStorage.getItem('pts_cookie_consent');

  root.innerHTML = `
    <div class="min-h-screen flex flex-col bg-black text-white">
      <!-- 3-Zone Top Bar -->
      <header class="sticky top-0 z-40 bg-black/95 backdrop-blur border-b border-neutral-800">
        <div class="max-w-[1200px] mx-auto px-4 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a href="#home" class="text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            ProTools<span class="text-blue-500">Sync</span>
          </a>

          <nav class="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-300">
            <a href="#home" class="hover:text-white transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('nav_tools'))}</a>
            <a href="#blog" class="hover:text-white transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('nav_blog'))}</a>
            <a href="#about" class="hover:text-white transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('nav_about'))}</a>
            <a href="#contact" class="hover:text-white transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('nav_contact'))}</a>
          </nav>

          <div class="flex items-center gap-2 shrink-0">
            <label for="pts-lang-select" class="sr-only">${escapeHtml(t('lang_label'))}</label>
            <select id="pts-lang-select" aria-label="${escapeHtml(t('lang_label'))}" class="px-3 py-2 text-xs font-medium bg-[#0b0b10] border border-neutral-700 hover:border-blue-500 text-white rounded-lg cursor-pointer whitespace-nowrap shrink-0">
              ${SUPPORTED_LANGUAGES.map(
                (l) =>
                  `<option value="${l.code}" ${l.code === curLang ? 'selected' : ''}>${escapeHtml(l.nativeName)} (${escapeHtml(l.label)})</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="md:hidden border-t border-neutral-900 px-4 py-2 flex items-center justify-around text-xs font-medium text-neutral-300">
          <a href="#home" class="hover:text-white whitespace-nowrap">${escapeHtml(t('nav_tools'))}</a>
          <a href="#blog" class="hover:text-white whitespace-nowrap">${escapeHtml(t('nav_blog'))}</a>
          <a href="#about" class="hover:text-white whitespace-nowrap">${escapeHtml(t('nav_about'))}</a>
          <a href="#contact" class="hover:text-white whitespace-nowrap">${escapeHtml(t('nav_contact'))}</a>
        </div>
      </header>

      <!-- Top Leaderboard Ad (728x90) on every page -->
      <div class="max-w-[1200px] w-full mx-auto px-4 pt-2">
        ${renderAdSlot('leaderboard')}
      </div>

      <!-- Main + Sidebar Grid -->
      <div class="max-w-[1200px] w-full mx-auto px-4 py-4 flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_316px] gap-6 items-start">
        <main id="pts-main" class="min-w-0"></main>

        <aside class="space-y-5 lg:sticky lg:top-20">
          ${renderAdSlot('sidebar')}

          <div class="bg-[#0a0a0e] border border-neutral-800 rounded-xl p-4">
            <h2 class="text-sm font-semibold text-white mb-3 pb-2 border-b border-neutral-800">${escapeHtml(t('popular_heading'))}</h2>
            <ul class="space-y-2 text-xs">
              ${popularTools
                .map(
                  (pt) => `
                <li>
                  <a href="#tool/${pt.slug}" class="flex items-center justify-between gap-2 py-1 text-neutral-300 hover:text-blue-400 transition-colors">
                    <span class="truncate">${escapeHtml(t(`tool_${pt.slug}_name`))}</span>
                    <span aria-hidden="true" class="text-neutral-600">→</span>
                  </a>
                </li>`
                )
                .join('')}
            </ul>
          </div>

          <div class="bg-[#0a0a0e] border border-neutral-800 rounded-xl p-4">
            <h2 class="text-sm font-semibold text-white mb-3 pb-2 border-b border-neutral-800">${escapeHtml(t('categories_heading'))}</h2>
            <div class="space-y-1.5 text-xs">
              ${TOOL_CATEGORIES.filter((c) => c.id !== 'all')
                .map((c) => {
                  const count = TOOLS_CATALOG.filter((x) => x.category === c.id).length;
                  return `<button type="button" data-side-cat="${c.id}" class="side-cat-btn w-full flex items-center justify-between py-1.5 px-2 rounded hover:bg-neutral-900 text-neutral-300 hover:text-white text-left">
                    <span>${escapeHtml(t(c.i18nKey))}</span>
                    <span class="text-neutral-500 tabular-nums">${count}</span>
                  </button>`;
                })
                .join('')}
            </div>
          </div>
        </aside>
      </div>

      <!-- Bottom Banner Ad on every page -->
      <div class="max-w-[1200px] w-full mx-auto px-4 pb-2">
        ${renderAdSlot('bottom')}
      </div>

      <!-- Footer -->
      <footer class="border-t border-neutral-800 bg-[#050507] mt-6">
        <div class="max-w-[1200px] mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div>
            <div class="text-base font-bold text-white mb-2">ProTools<span class="text-blue-500">Sync</span></div>
            <p class="text-neutral-400 leading-relaxed">${escapeHtml(t('brand_tagline'))}</p>
            <p class="text-neutral-500 mt-2">protoolssync.com</p>
          </div>
          <div>
            <div class="font-semibold text-white mb-2">${escapeHtml(t('footer_company'))}</div>
            <ul class="space-y-1.5 text-neutral-400">
              <li><a href="#about" class="hover:text-white">${escapeHtml(t('page_about'))}</a></li>
              <li><a href="#contact" class="hover:text-white">${escapeHtml(t('page_contact'))}</a></li>
              <li><a href="#blog" class="hover:text-white">${escapeHtml(t('nav_blog'))}</a></li>
            </ul>
          </div>
          <div>
            <div class="font-semibold text-white mb-2">${escapeHtml(t('footer_legal'))}</div>
            <ul class="space-y-1.5 text-neutral-400">
              <li><a href="#privacy" class="hover:text-white">${escapeHtml(t('page_privacy'))}</a></li>
              <li><a href="#terms" class="hover:text-white">${escapeHtml(t('page_terms'))}</a></li>
              <li><a href="#disclaimer" class="hover:text-white">${escapeHtml(t('page_disclaimer'))}</a></li>
              <li><a href="#cookies" class="hover:text-white">${escapeHtml(t('page_cookies'))}</a></li>
            </ul>
          </div>
          <div>
            <div class="font-semibold text-white mb-2">${escapeHtml(t('footer_popular'))}</div>
            <ul class="space-y-1.5 text-neutral-400">
              <li><a href="#tool/word-counter" class="hover:text-white">${escapeHtml(t('tool_word-counter_name'))}</a></li>
              <li><a href="#tool/image-compressor" class="hover:text-white">${escapeHtml(t('tool_image-compressor_name'))}</a></li>
              <li><a href="#tool/pdf-merge" class="hover:text-white">${escapeHtml(t('tool_pdf-merge_name'))}</a></li>
              <li><a href="/sitemap.xml" class="hover:text-white">Sitemap.xml</a> · <a href="/robots.txt" class="hover:text-white">Robots.txt</a></li>
            </ul>
          </div>
        </div>
        <div class="border-t border-neutral-900 py-4 px-4 text-center text-xs text-neutral-500">
          © 2026 ProToolsSync (protoolssync.com). All rights reserved.
        </div>
      </footer>

      ${
        !consentGiven
          ? `<div id="pts-cookie-bar" class="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-50 bg-[#0d0d12] border border-neutral-700 rounded-xl p-4 shadow-xl">
              <p class="text-xs text-neutral-300 leading-relaxed mb-3">${escapeHtml(t('cookie_text'))}</p>
              <div class="flex flex-wrap gap-2">
                <button type="button" id="cookie-accept" class="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('cookie_accept'))}</button>
                <button type="button" id="cookie-decline" class="px-3.5 py-1.5 text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('cookie_decline'))}</button>
              </div>
            </div>`
          : ''
      }
    </div>
  `;

  // Wire header language selector
  const langSelect = root.querySelector('#pts-lang-select') as HTMLSelectElement;
  langSelect.addEventListener('change', () => {
    setCurrentLanguage(langSelect.value as LangCode);
    renderApp();
  });

  // Wire sidebar category buttons
  root.querySelectorAll('.side-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = (btn as HTMLElement).dataset.sideCat as ToolCategoryId;
      if (parseRoute().view !== 'home') {
        window.location.hash = '#home';
      } else {
        renderHome(root.querySelector('#pts-main') as HTMLElement);
      }
    });
  });

  // Wire cookie bar
  const cookieAccept = root.querySelector('#cookie-accept');
  const cookieDecline = root.querySelector('#cookie-decline');
  if (cookieAccept && cookieDecline) {
    const closeBar = (val: string) => {
      localStorage.setItem('pts_cookie_consent', val);
      root.querySelector('#pts-cookie-bar')?.remove();
    };
    cookieAccept.addEventListener('click', () => closeBar('all'));
    cookieDecline.addEventListener('click', () => closeBar('essential'));
  }

  // Render active route inside #pts-main
  const main = root.querySelector('#pts-main') as HTMLElement;
  switch (route.view) {
    case 'home':
      renderHome(main);
      break;
    case 'tool':
      renderToolWorkspace(main, route.param || 'word-counter');
      break;
    case 'blog':
      renderBlogList(main);
      break;
    case 'blog-post':
      renderBlogArticle(main, route.param || '');
      break;
    case 'about':
    case 'contact':
    case 'privacy':
    case 'terms':
    case 'disclaimer':
    case 'cookies':
      renderStaticPage(main, route.view);
      break;
  }

  hydrateAdSlots(root);
}

function renderHome(main: HTMLElement): void {
  const popular = TOOLS_CATALOG.filter((tool) => tool.popular);

  main.innerHTML = `
    <!-- Hero + Search Bar -->
    <section class="bg-[#0a0a0e] border border-neutral-800 rounded-xl p-6 sm:p-8 mb-6">
      <h1 class="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-3">${escapeHtml(t('hero_title'))}</h1>
      <p class="text-sm sm:text-base text-neutral-300 max-w-2xl mb-5 leading-relaxed">${escapeHtml(t('hero_subtitle'))}</p>
      <form id="pts-search-form" class="flex flex-col sm:flex-row gap-2.5">
        <input id="pts-search-input" type="search" value="${escapeHtml(searchQuery)}" placeholder="${escapeHtml(t('search_placeholder'))}" class="flex-1 px-4 py-3 bg-black border border-neutral-700 focus:border-blue-500 rounded-lg text-sm text-white placeholder-neutral-500" />
        <button type="submit" class="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('search_btn'))}</button>
      </form>
    </section>

    <!-- Category Filter Tabs -->
    <section class="mb-6">
      <div class="flex flex-wrap items-center gap-2 p-1.5 bg-[#0a0a0e] border border-neutral-800 rounded-xl">
        ${TOOL_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeCategory;
          return `<button type="button" data-cat="${cat.id}" class="cat-tab px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            isActive ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white hover:bg-neutral-900'
          }">${escapeHtml(t(cat.i18nKey))}</button>`;
        }).join('')}
      </div>
    </section>

    <!-- Popular Tools (shown when viewing All and no search active) -->
    <section id="pts-popular-section" class="mb-8 ${searchQuery || activeCategory !== 'all' ? 'hidden' : ''}">
      <h2 class="text-lg font-bold text-white mb-3">${escapeHtml(t('popular_heading'))}</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
        ${popular.map((tool) => toolCardHtml(tool)).join('')}
      </div>
    </section>

    <!-- All Filtered Tools -->
    <section>
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-lg font-bold text-white">${escapeHtml(t('all_tools_heading'))}</h2>
        <span id="pts-tool-count" class="text-xs text-neutral-400 tabular-nums"></span>
      </div>
      <div id="pts-tools-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5"></div>
    </section>

    ${renderAdSlot('inarticle')}
  `;

  const searchInp = main.querySelector('#pts-search-input') as HTMLInputElement;
  const grid = main.querySelector('#pts-tools-grid') as HTMLElement;
  const countEl = main.querySelector('#pts-tool-count') as HTMLElement;
  const popSection = main.querySelector('#pts-popular-section') as HTMLElement;

  const updateGrid = () => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = TOOLS_CATALOG.filter((tool) => {
      const catOk = activeCategory === 'all' || tool.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      const name = t(`tool_${tool.slug}_name`).toLowerCase();
      const desc = t(`tool_${tool.slug}_desc`).toLowerCase();
      return name.includes(q) || desc.includes(q) || tool.slug.includes(q);
    });

    if (q || activeCategory !== 'all') popSection.classList.add('hidden');
    else popSection.classList.remove('hidden');

    countEl.textContent = `${filtered.length} / ${TOOLS_CATALOG.length}`;
    grid.innerHTML = filtered.length
      ? filtered.map((tool) => toolCardHtml(tool)).join('')
      : `<div class="sm:col-span-2 xl:col-span-3 p-6 bg-[#0a0a0e] border border-neutral-800 rounded-xl text-sm text-neutral-400">${escapeHtml(t('no_results'))}</div>`;
  };

  searchInp.addEventListener('input', () => {
    searchQuery = searchInp.value;
    updateGrid();
  });
  main.querySelector('#pts-search-form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    searchQuery = searchInp.value;
    updateGrid();
  });

  main.querySelectorAll('.cat-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = (btn as HTMLElement).dataset.cat as ToolCategoryId;
      main.querySelectorAll('.cat-tab').forEach((b) => {
        const active = (b as HTMLElement).dataset.cat === activeCategory;
        b.className = `cat-tab px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
          active ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white hover:bg-neutral-900'
        }`;
      });
      updateGrid();
    });
  });

  updateGrid();
  hydrateAdSlots(main);
}

function toolCardHtml(tool: (typeof TOOLS_CATALOG)[number]): string {
  const name = t(`tool_${tool.slug}_name`);
  const desc = t(`tool_${tool.slug}_desc`);
  const catLabel = t(`cat_${tool.category}`);
  return `
    <a href="#tool/${tool.slug}" class="group block p-4 bg-[#0a0a0e] border border-neutral-800 hover:border-blue-500 rounded-xl transition-colors">
      <div class="flex items-start justify-between gap-2 mb-2">
        <div class="flex items-center gap-2.5 min-w-0">
          ${getToolIconSvg(tool.icon)}
          <h3 class="text-sm font-semibold text-white group-hover:text-blue-400 truncate">${escapeHtml(name)}</h3>
        </div>
      </div>
      <p class="text-xs text-neutral-400 leading-relaxed mb-3 line-clamp-2">${escapeHtml(desc)}</p>
      <div class="flex items-center justify-between text-xs pt-2 border-t border-neutral-900">
        <span class="text-neutral-500 truncate">${escapeHtml(catLabel)}</span>
        <span class="text-blue-400 font-semibold whitespace-nowrap shrink-0">${escapeHtml(t('open_tool'))} →</span>
      </div>
    </a>
  `;
}
