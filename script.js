const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');

if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });

  nav.querySelectorAll('a').forEach(link =>
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
    })
  );
}

/* Scroll Progress, Header State & Active Section Nav */
const siteHeader = document.querySelector('.site-header');
const scrollProgress = document.querySelector('.scroll-progress');
const navItems = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));
const trackedSections = navItems
  .map(link => document.getElementById(link.dataset.nav))
  .filter(Boolean);

const updateScrollUI = () => {
  if (siteHeader) {
    siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  if (scrollProgress) {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, (window.scrollY / maxScroll) * 100) : 0;
    scrollProgress.style.width = `${pct}%`;
  }

  if (trackedSections.length) {
    const offset = window.scrollY + window.innerHeight * 0.32;
    let activeId = '';
    for (const sec of trackedSections) {
      if (sec.offsetTop <= offset) activeId = sec.id;
    }
    navItems.forEach(link => {
      link.classList.toggle('is-active', link.dataset.nav === activeId);
    });
  }
};

window.addEventListener('scroll', updateScrollUI, { passive: true });
updateScrollUI();

/* 3D Tilt on Portrait Card */
const heroArt = document.querySelector('.hero-art');
const portraitTilt = document.querySelector('#portrait-tilt');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (heroArt && portraitTilt && !reduceMotion) {
  heroArt.addEventListener('pointermove', event => {
    const rect = heroArt.getBoundingClientRect();
    const rx = ((event.clientY - rect.top) / rect.height - 0.5) * -10;
    const ry = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
    portraitTilt.style.transform = `rotate(0deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
  });

  heroArt.addEventListener('pointerleave', () => {
    portraitTilt.style.transform = 'rotate(2deg)';
  });
}

/* Interactive Hero Background Animation (PCB Circuit & Data Streams) */
const hero = document.querySelector('.hero');
const networkCanvas = document.querySelector('.hero-network');
if (hero && networkCanvas) {
  const context = networkCanvas.getContext('2d');
  const pointer = { x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false };
  let traces = [];
  let codeStreams = [];
  let gridDots = [];
  let width = 0;
  let height = 0;
  let frame = 0;

  const CODE_TOKENS = ['0', '1', '0x', '::', '{}', '=>', 'AF', '7F', 'C#', 'DB', 'IO', '01'];

  const traceLength = points => {
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      total += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    }
    return total || 1;
  };

  const pointAlongTrace = (points, progress) => {
    const lengths = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
      lengths.push(len);
      total += len;
    }
    let left = Math.max(0, Math.min(1, progress)) * total;
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i]) {
        const t = lengths[i] ? left / lengths[i] : 0;
        return {
          x: points[i].x + (points[i + 1].x - points[i].x) * t,
          y: points[i].y + (points[i + 1].y - points[i].y) * t
        };
      }
      left -= lengths[i];
    }
    return points.at(-1);
  };

  const distanceToSeg = (p, a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };

  const layout = () => {
    const gap = width < 620 ? 38 : 44;
    gridDots = [];
    for (let x = gap * 0.5; x < width; x += gap) {
      for (let y = gap * 0.5; y < height; y += gap) {
        gridDots.push({ x, y });
      }
    }

    /* Orthogonal + 45-degree chamfered PCB circuit bus traces */
    const traceCount = width < 620 ? 8 : 16;
    traces = [];
    for (let i = 0; i < traceCount; i++) {
      const horizontal = i % 3 !== 0;
      if (horizontal) {
        const y1 = ((i + 0.6) / traceCount) * height;
        const dir = i % 2 === 0 ? 1 : -1;
        const startX = dir > 0 ? -20 : width + 20;
        const endX = dir > 0 ? width + 20 : -20;
        const bend1 = width * (0.22 + ((i * 19) % 25) / 100);
        const bend2 = width * (0.58 + ((i * 23) % 25) / 100);
        const offset = (i % 2 === 0 ? 1 : -1) * (28 + (i % 3) * 18);
        const points = dir > 0
          ? [{ x: startX, y: y1 }, { x: bend1, y: y1 }, { x: bend1 + 26, y: y1 + offset }, { x: bend2, y: y1 + offset }, { x: bend2 + 26, y: y1 }, { x: endX, y: y1 }]
          : [{ x: startX, y: y1 }, { x: bend2 + 26, y: y1 }, { x: bend2, y: y1 + offset }, { x: bend1 + 26, y: y1 + offset }, { x: bend1, y: y1 }, { x: endX, y: y1 }];
        traces.push({
          points,
          speed: 0.00009 + (i % 4) * 0.000025,
          phase: (i * 0.19) % 1,
          via: { x: dir > 0 ? bend1 : bend2, y: y1 }
        });
      } else {
        const x1 = ((i + 0.5) / traceCount) * width;
        const yMid = height * (0.32 + ((i * 17) % 35) / 100);
        const shift = (i % 2 === 0 ? 1 : -1) * 34;
        const points = [
          { x: x1, y: -20 },
          { x: x1, y: yMid },
          { x: x1 + shift, y: yMid + 34 },
          { x: x1 + shift, y: height + 20 }
        ];
        traces.push({
          points,
          speed: 0.0001 + (i % 3) * 0.00003,
          phase: (i * 0.27) % 1,
          via: { x: x1, y: yMid }
        });
      }
    }

    /* Subtle Vertical Binary / Hex Data-Stream Columns */
    const colCount = width < 620 ? 10 : 22;
    codeStreams = Array.from({ length: colCount }, (_, i) => ({
      x: ((i + 0.5) / colCount) * width,
      y: ((i * 83) % 100) / 100 * height,
      speed: 0.35 + (i % 5) * 0.14,
      len: 4 + (i % 4),
      seed: i * 7
    }));
  };

  const resizeNetwork = () => {
    const rect = hero.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    networkCanvas.width = Math.round(width * ratio);
    networkCanvas.height = Math.round(height * ratio);
    networkCanvas.style.width = `${width}px`;
    networkCanvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    layout();
    drawNetwork(performance.now());
  };

  const drawNetwork = time => {
    context.clearRect(0, 0, width, height);
    pointer.x += (pointer.targetX - pointer.x) * 0.16;
    pointer.y += (pointer.targetY - pointer.y) * 0.16;

    /* 1. Ambient Processor Glow + Cursor Bus Spotlight */
    const driftX = width * (0.7 + Math.sin(time * 0.00022) * 0.05);
    const driftY = height * (0.46 + Math.cos(time * 0.00018) * 0.06);
    const ambient = context.createRadialGradient(driftX, driftY, 10, driftX, driftY, Math.max(width, height) * 0.45);
    ambient.addColorStop(0, 'rgba(255, 214, 10, 0.075)');
    ambient.addColorStop(0.5, 'rgba(255, 214, 10, 0.02)');
    ambient.addColorStop(1, 'rgba(11, 11, 12, 0)');
    context.fillStyle = ambient;
    context.fillRect(0, 0, width, height);

    if (pointer.active) {
      const spot = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 240);
      spot.addColorStop(0, 'rgba(255, 214, 10, 0.12)');
      spot.addColorStop(1, 'rgba(255, 214, 10, 0)');
      context.fillStyle = spot;
      context.fillRect(0, 0, width, height);
    }

    /* 2. Architectural Blueprint Dot Matrix */
    for (let i = 0; i < gridDots.length; i++) {
      const dot = gridDots[i];
      const dist = pointer.active ? Math.hypot(dot.x - pointer.x, dot.y - pointer.y) : 9999;
      const influence = Math.max(0, 1 - dist / 165);
      context.fillStyle = influence > 0.02
        ? `rgba(255, 214, 10, ${0.09 + influence * 0.55})`
        : 'rgba(245, 244, 237, 0.055)';
      context.fillRect(dot.x - 0.8, dot.y - 0.8, 1.6 + influence * 1.4, 1.6 + influence * 1.4);
    }

    /* 3. Vertical Binary / Hex Code Streams */
    context.font = '9px "DM Mono", monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (let i = 0; i < codeStreams.length; i++) {
      const col = codeStreams[i];
      if (!reduceMotion) {
        col.y += col.speed;
        if (col.y - col.len * 18 > height) col.y = -20;
      }
      for (let k = 0; k < col.len; k++) {
        const cy = col.y - k * 18;
        if (cy < -15 || cy > height + 15) continue;
        const dist = pointer.active ? Math.hypot(col.x - pointer.x, cy - pointer.y) : 9999;
        const near = Math.max(0, 1 - dist / 170);
        const fade = (1 - k / col.len) * (0.11 + near * 0.55);
        const token = CODE_TOKENS[(col.seed + k + Math.floor(time * 0.0012)) % CODE_TOKENS.length];
        context.fillStyle = k === 0 || near > 0.25
          ? `rgba(255, 214, 10, ${fade})`
          : `rgba(245, 244, 237, ${fade * 0.7})`;
        context.fillText(token, col.x, cy);
      }
    }

    /* 4. PCB Circuit Bus Traces + Streaming Data Packets */
    for (let i = 0; i < traces.length; i++) {
      const trace = traces[i];
      let proximity = 0;
      if (pointer.active) {
        for (let s = 0; s < trace.points.length - 1; s++) {
          const d = distanceToSeg(pointer, trace.points[s], trace.points[s + 1]);
          proximity = Math.max(proximity, Math.max(0, 1 - d / 145));
        }
      }

      context.beginPath();
      trace.points.forEach((pt, idx) => (idx === 0 ? context.moveTo(pt.x, pt.y) : context.lineTo(pt.x, pt.y)));
      context.strokeStyle = `rgba(255, 214, 10, ${0.075 + proximity * 0.36})`;
      context.lineWidth = 1 + proximity * 0.6;
      context.stroke();

      /* Via Pad Square */
      context.fillStyle = `rgba(255, 214, 10, ${0.18 + proximity * 0.65})`;
      context.fillRect(trace.via.x - 2.5, trace.via.y - 2.5, 5, 5);

      /* Streaming Rectangular Data Pulse */
      const headT = reduceMotion ? 0.45 : (time * trace.speed + trace.phase) % 1;
      const tailT = Math.max(0, headT - 0.055);
      const a = pointAlongTrace(trace.points, tailT);
      const b = pointAlongTrace(trace.points, headT);

      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.strokeStyle = `rgba(255, 214, 10, ${0.55 + proximity * 0.45})`;
      context.lineWidth = 2.2;
      context.stroke();

      context.fillStyle = '#fff5b4';
      context.fillRect(b.x - 2, b.y - 2, 4, 4);
    }

    /* 5. Minimal CAD Bus Cursor Bracket */
    if (pointer.active) {
      const x = pointer.x;
      const y = pointer.y;
      const s = 8;
      context.strokeStyle = 'rgba(255, 214, 10, 0.72)';
      context.lineWidth = 1;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        context.beginPath();
        context.moveTo(x + sx * s, y + sy * (s - 4));
        context.lineTo(x + sx * s, y + sy * s);
        context.lineTo(x + sx * (s - 4), y + sy * s);
        context.stroke();
      });
    }

    if (!reduceMotion) frame = requestAnimationFrame(drawNetwork);
  };

  hero.addEventListener('pointermove', event => {
    const rect = hero.getBoundingClientRect();
    pointer.targetX = event.clientX - rect.left;
    pointer.targetY = event.clientY - rect.top;
    pointer.active = true;
    if (reduceMotion) drawNetwork(performance.now());
  });

  hero.addEventListener('pointerleave', () => {
    pointer.active = false;
    pointer.targetX = -1000;
    pointer.targetY = -1000;
    if (reduceMotion) drawNetwork(performance.now());
  });

  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    resizeNetwork();
  });
  resizeNetwork();
}

/* Footer Year & Reveal Observer */
const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);
window.portfolioRevealObserver = observer;
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

/* Copy Email Button */
const copyBtn = document.querySelector('.copy-email-btn');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email || '';
    const label = copyBtn.querySelector('.copy-label');
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = email;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
    }
    copyBtn.classList.add('is-copied');
    if (label) label.textContent = 'Copied to clipboard ✓';
    setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (label) label.textContent = 'Copy email';
    }, 2200);
  });
}

/* Project Modal & Portfolio Projects */
const FALLBACK_PROJECTS = [
  {
    id: 'multi-tenant-erp',
    type: 'FLAGSHIP · CROSS-PLATFORM ENTERPRISE',
    name: 'Next-Gen Multi-Tenant ERP & HRMS Suite',
    description: 'Multi-tenant ERP and HRMS platform for Windows, Android, iOS, and web covering HRMS, sales, purchase, inventory, warehouse/godown, and e-commerce workflows.',
    tags: ['C#', '.NET', 'ASP.NET Core Web API', 'Blazor', '.NET MAUI Hybrid', 'Entity Framework Core', 'PostgreSQL'],
    visual: 'erp',
    featured: true,
    repoUrl: 'https://github.com/AdarshBaby2002',
    imageUrls: [],
    architecture: [
      { layer: 'Frontend', tech: 'Blazor & .NET MAUI Hybrid (Windows, Android, iOS, Web)' },
      { layer: 'Backend', tech: 'ASP.NET Core Web API (.NET) · Multi-Tenant Middleware · RBAC' },
      { layer: 'Data Access', tech: 'Entity Framework Core · Tenant-Scoped Queries' },
      { layer: 'Database', tech: 'PostgreSQL (Multi-Company & Multi-Branch Isolation)' }
    ],
    highlights: [
      'Multi-Tenant Architecture: Worked on tenant-isolated data structures, configurable business settings, and role-based access permissions across multiple companies and branches.',
      'HRMS & E-Commerce Modules: Contributed to employee/HR workflows and e-commerce ordering flows integrated into the unified platform.',
      'Sales, Purchase & Customer Orders: Built and maintained business logic for quoting, invoicing, purchasing, and customer order lifecycle.',
      'Inventory & Warehouse/Godown: Implemented stock tracking, warehouse/godown operations, dispatch, and service management workflows.',
      'REST API & Data Layer: Developed ASP.NET Core Web APIs backed by Entity Framework Core and PostgreSQL, supporting debugging, testing, and production maintenance.'
    ]
  },
  {
    id: 'ssbhms',
    type: 'HEALTHCARE · CROSS-PLATFORM',
    name: 'SSBHMS – Hospital Management System',
    description: 'Cross-platform hospital management system for Windows, Android, iOS, and web covering OPD/IPD, pharmacy, billing, electronic medical records, and OCR.',
    tags: ['.NET MAUI Hybrid', 'Blazor', 'ASP.NET Core Web API', 'JWT', 'PostgreSQL', 'SQL Server'],
    visual: 'hospital',
    featured: false,
    repoUrl: 'https://github.com/AdarshBaby2002',
    imageUrls: [],
    architecture: [
      { layer: 'Frontend', tech: '.NET MAUI Hybrid & Blazor (Desktop, Mobile, Web)' },
      { layer: 'Backend', tech: 'ASP.NET Core Web API · JWT + RBAC · WebSockets' },
      { layer: 'Capabilities', tech: 'OCR Text Extraction · Digital Handwriting · Record Locking' },
      { layer: 'Database', tech: 'PostgreSQL & Microsoft SQL Server' }
    ],
    highlights: [
      'Built a cross-platform hospital management application for Windows, Android, iOS, and web using .NET MAUI Hybrid and Blazor.',
      'Developed modules covering outpatient/inpatient services, patient management, nursing, pharmacy, billing, and electronic medical records.',
      'Implemented ASP.NET Core Web APIs with JWT authentication, role-based access control, and WebSocket real-time synchronization & record-locking.',
      'Integrated OCR-based text extraction and digital handwriting for prescriptions, backed by PostgreSQL and SQL Server query optimization.'
    ]
  },
  {
    id: 'matchrizz',
    type: 'REAL-TIME · SOCIAL PLATFORM',
    name: 'Matchrizz – Real-Time Social & Dating Platform',
    description: 'Real-time social and matching platform built with Blazor WebAssembly and ASP.NET Core, featuring live WebSocket messaging and Redis-backed sessions.',
    tags: ['.NET', 'Blazor WebAssembly', 'ASP.NET Core', 'WebSockets', 'Redis', 'PostgreSQL'],
    visual: 'match',
    featured: false,
    repoUrl: 'https://github.com/AdarshBaby2002',
    imageUrls: [],
    architecture: [
      { layer: 'Frontend', tech: 'Blazor WebAssembly (Interactive SPA Client)' },
      { layer: 'Backend', tech: 'ASP.NET Core (.NET) · REST APIs · WebSockets' },
      { layer: 'Cache & Session', tech: 'Redis (Session Management & Fast Lookups)' },
      { layer: 'Database', tech: 'PostgreSQL (Persistent User & Match Data)' }
    ],
    highlights: [
      'Developed interactive client and API features for a real-time social and matching platform using Blazor WebAssembly and ASP.NET Core.',
      'Implemented WebSocket-based real-time messaging and live notifications for instant user communication.',
      'Integrated Redis for caching and session-management use cases to support application responsiveness.',
      'Built secure RESTful API endpoints connected to PostgreSQL for persistent storage.'
    ]
  },
  {
    id: 'mr-burger',
    type: 'FOOD DELIVERY · ANDROID',
    name: 'Mr Burger – Food Delivery Management System',
    description: 'Customer and delivery Android apps paired with a Laravel admin panel for menus, orders, live tracking, and push notifications.',
    tags: ['Android', 'Laravel', 'RESTful APIs', 'Push Notifications'],
    visual: 'burger',
    featured: false,
    repoUrl: 'https://github.com/AdarshBaby2002',
    imageUrls: [],
    architecture: [
      { layer: 'Mobile Apps', tech: 'Android (Customer Ordering & Delivery Rider Apps)' },
      { layer: 'Admin Panel', tech: 'Laravel Web Dashboard (Menus, Orders, Dispatch)' },
      { layer: 'Integration', tech: 'RESTful APIs & Push Notifications' }
    ],
    highlights: [
      'Developed Android applications for customers and delivery personnel, supported by a Laravel-based administration panel.',
      'Implemented customer-facing ordering workflows including authentication, menu browsing, cart, and online ordering.',
      'Built administrative functionality for managing menus, orders, deliveries, and customer information.',
      'Integrated REST APIs, order tracking, and push notifications between mobile apps and backend.'
    ]
  }
];

const PROJECT_HIGHLIGHTS_BY_ID = Object.fromEntries(
  FALLBACK_PROJECTS.map(p => [p.id, p.highlights])
);
const PROJECT_ARCH_BY_ID = Object.fromEntries(
  FALLBACK_PROJECTS.map(p => [p.id, p.architecture])
);

const modal = document.getElementById('project-modal');
const modalType = document.getElementById('modal-type');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const modalGallery = document.getElementById('modal-gallery');
const modalArch = document.getElementById('modal-arch');
const modalHighlights = document.getElementById('modal-highlights');
const modalTags = document.getElementById('modal-tags');

const normalizeImages = project => {
  const name = project.name || project.title || 'Project image';
  if (Array.isArray(project.imageUrls)) {
    return project.imageUrls
      .map(item => (typeof item === 'string' ? { src: item, alt: name } : item))
      .filter(img => img && img.src);
  }
  return (project.images || []).filter(img => img && img.src);
};

const lightbox = document.getElementById('image-lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxPdf = document.getElementById('lightbox-pdf');
const lightboxOpenTab = document.getElementById('lightbox-open-tab');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxCount = document.getElementById('lightbox-count');
const lightboxPrev = lightbox ? lightbox.querySelector('.lightbox-prev') : null;
const lightboxNext = lightbox ? lightbox.querySelector('.lightbox-next') : null;
let lightboxImages = [];
let lightboxIndex = 0;

const renderLightbox = () => {
  if (!lightbox || !lightboxImages.length) return;
  const item = lightboxImages[lightboxIndex];
  const isPdf = /\.pdf($|\?)/i.test(item.src || '');

  if (isPdf && lightboxPdf) {
    lightboxImg.hidden = true;
    lightboxImg.src = '';
    lightboxPdf.hidden = false;
    lightboxPdf.src = `${item.src}#view=FitH`;
    if (lightboxOpenTab) {
      lightboxOpenTab.href = item.src;
      lightboxOpenTab.hidden = false;
    }
  } else {
    if (lightboxPdf) {
      lightboxPdf.hidden = true;
      lightboxPdf.src = '';
    }
    if (lightboxOpenTab) lightboxOpenTab.hidden = true;
    lightboxImg.hidden = false;
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt || 'Project screenshot';
  }

  lightboxCaption.textContent = item.alt || '';
  lightboxCount.textContent = `${String(lightboxIndex + 1).padStart(2, '0')} / ${String(lightboxImages.length).padStart(2, '0')}`;
  const multi = lightboxImages.length > 1;
  if (lightboxPrev) lightboxPrev.style.display = multi ? 'block' : 'none';
  if (lightboxNext) lightboxNext.style.display = multi ? 'block' : 'none';
};

const openLightbox = (imgs, startIndex = 0) => {
  if (!lightbox || !imgs.length) return;
  lightboxImages = imgs;
  lightboxIndex = startIndex;
  renderLightbox();
  lightbox.hidden = false;
};

const closeLightbox = () => {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
};

if (lightbox) {
  lightbox.querySelectorAll('[data-close-lightbox]').forEach(el => el.addEventListener('click', closeLightbox));
  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', () => {
      lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
      renderLightbox();
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener('click', () => {
      lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
      renderLightbox();
    });
  }
}

