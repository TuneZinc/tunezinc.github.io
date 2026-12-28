// Fetch a shared partial (nav/footer) and inject it into a mount point.
async function loadPartial(mountId, path, homePrefix) {
  const mount = document.getElementById(mountId);
  if (!mount) return;
  const res = await fetch(path);
  const html = await res.text();
  mount.outerHTML = html.replaceAll('{{HOME}}', homePrefix);
}

// Make in-page links centre their section in the space below the sticky nav.
// A section taller than that space starts just under the nav instead.
function centerLinkedSections() {
  const sections = document.querySelectorAll('section[id]');
  const update = () => {
    const navHeight = document.querySelector('.nav')?.offsetHeight ?? 0;
    const space = window.innerHeight - navHeight;
    sections.forEach((section) => {
      const gap = Math.max(0, (space - section.offsetHeight) / 2);
      section.style.scrollMarginTop = `${navHeight + gap}px`;
    });
  };

  update();
  window.addEventListener('resize', update);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(update);
    sections.forEach((section) => observer.observe(section));
  }

  // Arriving from another page (index.html#why), the browser may have jumped
  // before the nav was in place. A reload keeps the reader's own position.
  const [navigation] = performance.getEntriesByType('navigation');
  const target = document.getElementById(location.hash.slice(1));
  if (navigation?.type === 'navigate' && target?.matches('section')) {
    const align = () => {
      update();
      target.scrollIntoView({ behavior: 'instant' });
    };
    align();

    // Late web fonts change the page's height, so align once more when they
    // are in, unless the reader has moved on already.
    let moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) =>
      window.addEventListener(type, () => { moved = true; }, { once: true, passive: true })
    );
    document.fonts?.ready.then(() => {
      if (!moved) align();
    });
  }
}

// Point each download button straight at its file in the newest release.
// Without GitHub's answer they keep their link to the release page.
async function linkDownloads() {
  const links = document.querySelectorAll('[data-asset]');
  if (!links.length) return;
  try {
    const res = await fetch('https://api.github.com/repos/TuneZinc/releases/releases/latest');
    if (!res.ok) return;
    const { assets } = await res.json();
    links.forEach((link) => {
      const file = assets.find((asset) => asset.name.endsWith(link.dataset.asset));
      if (file) link.href = file.browser_download_url;
    });
  } catch {
    // Keep the release page links.
  }
}

async function init() {
  linkDownloads();
  const homePrefix = document.body.dataset.home === 'true' ? '' : 'index.html';
  await Promise.all([
    loadPartial('nav-mount', 'partials/nav.html', homePrefix),
    loadPartial('footer-mount', 'partials/footer.html', homePrefix),
  ]);

  centerLinkedSections();

  // Mobile nav toggle
  const navToggle = document.getElementById('navToggle');
  if (navToggle) {
    navToggle.addEventListener('click', () => {
      document.body.classList.toggle('nav-open');
    });

    document.querySelectorAll('.nav-links a').forEach((link) => {
      link.addEventListener('click', () => {
        document.body.classList.remove('nav-open');
      });
    });
  }

  // Scroll-reveal for elements marked with .reveal
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
}

init();
