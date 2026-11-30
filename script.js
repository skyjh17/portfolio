(() => {
  'use strict';

  // 시각 효과의 수치는 styles.css의 :root에서, 동작 기준과 안내 문구는 여기에서 수정합니다.
  const settings = {
    scroll: {
      fallbackHeaderHeight: 88, // 헤더가 없을 때 사용할 높이(px)
      menuOffset: 64, // 현재 메뉴를 판별하는 추가 여유(px)
      projectActiveLine: 0.35, // 현재 프로젝트를 판별하는 화면 위치(0~1)
      projectEntryRange: 0.65, // 이미지 진입 효과가 진행되는 화면 높이 비율
    },
    animation: {
      revealThreshold: 0.08,
      workThreshold: 0.12,
      workRootMargin: '0px 0px -8% 0px',
    },
    text: {
      ribbonPlay: '띠 재생',
      ribbonPause: '띠 일시정지',
      copySuccess: '이메일 주소를 복사했습니다.',
      copyFailure: '복사하지 못했습니다. 표시된 주소를 직접 선택해 복사해주세요: ',
    },
    copyNoticeDelay: 50, // 화면 낭독기에 복사 결과를 다시 알리기 위한 간격(ms)
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 실행 목록: 기능을 찾을 때 아래 함수 이름으로 검색합니다.
  initYear();
  initCareerTabs();
  initRibbon();
  initEntranceEffects();
  initPageScroll();
  initEmailCopy();

  // 1. 푸터의 연도
  function initYear() {
    const year = document.querySelector('#current-year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  // 2. More experience: 탭 생성, 클릭, 키보드 이동
  function initCareerTabs() {
    const chapters = document.querySelector('.career-chapters');
    if (!chapters) return;

    const panels = [...chapters.querySelectorAll('.career-chapter')];
    const headings = panels.map(panel => panel.querySelector('.career-chapter-title'));
    if (!panels.length || !headings.every(Boolean)) return;

    const tablist = document.createElement('div');
    tablist.className = 'career-tabs';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-labelledby', 'career-title');
    tablist.setAttribute('aria-orientation', 'horizontal');

    const tabs = panels.map((panel, index) => {
      const heading = headings[index];
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'career-tab';
      tab.id = `${heading.id}-tab`;
      panel.id = `${heading.id}-panel`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);

      for (const node of heading.childNodes) {
        tab.appendChild(node.cloneNode(true));
      }

      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tablist.appendChild(tab);
      return tab;
    });

    function selectTab(index, moveFocus = false) {
      tabs.forEach((tab, position) => {
        const selected = position === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[position].hidden = !selected;
      });
      if (moveFocus) tabs[index].focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(index, true));
      tab.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const nextIndex = getNextTabIndex(event.key, index, tabs.length);
        if (nextIndex === null) return;
        event.preventDefault();
        selectTab(nextIndex, true);
      });
    });

    selectTab(0);
    chapters.before(tablist);
    chapters.classList.add('is-tabbed');
  }

  function getNextTabIndex(key, index, count) {
    switch (key) {
      case 'ArrowRight': return (index + 1) % count;
      case 'ArrowLeft': return (index + count - 1) % count;
      case 'Home': return 0;
      case 'End': return count - 1;
      default: return null;
    }
  }

  // 3. 띠의 재생 버튼 상태만 관리합니다. 움직임 줄이기는 CSS에서 처리합니다.
  function initRibbon() {
    const ribbon = document.querySelector('.ribbon-region');
    const button = document.querySelector('#ribbon-toggle');
    const label = document.querySelector('#ribbon-toggle-text');
    if (!ribbon || !button || !label) return;

    ribbon.classList.add('is-animated');
    button.hidden = false;
    label.textContent = settings.text.ribbonPause;
    button.addEventListener('click', () => {
      const paused = ribbon.classList.toggle('is-paused');
      button.setAttribute('aria-pressed', String(paused));
      label.textContent = paused ? settings.text.ribbonPlay : settings.text.ribbonPause;
    });
  }

  // 4. 화면에 들어온 요소의 등장 효과 (한 번만 실행)
  function initEntranceEffects() {
    if (!('IntersectionObserver' in window)) return;
    if (!reducedMotion.matches) {
      observeEntrance(document.querySelectorAll('.reveal'), 'is-entering', {
        threshold: settings.animation.revealThreshold,
      });
    }
    observeEntrance(document.querySelectorAll('.project-body > *'), 'is-work-entering', {
      threshold: settings.animation.workThreshold,
      rootMargin: settings.animation.workRootMargin,
    });
  }

  function observeEntrance(elements, className, options) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!reducedMotion.matches) entry.target.classList.add(className);
        observer.unobserve(entry.target);
      }
    }, options);

    for (const element of elements) {
      element.addEventListener('animationend', () => {
        element.classList.remove(className);
      }, { once: true });
      observer.observe(element);
    }
  }

  // 5. 고정 헤더 여백, 현재 메뉴, 작업 이미지의 스크롤 효과
  function initPageScroll() {
    const header = document.querySelector('.site-header');
    const links = [...document.querySelectorAll('.main-nav a')];
    const sections = links.map(link => document.querySelector(link.hash)).filter(Boolean);
    const projects = [...document.querySelectorAll('.project')];
    const details = document.querySelectorAll('.project-body > *');
    let framePending = false;

    function syncHeaderOffset() {
      if (!header) return;
      const height = Math.ceil(header.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--header-offset', `${height}px`);
    }

    function updatePage() {
      updateCurrentMenu(links, sections, header);
      updateWorkScroll(projects, header);
      framePending = false;
    }

    function requestUpdate() {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(updatePage);
    }

    syncHeaderOffset();
    if ('ResizeObserver' in window && header) {
      const observer = new ResizeObserver(syncHeaderOffset);
      observer.observe(header);
    }
    window.addEventListener('resize', syncHeaderOffset);
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('hashchange', requestUpdate);
    window.addEventListener('load', requestUpdate);
    reducedMotion.addEventListener('change', () => {
      for (const detail of details) detail.classList.remove('is-work-entering');
      requestUpdate();
    });
    updatePage();
  }

  function getHeaderHeight(header) {
    return header ? header.getBoundingClientRect().height : settings.scroll.fallbackHeaderHeight;
  }

  function updateCurrentMenu(links, sections, header) {
    const offset = getHeaderHeight(header) + settings.scroll.menuOffset;
    let current = null;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= offset) current = section.id;
    }

    // 화면 하단에서는 높이가 짧은 Contact도 현재 메뉴로 표시합니다.
    const atBottom = window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom && sections.length) current = sections[sections.length - 1].id;

    for (const link of links) {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function updateWorkScroll(projects, header) {
    if (!projects.length) return;
    const viewport = window.innerHeight;
    const headerHeight = getHeaderHeight(header);
    const activeLine = headerHeight + Math.max(1, viewport - headerHeight) * settings.scroll.projectActiveLine;
    const items = projects.map(project => ({ project, rect: project.getBoundingClientRect() }));
    let current = projects[0];
    for (const item of items) {
      if (item.rect.top <= activeLine) current = item.project;
    }

    for (const { project, rect } of items) {
      project.classList.toggle('is-current', project === current);
      if (reducedMotion.matches) {
        project.style.removeProperty('--project-entry');
        continue;
      }

      const progress = (viewport - rect.top) / (viewport * settings.scroll.projectEntryRange);
      const entry = Math.max(0, Math.min(1, progress));
      // 진행도만 전달하고, 이동 거리와 확대 배율은 CSS에서 계산합니다.
      project.style.setProperty('--project-entry', entry);
    }
  }

  // 6. 이메일 연결과 복사 결과 안내 (이메일은 HTML의 data-email에서 수정)
  function initEmailCopy() {
    const contact = document.querySelector('[data-email]');
    const link = document.querySelector('#email-link');
    const placeholder = document.querySelector('#email-placeholder');
    const button = document.querySelector('#copy-email');
    const status = document.querySelector('#copy-status');
    const email = contact?.dataset.email?.trim() ?? '';
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!validEmail || !link || !button || !status) return;

    link.textContent = email;
    link.href = `mailto:${email}`;
    link.hidden = false;
    button.hidden = false;
    if (placeholder) placeholder.hidden = true;

    let announcementTimer;
    button.addEventListener('click', async () => {
      clearTimeout(announcementTimer);
      status.textContent = '';
      let message;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard API is unavailable');
        await navigator.clipboard.writeText(email);
        message = settings.text.copySuccess;
      } catch {
        message = settings.text.copyFailure + email;
      }
      // 같은 버튼을 반복해서 눌러도 화면 낭독기가 결과를 다시 안내합니다.
      announcementTimer = setTimeout(() => {
        status.textContent = message;
      }, settings.copyNoticeDelay);
    });
  }
})();
