import { BLOG_ARTICLES } from '../data/blogAndPages';
import { t } from '../i18n/translations';
import { escapeHtml, renderAdSlot } from '../utils/helpers';

export function renderBlogList(container: HTMLElement): void {
  container.innerHTML = `
    <div class="mb-5 flex items-center justify-between">
      <a href="#home" class="text-sm text-blue-400 hover:text-blue-300">← ${escapeHtml(t('back_home'))}</a>
      <span class="text-xs text-neutral-400">10 Editorial Guides</span>
    </div>
    <h1 class="text-2xl sm:text-3xl font-bold text-white mb-2">${escapeHtml(t('page_blog'))}</h1>
    <p class="text-sm text-neutral-300 mb-6">Practical tutorials on SEO, image optimization, PDF productivity, and fast web workflows.</p>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      ${BLOG_ARTICLES.map(
        (art, idx) => `
        <article class="bg-[#0a0a0e] border border-neutral-800 rounded-xl overflow-hidden flex flex-col">
          ${
            art.image
              ? `<img src="${art.image}" loading="lazy" decoding="lazy" referrerpolicy="no-referrer" alt="${escapeHtml(art.title)}" class="w-full h-44 object-cover border-b border-neutral-800" />`
              : `<div class="w-full h-32 bg-gradient-to-br from-neutral-900 via-[#0a1326] to-black border-b border-neutral-800 flex items-end p-4"><span class="text-xs font-semibold text-blue-400">0${idx + 1} · ${escapeHtml(art.category)}</span></div>`
          }
          <div class="p-5 flex-1 flex flex-col">
            <div class="text-xs text-neutral-400 mb-1.5">${escapeHtml(art.category)} · ${escapeHtml(art.date)} · ${escapeHtml(art.readTime)}</div>
            <h2 class="text-lg font-semibold text-white mb-2 leading-snug">${escapeHtml(art.title)}</h2>
            <p class="text-sm text-neutral-300 flex-1 mb-4">${escapeHtml(art.excerpt)}</p>
            <a href="#blog/${art.slug}" class="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg self-start">${escapeHtml(t('read_article'))}</a>
          </div>
        </article>`
      ).join('')}
    </div>
    ${renderAdSlot('inarticle')}
  `;
}

export function renderBlogArticle(container: HTMLElement, slug: string): void {
  const art = BLOG_ARTICLES.find((a) => a.slug === slug);
  if (!art) {
    renderBlogList(container);
    return;
  }

  container.innerHTML = `
    <div class="mb-5">
      <a href="#blog" class="text-sm text-blue-400 hover:text-blue-300">← ${escapeHtml(t('back_blog'))}</a>
    </div>
    <article class="bg-[#0a0a0e] border border-neutral-800 rounded-xl overflow-hidden">
      ${
        art.image
          ? `<img src="${art.image}" loading="lazy" decoding="lazy" referrerpolicy="no-referrer" alt="${escapeHtml(art.title)}" class="w-full max-h-80 object-cover border-b border-neutral-800" />`
          : ''
      }
      <div class="p-6 sm:p-8">
        <div class="text-xs text-neutral-400 mb-2">${escapeHtml(art.category)} · ${escapeHtml(art.date)} · ${escapeHtml(art.readTime)}</div>
        <h1 class="text-2xl sm:text-3xl font-bold text-white mb-5">${escapeHtml(art.title)}</h1>
        <div class="space-y-4 text-sm sm:text-base text-neutral-200 leading-relaxed">
          ${art.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>
      </div>
    </article>
    ${renderAdSlot('inarticle')}
  `;
}

