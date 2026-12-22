/* ==========================================================================
   森日咖啡 SUNRISE CAFÉ — Interactive Frontend Script
   Features: Bilingual ZH/EN, Marquee, Mobile Nav, Menu Filter, News Modal,
             Gallery Lightbox, Contact Form Validation, Demo Visitor Counter,
             Scroll Reveal, Back-to-Top
   ========================================================================== */

(function () {
  'use strict';

  const LANG_KEY = 'sunrise_lang';
  const VISIT_KEY = 'sunrise_demo_visits';
  const SESSION_COUNTED_KEY = 'sunrise_demo_visit_counted';

  let currentLang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh';
  let activeMenuCat = 'all';
  let activeNewsCat = 'all';
  let activeGalleryCat = 'all';
  let activeNewsModalId = null;
  let lightboxIndex = 0;
  let currentLightboxItems = [];

  /* ---------- Utilities ---------- */
  function t(key) {
    const dict = window.SUNRISE_I18N && window.SUNRISE_I18N[currentLang];
    return (dict && dict[key] !== undefined) ? dict[key] : key;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategoryLabel(type, cat) {
    if (cat === 'all') {
      if (type === 'menu') return t('menu_all');
      if (type === 'news') return t('news_all');
      return t('gallery_all');
    }
    return t(`${type}_cat_${cat}`);
  }

  /* ---------- Active Navigation Link ---------- */
  function highlightActiveNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    const current = path === '' ? 'index.html' : path.toLowerCase();
    document.querySelectorAll('.nav-link, .nav-mobile-link').forEach((link) => {
      const href = (link.getAttribute('href') || '').split('?')[0].toLowerCase();
      if (href === current || (current === 'index.html' && href === 'index.html')) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  }

  /* ---------- Sticky Header & Back to Top ---------- */
  function initScrollControls() {
    const header = document.querySelector('.site-header');
    const backBtn = document.getElementById('backToTop');

    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (header) header.classList.toggle('scrolled', y > 20);
      if (backBtn) backBtn.classList.toggle('visible', y > 360);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backBtn) {
      backBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* ---------- Mobile Navigation Drawer ---------- */
  function initMobileMenu() {
    const toggleBtn = document.getElementById('menuToggle');
    const closeBtn = document.getElementById('mobileMenuClose');
    const drawer = document.getElementById('mobileMenu');
    const overlay = document.getElementById('mobileMenuOverlay');

    if (!toggleBtn || !drawer || !overlay) return;

    const openMenu = () => {
      drawer.classList.add('open');
      overlay.classList.add('open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
      drawer.classList.remove('open');
      overlay.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.contains('open');
      isOpen ? closeMenu() : openMenu();
    });

    if (closeBtn) closeBtn.addEventListener('click', closeMenu);
    overlay.addEventListener('click', closeMenu);

    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', closeMenu);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        closeMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 820 && drawer.classList.contains('open')) {
        closeMenu();
      }
    });
  }

  /* ---------- Scroll Reveal Observer ---------- */
  let revealObserver = null;
  function initScrollReveal() {
    const targets = document.querySelectorAll('.reveal');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
    }

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        revealObserver.observe(el);
      }
    });
  }

  /* ---------- Demo Visitor Counter (localStorage) ---------- */
  function initVisitorCounter() {
    const countEls = document.querySelectorAll('[data-visitor-count]');
    if (!countEls.length) return;

    let count = 0;
    try {
      const stored = parseInt(localStorage.getItem(VISIT_KEY), 10);
      count = Number.isFinite(stored) && stored > 0 ? stored : 0;

      // Count once per browser tab session so page navigation doesn't artificially multiply
      if (!sessionStorage.getItem(SESSION_COUNTED_KEY)) {
        count += 1;
        localStorage.setItem(VISIT_KEY, String(count));
        sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      }
    } catch (err) {
      count = 1;
    }

    const formatted = count.toLocaleString('en-US');
    countEls.forEach((el) => {
      el.textContent = formatted;
    });
  }

  /* ---------- Marquee Announcements ---------- */
  function renderMarquee() {
    const track = document.getElementById('marqueeTrack');
    if (!track || !window.SUNRISE_MARQUEE) return;

    const buildItems = () =>
      window.SUNRISE_MARQUEE.map((item) => {
        const text = escapeHtml(item[currentLang] || item.zh);
        const href = `news.html?id=${encodeURIComponent(item.newsId)}`;
        return `<a class="marquee-item" href="${href}"><span class="marquee-dot" aria-hidden="true"></span><span>${text}</span></a>`;
      }).join('');

    // Duplicate track content so the CSS translateX(-50%) loop is seamless
    track.innerHTML = buildItems() + buildItems();
  }

  /* ---------- Menu Card HTML Helper ---------- */
  function buildMenuCard(item, idx) {
    const name = escapeHtml(item.name[currentLang]);
    const desc = escapeHtml(item.desc[currentLang]);
    const catLabel = escapeHtml(getCategoryLabel('menu', item.category));
    const badgeHtml = item.badge
      ? `<span class="card-badge">${escapeHtml(item.badge[currentLang])}</span>`
      : '';
    const delay = (idx % 3) * 0.05;

    return `
      <article class="card menu-item-card" style="animation-delay:${delay}s">
        <div class="img-frame">
          <img src="${escapeHtml(item.image)}" alt="${name}" loading="lazy" width="960" height="720">
          ${badgeHtml}
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span>${catLabel}</span>
          </div>
          <h3 class="card-title">${name}</h3>
          <p class="card-text">${desc}</p>
          <div class="card-footer">
            <span class="price-tag">NT$ ${item.price}</span>
            <a class="card-link" href="contact.html">${escapeHtml(t('nav_contact'))} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </article>
    `;
  }

  /* ---------- Home Featured Menu ---------- */
  function renderHomeFeatured() {
    const grid = document.getElementById('featuredMenuGrid');
    if (!grid || !window.SUNRISE_MENU) return;

    const featured = window.SUNRISE_MENU.filter((m) => m.featured).slice(0, 4);
    // Display 3 balanced items for grid-3, or 4 if grid-2
    const items = grid.classList.contains('grid-3') ? featured.slice(0, 3) : featured;
    grid.innerHTML = items.map((item, idx) => buildMenuCard(item, idx)).join('');
  }

  /* ---------- Home Testimonials ---------- */
  function renderTestimonials() {
    const grid = document.getElementById('testimonialGrid');
    if (!grid || !window.SUNRISE_TESTIMONIALS) return;

    grid.innerHTML = window.SUNRISE_TESTIMONIALS.map((item) => `
      <article class="testimonial-card reveal is-visible">
        <div class="testimonial-stars" aria-label="5 stars">★★★★★</div>
        <blockquote class="testimonial-quote">${escapeHtml(item.quote[currentLang])}</blockquote>
        <div class="testimonial-author">
          <div class="testimonial-avatar" aria-hidden="true">${escapeHtml(item.avatar)}</div>
          <div>
            <div class="testimonial-name">${escapeHtml(item.name[currentLang])}</div>
            <div class="testimonial-role">${escapeHtml(item.role[currentLang])}</div>
          </div>
        </div>
      </article>
    `).join('');
  }

  /* ---------- Full Menu Page Filtering ---------- */
  function renderMenuPage() {
    const grid = document.getElementById('menuGrid');
    const countEl = document.getElementById('menuCount');
    if (!grid || !window.SUNRISE_MENU) return;

    const items = activeMenuCat === 'all'
      ? window.SUNRISE_MENU
      : window.SUNRISE_MENU.filter((m) => m.category === activeMenuCat);

    grid.innerHTML = items.map((item, idx) => buildMenuCard(item, idx)).join('');

    if (countEl) {
      countEl.textContent = t('menu_count_tpl').replace('{n}', String(items.length));
    }
  }

  function initMenuFilters() {
    const bar = document.getElementById('menuFilterTabs');
    if (!bar) return;

    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('cat');
    if (urlCat && bar.querySelector(`[data-cat="${urlCat}"]`)) {
      activeMenuCat = urlCat;
    }

    const syncButtons = () => {
      bar.querySelectorAll('.filter-tab').forEach((btn) => {
        const isActive = btn.dataset.cat === activeMenuCat;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    };

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-tab');
      if (!btn) return;
      activeMenuCat = btn.dataset.cat || 'all';
      syncButtons();
      renderMenuPage();
    });

    syncButtons();
  }

  /* ---------- News Cards & Modal ---------- */
  function buildNewsCard(article, idx) {
    const title = escapeHtml(article.title[currentLang]);
    const excerpt = escapeHtml(article.excerpt[currentLang]);
    const tag = escapeHtml(article.tag[currentLang]);
    const tagClass = article.category === 'seasonal' ? 'news-tag news-tag--seasonal' : 'news-tag';
    const delay = (idx % 3) * 0.05;

    return `
      <article class="card news-card menu-item-card" data-news-id="${escapeHtml(article.id)}" tabindex="0" role="button" aria-label="${title}" style="animation-delay:${delay}s">
        <div class="img-frame">
          <img src="${escapeHtml(article.image)}" alt="${title}" loading="lazy" width="960" height="720">
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="${tagClass}">${tag}</span>
            <time datetime="${escapeHtml(article.date)}">${escapeHtml(article.date)}</time>
          </div>
          <h3 class="card-title">${title}</h3>
          <p class="card-text">${excerpt}</p>
          <div class="card-footer">
            <span class="card-link">${escapeHtml(t('btn_read_more'))} <span aria-hidden="true">→</span></span>
          </div>
        </div>
      </article>
    `;
  }

  function renderHomeNews() {
    const grid = document.getElementById('homeNewsGrid');
    if (!grid || !window.SUNRISE_NEWS) return;
    grid.innerHTML = window.SUNRISE_NEWS.slice(0, 3)
      .map((article, idx) => buildNewsCard(article, idx))
      .join('');
    bindNewsCardEvents(grid);
  }

  function renderNewsPage() {
    const grid = document.getElementById('newsGrid');
    if (!grid || !window.SUNRISE_NEWS) return;

    const items = activeNewsCat === 'all'
      ? window.SUNRISE_NEWS
      : window.SUNRISE_NEWS.filter((n) => n.category === activeNewsCat);

    grid.innerHTML = items.map((article, idx) => buildNewsCard(article, idx)).join('');
    bindNewsCardEvents(grid);
  }

  function bindNewsCardEvents(container) {
    container.querySelectorAll('.news-card').forEach((card) => {
      const open = () => openNewsModal(card.dataset.newsId);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function populateNewsModal(article) {
    const img = document.getElementById('newsModalImg');
    const tag = document.getElementById('newsModalTag');
    const date = document.getElementById('newsModalDate');
    const title = document.getElementById('newsModalTitle');
    const body = document.getElementById('newsModalBody');

    if (img) {
      img.src = article.image;
      img.alt = article.title[currentLang];
    }
    if (tag) {
      tag.textContent = article.tag[currentLang];
      tag.className = article.category === 'seasonal' ? 'news-tag news-tag--seasonal' : 'news-tag';
    }
    if (date) date.textContent = article.date;
    if (title) title.textContent = article.title[currentLang];
    if (body) {
      body.innerHTML = article.content[currentLang]
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');
    }
  }

  function openNewsModal(newsId) {
    const backdrop = document.getElementById('newsModal');
    if (!backdrop || !window.SUNRISE_NEWS) return;

    const article = window.SUNRISE_NEWS.find((n) => n.id === newsId);
    if (!article) return;

    activeNewsModalId = newsId;
    populateNewsModal(article);
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const closeBtn = document.getElementById('newsModalClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeNewsModal() {
    const backdrop = document.getElementById('newsModal');
    if (!backdrop) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    activeNewsModalId = null;
  }

  function initNewsModal() {
    const backdrop = document.getElementById('newsModal');
    if (!backdrop) return;

    const closeBtn = document.getElementById('newsModalClose');
    const footerCloseBtn = document.getElementById('newsModalCloseBtn');

    if (closeBtn) closeBtn.addEventListener('click', closeNewsModal);
    if (footerCloseBtn) footerCloseBtn.addEventListener('click', closeNewsModal);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeNewsModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop.classList.contains('open')) {
        closeNewsModal();
      }
    });

    // Auto-open if linked from marquee (?id=...)
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    if (idParam && document.getElementById('newsGrid')) {
      setTimeout(() => openNewsModal(idParam), 180);
    }
  }

  function initNewsFilters() {
    const bar = document.getElementById('newsFilterTabs');
    if (!bar) return;

    const syncButtons = () => {
      bar.querySelectorAll('.filter-tab').forEach((btn) => {
        const isActive = btn.dataset.cat === activeNewsCat;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    };

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-tab');
      if (!btn) return;
      activeNewsCat = btn.dataset.cat || 'all';
      syncButtons();
      renderNewsPage();
    });

    syncButtons();
  }

  /* ---------- Gallery & Lightbox ---------- */
  function renderGalleryPage() {
    const grid = document.getElementById('galleryGrid');
    if (!grid || !window.SUNRISE_GALLERY) return;

    currentLightboxItems = activeGalleryCat === 'all'
      ? window.SUNRISE_GALLERY
      : window.SUNRISE_GALLERY.filter((g) => g.category === activeGalleryCat);

    grid.innerHTML = currentLightboxItems.map((item, idx) => {
      const title = escapeHtml(item.title[currentLang]);
      const sub = escapeHtml(item.sub[currentLang]);
      return `
        <button type="button" class="gallery-item menu-item-card" data-idx="${idx}" aria-label="${title}" style="animation-delay:${(idx % 3) * 0.05}s">
          <img src="${escapeHtml(item.image)}" alt="${title}" loading="lazy" width="960" height="720">
          <div class="gallery-caption">
            <div class="gallery-caption-title">${title}</div>
            <div class="gallery-caption-sub">${sub}</div>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.gallery-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLightbox(parseInt(btn.dataset.idx, 10) || 0);
      });
    });
  }

  function updateLightboxView() {
    if (!currentLightboxItems.length) return;
    const item = currentLightboxItems[lightboxIndex];
    const img = document.getElementById('lightboxImg');
    const caption = document.getElementById('lightboxCaption');
    const counter = document.getElementById('lightboxCounter');

    if (img) {
      img.style.opacity = '0.3';
      img.src = item.image;
      img.alt = item.title[currentLang];
      img.onload = () => {
        img.style.opacity = '1';
      };
    }
    if (caption) {
      caption.textContent = `${item.title[currentLang]} — ${item.sub[currentLang]}`;
    }
    if (counter) {
      counter.textContent = `${lightboxIndex + 1} / ${currentLightboxItems.length}`;
    }
  }

  function openLightbox(idx) {
    const box = document.getElementById('lightbox');
    if (!box || !currentLightboxItems.length) return;
    lightboxIndex = idx;
    updateLightboxView();
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const closeBtn = document.getElementById('lightboxClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    const box = document.getElementById('lightbox');
    if (!box) return;
    box.classList.remove('open');
    box.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    if (!currentLightboxItems.length) return;
    lightboxIndex = (lightboxIndex + delta + currentLightboxItems.length) % currentLightboxItems.length;
    updateLightboxView();
  }

  function initGallery() {
    const bar = document.getElementById('galleryFilterTabs');
    const box = document.getElementById('lightbox');

    if (bar) {
      const syncButtons = () => {
        bar.querySelectorAll('.filter-tab').forEach((btn) => {
          const isActive = btn.dataset.cat === activeGalleryCat;
          btn.classList.toggle('active', isActive);
          btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
      };

      bar.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-tab');
        if (!btn) return;
        activeGalleryCat = btn.dataset.cat || 'all';
        syncButtons();
        renderGalleryPage();
      });

      syncButtons();
    }

    if (box) {
      document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
      document.getElementById('lightboxPrev')?.addEventListener('click', () => stepLightbox(-1));
      document.getElementById('lightboxNext')?.addEventListener('click', () => stepLightbox(1));

      box.addEventListener('click', (e) => {
        if (e.target === box) closeLightbox();
      });

      window.addEventListener('keydown', (e) => {
        if (!box.classList.contains('open')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      });
    }
  }

  /* ---------- Contact Form Validation ---------- */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const nameInput = document.getElementById('contactName');
    const emailInput = document.getElementById('contactEmail');
    const msgInput = document.getElementById('contactMessage');
    const errName = document.getElementById('errName');
    const errEmail = document.getElementById('errEmail');
    const errMsg = document.getElementById('errMessage');
    const status = document.getElementById('formStatus');

    const clearErrors = () => {
      [nameInput, emailInput, msgInput].forEach((el) => el?.classList.remove('is-invalid'));
      [errName, errEmail, errMsg].forEach((el) => { if (el) el.textContent = ''; });
      if (status) {
        status.className = 'form-status';
        status.textContent = '';
      }
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors();

      let valid = true;
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!nameInput.value.trim()) {
        nameInput.classList.add('is-invalid');
        errName.textContent = t('form_err_name');
        valid = false;
      }
      if (!emailRe.test(emailInput.value.trim())) {
        emailInput.classList.add('is-invalid');
        errEmail.textContent = t('form_err_email');
        valid = false;
      }
      if (msgInput.value.trim().length < 5) {
        msgInput.classList.add('is-invalid');
        errMsg.textContent = t('form_err_msg');
        valid = false;
      }

      if (!valid) return;

      status.className = 'form-status success';
      status.textContent = t('form_success');
      form.reset();
    });
  }

  /* ---------- Apply Language Across Whole Site ---------- */
  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    try {
      localStorage.setItem(LANG_KEY, currentLang);
    } catch (err) {
      // Ignore storage failures in restricted contexts
    }

    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-Hant';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      const dict = window.SUNRISE_I18N && window.SUNRISE_I18N[currentLang];
      if (dict && dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      const dict = window.SUNRISE_I18N && window.SUNRISE_I18N[currentLang];
      if (dict && dict[key] !== undefined) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.dataset.i18nAria;
      const dict = window.SUNRISE_I18N && window.SUNRISE_I18N[currentLang];
      if (dict && dict[key] !== undefined) {
        el.setAttribute('aria-label', dict[key]);
      }
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.dataset.i18nTitle;
      const dict = window.SUNRISE_I18N && window.SUNRISE_I18N[currentLang];
      if (dict && dict[key] !== undefined) {
        el.setAttribute('title', dict[key]);
      }
    });

    // Dynamic sections
    renderMarquee();
    renderHomeFeatured();
    renderHomeNews();
    renderTestimonials();
    renderMenuPage();
    renderNewsPage();
    renderGalleryPage();

    // Update open modal or lightbox text if open
    if (activeNewsModalId && window.SUNRISE_NEWS) {
      const article = window.SUNRISE_NEWS.find((n) => n.id === activeNewsModalId);
      if (article) populateNewsModal(article);
    }
    if (document.getElementById('lightbox')?.classList.contains('open')) {
      updateLightboxView();
    }

    // Update page <title> if defined via body data attributes
    const titleZh = document.body.dataset.titleZh;
    const titleEn = document.body.dataset.titleEn;
    if (titleZh && titleEn) {
      document.title = currentLang === 'en' ? titleEn : titleZh;
    }

    initScrollReveal();
  }

  function initLangToggle() {
    document.querySelectorAll('.lang-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyLanguage(currentLang === 'zh' ? 'en' : 'zh');
      });
    });
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    highlightActiveNav();
    initScrollControls();
    initMobileMenu();
    initLangToggle();
    initMenuFilters();
    initNewsFilters();
    initNewsModal();
    initGallery();
    initContactForm();
    initVisitorCounter();
    applyLanguage(currentLang);
  });
})();