const openProjectModal = project => {
  if (!modal || !project) return;
  modalType.textContent = project.type || 'PROJECT';
  modalTitle.textContent = project.name || project.title || 'Project';
  modalDesc.textContent = project.description || '';

  const imgs = normalizeImages(project);
  if (modalGallery) {
    if (imgs.length) {
      const visibleCount = Math.min(3, imgs.length);
      const extraCount = imgs.length - 3;
      modalGallery.innerHTML = imgs
        .slice(0, visibleCount)
        .map((img, idx) => {
          const isMoreCard = idx === 2 && extraCount > 0;
          return `<button class="modal-thumb-card" type="button" data-thumb-index="${idx}" aria-label="${isMoreCard ? `View ${extraCount} more screenshots` : `Preview ${img.alt || 'screenshot'}`}">
            <img src="${img.src}" alt="${img.alt || modalTitle.textContent}">
            ${isMoreCard ? `<span class="modal-thumb-more">+${extraCount}</span>` : ''}
          </button>`;
        })
        .join('');
      modalGallery.querySelectorAll('.modal-thumb-card').forEach(btn => {
        const imgEl = btn.querySelector('img');
        if (imgEl) {
          imgEl.addEventListener('error', () => {
            btn.remove();
            if (!modalGallery.querySelector('.modal-thumb-card')) {
              modalGallery.hidden = true;
            }
          });
        }
        btn.addEventListener('click', () => {
          openLightbox(imgs, Number(btn.dataset.thumbIndex));
        });
      });
      modalGallery.hidden = false;
    } else {
      modalGallery.innerHTML = '';
      modalGallery.hidden = true;
    }
  }

  const arch = project.architecture || PROJECT_ARCH_BY_ID[project.id] || [];
  if (modalArch) {
    if (arch.length) {
      modalArch.innerHTML = arch
        .map(step => `<div class="modal-arch-step"><b>${step.layer}</b><span>${step.tech}</span></div>`)
        .join('');
      modalArch.hidden = false;
    } else {
      modalArch.innerHTML = '';
      modalArch.hidden = true;
    }
  }

  const highlights = project.highlights || PROJECT_HIGHLIGHTS_BY_ID[project.id] || [];
  modalHighlights.innerHTML = highlights
    .map(item => `<div class="modal-highlight-item"><span>${item}</span></div>`)
    .join('');
  modalHighlights.style.display = highlights.length ? 'grid' : 'none';
  modalTags.innerHTML = (project.tags || []).map(tag => `<span>${tag}</span>`).join('');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
};