export function renderStaticPage(
  container: HTMLElement,
  page: 'about' | 'contact' | 'privacy' | 'terms' | 'disclaimer' | 'cookies'
): void {
  if (page === 'contact') {
    container.innerHTML = `
      <div class="mb-4"><a href="#home" class="text-sm text-blue-400 hover:text-blue-300">← ${escapeHtml(t('back_home'))}</a></div>
      <section class="bg-[#0a0a0e] border border-neutral-800 rounded-xl p-6 sm:p-8">
        <h1 class="text-2xl sm:text-3xl font-bold text-white mb-2">${escapeHtml(t('page_contact'))}</h1>
        <p class="text-sm text-neutral-300 mb-6">Have feedback, tool requests, or partnership inquiries for ProToolsSync (protoolssync.com)? Send us a message below.</p>
        <form id="pts-contact-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs text-neutral-400 mb-1">${escapeHtml(t('contact_name'))}</label>
              <input id="cf-name" required type="text" class="w-full p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs text-neutral-400 mb-1">${escapeHtml(t('contact_email'))}</label>
              <input id="cf-email" required type="email" class="w-full p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs text-neutral-400 mb-1">${escapeHtml(t('contact_subject'))}</label>
            <input id="cf-subject" required type="text" class="w-full p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs text-neutral-400 mb-1">${escapeHtml(t('contact_message'))}</label>
            <textarea id="cf-msg" required rows="5" class="w-full p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white"></textarea>
          </div>
          <button type="submit" class="px-5 py-2.5 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('contact_send'))}</button>
          <div id="cf-status" class="hidden p-3.5 bg-emerald-950/50 border border-emerald-800 rounded-lg text-sm text-emerald-300"></div>
        </form>
        <div class="mt-6 pt-5 border-t border-neutral-800 text-xs text-neutral-400">
          Direct support email: <span class="text-white">support@protoolssync.com</span> · Domain: <span class="text-white">https://protoolssync.com</span>
        </div>
      </section>
      ${renderAdSlot('inarticle')}
    `;

    const form = container.querySelector('#pts-contact-form') as HTMLFormElement;
    const status = container.querySelector('#cf-status') as HTMLElement;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (container.querySelector('#cf-name') as HTMLInputElement).value.trim();
      const email = (container.querySelector('#cf-email') as HTMLInputElement).value.trim();
      const subject = (container.querySelector('#cf-subject') as HTMLInputElement).value.trim();
      const message = (container.querySelector('#cf-msg') as HTMLTextAreaElement).value.trim();
      const stored = JSON.parse(localStorage.getItem('pts_contact_submissions') || '[]');
      stored.push({ name, email, subject, message, submittedAt: new Date().toISOString() });
      localStorage.setItem('pts_contact_submissions', JSON.stringify(stored));
      status.textContent = `${t('contact_success')} (Ref #PTS-${stored.length})`;
      status.classList.remove('hidden');
      form.reset();
    });
    return;
  }

  const contentMap: Record<Exclude<typeof page, 'contact'>, { title: string; sections: [string, string][] }> = {
    about: {
      title: t('page_about'),
      sections: [
        ['Our Mission', 'ProToolsSync (protoolssync.com) was created around one clear goal: All Tools, One Place — Sync Your Work. Instead of opening dozens of cluttered, slow websites for basic text, SEO, image, or PDF tasks, ProToolsSync unifies 38 fast utilities into a single dark-mode workspace.'],
        ['Speed & Privacy First', 'Every text counter, image compressor, design studio, and PDF utility runs directly inside your browser using native Web APIs and HTML5 Canvas. Your documents and images stay on your device.'],
        ['Global Accessibility', 'ProToolsSync supports 15 world languages with right-to-left (RTL) layout adaptation so creators, students, marketers, and developers worldwide can work comfortably.'],
      ],
    },
    privacy: {
      title: t('page_privacy'),
      sections: [
        ['Information We Process', 'At ProToolsSync (protoolssync.com), most tools execute locally in your browser without transmitting files to our servers. When you submit the Contact Us form, we collect your name, email address, and message solely to respond to your inquiry.'],
        ['Google AdSense & DoubleClick DART Cookies', 'Third-party vendors, including Google, use cookies to serve ads based on a user’s prior visits to ProToolsSync or other websites. Google’s use of advertising cookies enables it and its partners to serve ads to users based on their visit to our site and/or other sites on the Internet. Users may opt out of personalized advertising by visiting Google Ads Settings (https://www.google.com/settings/ads) or www.aboutads.info.'],
        ['GDPR & CCPA Data Rights', 'If you are a resident of the European Economic Area (EEA) or California, you have the right to access, correct, export, or request deletion of any personal data you have submitted, as well as the right to withdraw cookie consent at any time using our cookie preferences.'],
        ['Log Files & Analytics', 'Like standard web properties, our hosting infrastructure may log non-identifying metadata such as browser type, referring page, and timestamps for security and uptime diagnostics.'],
      ],
    },
    terms: {
      title: t('page_terms'),
      sections: [
        ['Acceptance of Terms', 'By accessing and using ProToolsSync (protoolssync.com), you agree to comply with these Terms & Conditions and all applicable local and international laws.'],
        ['Permitted Use', 'You may use our 38 online utilities for personal, educational, and commercial workflows. Automated scraping, denial-of-service attempts, or misuse of external URL checkers is prohibited.'],
        ['Intellectual Property', 'All tool outputs generated from your own text, images, and documents belong to you. The ProToolsSync brand, interface design, and original blog articles remain the property of ProToolsSync.'],
        ['Limitation of Liability', 'ProToolsSync tools are provided "as is" without warranties of any kind. Always retain backups of important PDFs and source files.'],
      ],
    },
    disclaimer: {
      title: t('page_disclaimer'),
      sections: [
        ['General Information', 'All SEO metrics, domain authority scores, AI content probability calculations, and plagiarism comparisons on ProToolsSync are provided for informational and educational guidance only.'],
        ['External Diagnostics & Video URLs', 'Domain lookup results rely on public RDAP or DNS-over-HTTPS responses when available, and fallback estimates when restricted by network policies. Users are responsible for respecting copyright and platform terms when handling third-party media links.'],
        ['Advertising Disclosure', 'ProToolsSync displays advertisements via Google AdSense to keep all 38 utilities free for everyone.'],
      ],
    },
    cookies: {
      title: t('page_cookies'),
      sections: [
        ['What Are Cookies?', 'Cookies and local storage keys are small files stored in your browser to remember your selected language, cookie consent choice, and improve advertising relevance.'],
        ['Types of Cookies Used', 'Essential Storage remembers your preferred language (15 languages) and consent state. Advertising Cookies (Google AdSense) help measure ad performance and deliver relevant non-intrusive ads.'],
        ['Managing Cookies', 'You can clear or disable cookies through your browser settings or select "Essential Only" in our consent bar at any time.'],
      ],
    },
  };

  const data = contentMap[page];
  container.innerHTML = `
    <div class="mb-4"><a href="#home" class="text-sm text-blue-400 hover:text-blue-300">← ${escapeHtml(t('back_home'))}</a></div>
    <article class="bg-[#0a0a0e] border border-neutral-800 rounded-xl p-6 sm:p-8">
      <h1 class="text-2xl sm:text-3xl font-bold text-white mb-2">${escapeHtml(data.title)}</h1>
      <div class="text-xs text-neutral-400 mb-6">Last updated: December 2026 · protoolssync.com</div>
      <div class="space-y-5">
        ${data.sections
          .map(
            ([heading, body]) => `
          <section>
            <h2 class="text-lg font-semibold text-white mb-1.5">${escapeHtml(heading)}</h2>
            <p class="text-sm text-neutral-300 leading-relaxed">${escapeHtml(body)}</p>
          </section>`
          )
          .join('')}
      </div>
    </article>
    ${renderAdSlot('inarticle')}
  `;
}
