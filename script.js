(() => {
  'use strict';

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const careerChapters = document.querySelector('.career-chapters');
  if (careerChapters) {
    const panels = [...careerChapters.querySelectorAll('.career-chapter')];
    const headings = panels.map(panel => panel.querySelector('.career-chapter-title'));
    if (panels.length && headings.every(Boolean)) {
      const tablist = document.createElement('div');
      tablist.className = 'career-tabs';
      tablist.setAttribute('role', 'tablist');
      tablist.setAttribute('aria-labelledby', 'career-title');
      tablist.setAttribute('aria-orientation', 'horizontal');
      const tabs = headings.map((heading, index) => {
        const tab = document.createElement('button');
        const panel = panels[index];
        tab.type = 'button';
        tab.className = 'career-tab';
        tab.id = `${heading.id}-tab`;
        panel.id = `${heading.id}-panel`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', panel.id);
        heading.childNodes.forEach(node => tab.appendChild(node.cloneNode(true)));
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        panel.tabIndex = 0;
        tablist.appendChild(tab);
        return tab;
      });
      const activate = (index, focus = false) => {
        tabs.forEach((tab, position) => {
          const selected = position === index;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
          panels[position].hidden = !selected;
        });
        if (focus) tabs[index].focus();
      };
      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activate(index, true));
        tab.addEventListener('keydown', event => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          let next;
          if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
          else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
          else if (event.key === 'Home') next = 0;
          else if (event.key === 'End') next = tabs.length - 1;
          else return;
          event.preventDefault();
          activate(next, true);
        });
      });
      activate(0);
      careerChapters.before(tablist);
      careerChapters.classList.add('is-tabbed');
    }
  }

  const ribbon = document.querySelector('.ribbon-region');
  const ribbonToggle = document.querySelector('#ribbon-toggle');
  const ribbonToggleText = document.querySelector('#ribbon-toggle-text');

  if (ribbon && ribbonToggle && ribbonToggleText) {
    let ribbonPaused = false;
    const updateRibbon = () => {
      const canAnimate = !reducedMotion.matches;
      ribbon.classList.toggle('is-animated', canAnimate);
      ribbon.classList.toggle('is-paused', ribbonPaused);
      ribbonToggle.hidden = !canAnimate;
      ribbonToggle.setAttribute('aria-pressed', String(ribbonPaused));
      ribbonToggleText.textContent = ribbonPaused ? '띠 재생' : '띠 일시정지';
    };
    ribbonToggle.addEventListener('click', () => {
      ribbonPaused = !ribbonPaused;
      updateRibbon();
    });
    reducedMotion.addEventListener('change', updateRibbon);
    updateRibbon();
  }

  const revealElements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!reducedMotion.matches) entry.target.classList.add('is-entering');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08 });
    revealElements.forEach((element) => {
      element.addEventListener('animationend', () => element.classList.remove('is-entering'), { once: true });
      revealObserver.observe(element);
    });
  }

  const navLinks = [...document.querySelectorAll('.main-nav a')];
  const sections = navLinks.map((link) => document.querySelector(link.hash)).filter(Boolean);
  const header = document.querySelector('.site-header');
  const projects = [...document.querySelectorAll('.project')];
  const workDetails = [...document.querySelectorAll('.project-body > *')];

  if ('IntersectionObserver' in window) {
    const detailObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!reducedMotion.matches) entry.target.classList.add('is-work-entering');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    projects.forEach(project => {
      [...project.querySelector('.project-body').children].forEach((detail, index) => {
        detail.style.setProperty('--work-delay', `${Math.min(index * 55, 165)}ms`);
        detail.addEventListener('animationend', () => detail.classList.remove('is-work-entering'), { once: true });
        detailObserver.observe(detail);
      });
    });
  }

  const syncHeaderOffset = () => {
    if (header) document.documentElement.style.setProperty('--header-offset', `${Math.ceil(header.getBoundingClientRect().height)}px`);
  };
  syncHeaderOffset();
  if ('ResizeObserver' in window) {
    const layoutObserver = new ResizeObserver(syncHeaderOffset);
    if (header) layoutObserver.observe(header);
  }
  window.addEventListener('resize', syncHeaderOffset);
  let framePending = false;

  const updateWorkScroll = () => {
    if (!projects.length) return;
    const viewport = window.innerHeight;
    const headerHeight = header?.getBoundingClientRect().height ?? 88;
    const activeLine = headerHeight + Math.max(1, viewport - headerHeight) * 0.35;
    const items = projects.map(project => ({ project, rect: project.getBoundingClientRect() }));
    const clamp = value => Math.max(0, Math.min(1, value));
    let current = projects[0];
    for (const { project, rect } of items) if (rect.top <= activeLine) current = project;
    for (const { project, rect } of items) {
      project.classList.toggle('is-current', project === current);
      project.classList.toggle('is-scroll-active', !reducedMotion.matches);
      if (reducedMotion.matches) {
        project.style.removeProperty('--project-shift');
        project.style.removeProperty('--project-scale');
      } else {
        const entry = clamp((viewport - rect.top) / (viewport * 0.65));
        project.style.setProperty('--project-shift', `${((1 - entry) * 28).toFixed(2)}px`);
        project.style.setProperty('--project-scale', (1 + (1 - entry) * 0.06).toFixed(4));
      }
    }
  };

  const updateCurrentSection = () => {
    const offset = (header?.getBoundingClientRect().height ?? 88) + 64;
    let current = null;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= offset) current = section.id;
    }
    // The last section may be too short to reach the header on a tall screen.
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = sections.at(-1)?.id ?? current;
    }
    for (const link of navLinks) {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    updateWorkScroll();
    framePending = false;
  };

  const requestSectionUpdate = () => {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateCurrentSection);
  };
  window.addEventListener('scroll', requestSectionUpdate, { passive: true });
  window.addEventListener('resize', requestSectionUpdate);
  window.addEventListener('hashchange', requestSectionUpdate);
  window.addEventListener('load', requestSectionUpdate);
  reducedMotion.addEventListener('change', () => {
    workDetails.forEach(detail => detail.classList.remove('is-work-entering'));
    requestSectionUpdate();
  });
  updateCurrentSection();

  const contact = document.querySelector('[data-email]');
  const emailLink = document.querySelector('#email-link');
  const placeholder = document.querySelector('#email-placeholder');
  const copyButton = document.querySelector('#copy-email');
  const status = document.querySelector('#copy-status');
  const email = contact?.dataset.email?.trim() ?? '';

  // Empty sample addresses never become actionable links.
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && emailLink && copyButton && status) {
    emailLink.textContent = email;
    emailLink.href = `mailto:${email}`;
    emailLink.hidden = false;
    if (placeholder) placeholder.hidden = true;
    copyButton.hidden = false;
    let announcementTimer;

    copyButton.addEventListener('click', async () => {
      clearTimeout(announcementTimer);
      status.textContent = '';
      let message;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard API is unavailable');
        await navigator.clipboard.writeText(email);
        message = '이메일 주소를 복사했습니다.';
      } catch {
        message = `복사하지 못했습니다. 표시된 주소를 직접 선택해 복사해주세요: ${email}`;
      }
      // A fresh live-region update also announces repeated copy attempts.
      announcementTimer = setTimeout(() => { status.textContent = message; }, 50);
    });
  }
})();