const closeProjectModal = () => {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = '';
};

if (modal) {
  modal.querySelectorAll('[data-close-modal]').forEach(el =>
    el.addEventListener('click', closeProjectModal)
  );
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (lightbox && !lightbox.hidden) closeLightbox();
      else closeProjectModal();
    }
  });
}

/* Technical Architecture Switcher */
const ARCH_BLUEPRINTS = {
  erp: {
    title: 'Multi-Tenant ERP & HRMS Workflow',
    badge: 'C# · .NET · POSTGRESQL',
    layers: [
      { step: '01 // CLIENT', name: 'Blazor & .NET MAUI Hybrid', desc: 'Shared UI across Windows, Android, iOS, and web.', proto: 'REST / JSON' },
      { step: '02 // API', name: 'ASP.NET Core Web API', desc: 'Tenant-scoped endpoints, JWT auth, and RBAC.', proto: 'EF CORE' },
      { step: '03 // ORM', name: 'Entity Framework Core', desc: 'TenantId query filters & concurrency tokens.', proto: 'NPGSQL' },
      { step: '04 // DATA', name: 'PostgreSQL', desc: 'Multi-company & multi-branch relational storage.', proto: '' }
    ],
    notes: ['Isolation: TenantId + RBAC', 'Modules: HRMS · Sales · Purchase · Inventory · E-Commerce']
  },
  ssbhms: {
    title: 'Cross-Platform Hospital & OCR Architecture',
    badge: 'MAUI HYBRID · JWT · SQL',
    layers: [
      { step: '01 // CLIENT', name: '.NET MAUI Hybrid & Blazor', desc: 'Unified OPD, pharmacy, billing, and EMR screens.', proto: 'HTTPS / WS' },
      { step: '02 // API', name: 'ASP.NET Core Web API', desc: 'JWT + RBAC with WebSocket live record-locking.', proto: 'EF CORE' },
      { step: '03 // SERVICES', name: 'OCR & Handwriting', desc: 'Text extraction for prescriptions and medical records.', proto: 'SQL / TCP' },
      { step: '04 // DATA', name: 'PostgreSQL / SQL Server', desc: 'Query-optimized clinical and billing storage.', proto: '' }
    ],
    notes: ['Security: JWT + Role-Based Access', 'Concurrency: WebSocket Record-Locking']
  },
  matchrizz: {
    title: 'Real-Time Messaging & Session Pipeline',
    badge: '.NET · WEBSOCKETS · REDIS',
    layers: [
      { step: '01 // CLIENT', name: 'Blazor WebAssembly', desc: 'Reactive SPA client with live chat and match updates.', proto: 'WS / REST' },
      { step: '02 // API', name: 'ASP.NET Core (.NET)', desc: 'REST APIs paired with persistent real-time sockets.', proto: 'PUB / SUB' },
      { step: '03 // CACHE', name: 'Redis', desc: 'Fast session management and presence caching.', proto: 'NPGSQL' },
      { step: '04 // DATA', name: 'PostgreSQL', desc: 'Persistent user profiles, matches, and message history.', proto: '' }
    ],
    notes: ['Real-Time: WebSocket Live Messaging', 'Caching: Redis Session Management']
  }
};

const archDiagram = document.getElementById('arch-diagram');
const archTabs = document.querySelectorAll('.arch-tab');
const renderArch = key => {
  const data = ARCH_BLUEPRINTS[key];
  if (!archDiagram || !data) return;
  archDiagram.innerHTML = `
    <div class="arch-meta">
      <h3>${data.title}</h3>
      <span>${data.badge}</span>
    </div>
    <div class="arch-flow">
      ${data.layers
      .map(
        (layer, idx) => `
        <div class="arch-node">
          <div class="arch-node-step">${layer.step}</div>
          <h4>${layer.name}</h4>
          <p>${layer.desc}</p>
        </div>${idx < data.layers.length - 1
            ? `<div class="arch-connector" aria-hidden="true"><span class="arch-connector-proto">${layer.proto}</span><span class="arch-connector-arrow">→</span></div>`
            : ''
          }`
      )
      .join('')}
    </div>
    <div class="arch-foot">
      ${data.notes.map(n => `<span><b>✳</b> ${n}</span>`).join('')}
    </div>
  `;
};

if (archDiagram && archTabs.length) {
  renderArch('erp');
  archTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      archTabs.forEach(t => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      renderArch(tab.dataset.arch);
    });
  });
}

/* Contact Form Handler (FormSubmit AJAX + mailto fallback) */
const contactForm = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');
if (contactForm) {
  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const formData = new FormData(contactForm);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const message = String(formData.get('message') || '').trim();

    if (submitBtn) submitBtn.disabled = true;
    if (formStatus) formStatus.textContent = 'Sending...';

    try {
      const response = await fetch('https://formsubmit.co/ajax/adarshbaby200216@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          name,
          email,
          message,
          _subject: `Portfolio Inquiry from ${name}`,
          _captcha: 'false'
        })
      });
      const result = await response.json();
      if (response.ok && (result.success === 'true' || result.success === true)) {
        if (formStatus) formStatus.textContent = 'Message sent ✓';
        contactForm.reset();
      } else {
        throw new Error(result.message || 'Could not send');
      }
    } catch {
      const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
      window.location.href = `mailto:adarshbaby200216@gmail.com?subject=${subject}&body=${body}`;
      if (formStatus) formStatus.textContent = 'Opened email app instead.';
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      setTimeout(() => {
        if (formStatus) formStatus.textContent = '';
      }, 5000);
    }
  });
}

/* Certifications Grid */
const CERTIFICATES = [
  {
    id: 'mern',
    title: 'MERN Full Stack',
    issuer: 'LUMINAR TECHNOLAB',
    date: 'Jan 2025',
    src: 'images/cert-mern.pdf',
    alt: 'MERN Full Stack Certificate — Luminar Technolab'
  },
  {
    id: 'ibm-cloud',
    title: 'IBM Cloud',
    issuer: 'IBM',
    date: 'Cloud Computing',
    src: 'images/cert-ibm.pdf',
    alt: 'IBM Cloud Certificate'
  }
];

const certGrid = document.getElementById('cert-grid');
if (certGrid) {
  certGrid.innerHTML = CERTIFICATES.map(
    (cert, index) => `
      <article class="cert-card" tabindex="0" role="button" data-cert-index="${index}" aria-label="View ${cert.title} certificate">
        <div class="cert-mini-doc" aria-hidden="true">
          <span class="cert-pdf-badge">PDF</span>
          <div class="cert-pdf-lines"><i></i><i></i><i></i></div>
        </div>
        <div class="cert-body">
          <div>
            <div class="cert-issuer">${cert.issuer}</div>
            <h3>${cert.title}</h3>
            <div class="cert-date">${cert.date}</div>
          </div>
          <button class="project-details-btn" type="button">View <span>↗</span></button>
        </div>
      </article>
    `
  ).join('');

  const certItems = CERTIFICATES.map(c => ({ src: c.src, alt: c.alt }));
  certGrid.querySelectorAll('.cert-card').forEach(card => {
    const idx = Number(card.dataset.certIndex);
    const open = () => openLightbox(certItems, idx);
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });
}

(function loadPortfolioProjects() {
  const grid = document.querySelector('#project-grid');
  if (!grid) return;
  let projects = [];

  const escapeHtml = value =>
    String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const visualMarkup = kind => {
    const templates = {
      erp: '<div class="mock-top"><span>northstar / workspace</span><span>●●●</span></div><div class="mock-sidebar"><i></i><i></i><i></i><i></i></div><div class="mock-content"><span class="mock-label">OVERVIEW / PRODUCT</span><div class="mock-title">Business<br>in sync.</div><div class="mock-bars"><i></i><i></i><i></i><i></i><i></i></div></div>',
      match: '<div class="match-window"><div class="match-top">social / connect <span>•••</span></div><div class="match-avatars"><div>m</div><div>+</div><div>r</div></div><div class="match-lines"><i></i><i></i><i></i></div><div class="live-pill"><span></span> LIVE CONNECTION</div></div>',
      hospital: '<div class="medical-card"><div class="med-head"><span>Care / connect</span><span>+</span></div><div class="med-big">Patient<br>first<span>.</span></div><div class="med-row"><span>OPD</span><span>PHARMACY</span><span>RECORDS</span></div><div class="med-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>',
      burger: '<div class="burger-card"><div class="burger-logo">MB<span>✳</span></div><div class="burger-text">GOOD FOOD.<br><em>GOOD MOOD.</em></div><div class="burger-doodle">↗</div><div class="burger-pill">ORDER UP</div></div>'
    };
    return templates[kind] || '<div class="generic-project-art"><span>PROJECT</span><b>✳</b></div>';
  };

  const render = () => {
    grid.innerHTML = projects
      .map((project, index) => {
        const projectName = project.name || project.title || 'Untitled project';
        const projectType = project.type || 'PROJECT';
        const num = String(index + 1).padStart(2, '0');
        const span = project.featured ? ' project-large' : project.wide ? ' project-wide' : '';
        const visual = `<div class="project-visual ${escapeHtml(project.visual || 'generic')}-visual"><span class="project-num-badge">${num}</span>${visualMarkup(project.visual)}<span class="visual-chip">${escapeHtml(projectType.split(' · ')[0])}</span></div>`;

        return `<article class="project-card${span} reveal" tabindex="0" role="button" aria-label="View details for ${escapeHtml(projectName)}" data-project-id="${escapeHtml(project.id)}">${visual}<div class="project-info"><div><div class="project-type">${escapeHtml(projectType)}</div><h3>${escapeHtml(projectName)}</h3><p>${escapeHtml(project.description || '')}</p><div class="tags">${(project.tags || []).map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</div></div><button class="project-details-btn" type="button" aria-label="View details for ${escapeHtml(projectName)}">View details <span>↗</span></button></div></article>`;
      })
      .join('');

    grid.querySelectorAll('.project-card').forEach(card => {
      const project = projects.find(item => item.id === card.dataset.projectId);
      card.addEventListener('click', () => openProjectModal(project));
      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openProjectModal(project);
        }
      });
    });

    grid.querySelectorAll('.reveal').forEach(el =>
      window.portfolioRevealObserver ? window.portfolioRevealObserver.observe(el) : el.classList.add('is-visible')
    );
  };

  const cached = localStorage.getItem('adarsh-portfolio-projects');
  if (cached) {
    try {
      projects = JSON.parse(cached).projects || [];
      if (projects.length) {
        render();
        return;
      }
    } catch {
      /* Fall through to JSON or fallback */
    }
  }

  fetch('./data/projects.json')
    .then(response => {
      if (!response.ok) throw new Error('Could not load JSON');
      return response.json();
    })
    .then(data => {
      projects = Array.isArray(data.projects) && data.projects.length ? data.projects : FALLBACK_PROJECTS;
      render();
    })
    .catch(() => {
      projects = FALLBACK_PROJECTS;
      render();
    });
})();
