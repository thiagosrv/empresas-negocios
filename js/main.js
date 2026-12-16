// ===== DATA NO HEADER =====
(function () {
  const el = document.getElementById('headerDate');
  if (!el) return;
  const now = new Date();
  const opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const fmt = now.toLocaleDateString('pt-BR', opts);
  // Capitaliza primeira letra
  el.textContent = fmt.charAt(0).toUpperCase() + fmt.slice(1);
})();

// ===== HAMBURGER MENU =====
const hamburger = document.getElementById('hamburger');
const mainNav = document.getElementById('mainNav');

if (hamburger && mainNav) {
  hamburger.addEventListener('click', () => {
    mainNav.classList.toggle('nav-mobile-open');
    const spans = hamburger.querySelectorAll('span');
    spans.forEach(s => s.style.opacity = mainNav.classList.contains('nav-mobile-open') ? '.5' : '1');
  });
}

// ===== "MAIS" DROPDOWN =====
(function () {
  const btn = document.getElementById('navMoreBtn');
  const dropdown = document.getElementById('navDropdown');
  if (!btn || !dropdown) return;

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    const isOpen = dropdown.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen);
    btn.textContent = isOpen ? 'Mais ▴' : 'Mais ▾';
  });

  // Close on outside click
  document.addEventListener('click', function () {
    dropdown.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = 'Mais ▾';
  });

  // Close on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      dropdown.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.textContent = 'Mais ▾';
    }
  });
})();

// ===== ACTIVE NAV LINK =====
(function () {
  const path = location.pathname.split('/').pop() || 'index.html';
  let hasActiveInDropdown = false;
  document.querySelectorAll('.main-nav a').forEach(a => {
    const href = a.getAttribute('href').split('/').pop();
    const isActive = href === path;
    a.classList.toggle('active', isActive);
    if (isActive && a.closest('.nav-dropdown')) hasActiveInDropdown = true;
  });
  // Highlight "Mais" button if active page is inside dropdown
  if (hasActiveInDropdown) {
    const btn = document.getElementById('navMoreBtn');
    if (btn) btn.classList.add('active');
  }
})();

// ===== NEWSLETTER — Brevo (Sendinblue) =====
// Preencha com suas credenciais do Brevo (brevo.com → Settings → API Keys)
var BREVO_API_KEY = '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';
var BREVO_LIST_ID = 10; // Lista "Newsletter Empresas e Negocios" (ID 10)

async function handleNewsletter(e) {
  e.preventDefault();
  const form  = e.target;
  const input = form.querySelector('input[type="email"]');
  const btn   = form.querySelector('button[type="submit"]');
  const email = (input.value || '').trim();

  if (!email) return;

  // Validação básica antes de disparar a requisição
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast('⚠️', 'Por favor, insira um e-mail válido.');
    input.focus();
    return;
  }

  // Estado de carregamento
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Enviando…';

  try {
    const res = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email: email,
        listIds: [BREVO_LIST_ID],
        updateEnabled: true,
        attributes: { SOURCE: 'site-empresasenegocios' }
      })
    });

    if (res.status === 201 || res.status === 204) {
      showToast('✅', 'Inscrição confirmada! Verifique seu e-mail.');
      input.value = '';
    } else if (res.status === 400) {
      const data = await res.json().catch(() => ({}));
      if (data.code === 'duplicate_parameter') {
        showToast('ℹ️', 'Este e-mail já está inscrito na newsletter.');
      } else {
        showToast('⚠️', 'E-mail inválido. Confira e tente novamente.');
      }
    } else {
      showToast('❌', 'Não foi possível inscrever agora. Tente em instantes.');
    }
  } catch (_) {
    showToast('❌', 'Sem conexão. Verifique sua internet e tente novamente.');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

// Validação de e-mail em tempo real (ao sair do campo)
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('form[onsubmit*="handleNewsletter"] input[type="email"]').forEach(function (input) {
    input.addEventListener('blur', function () {
      if (!input.value) return;
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value);
      input.style.borderColor = valid ? '' : '#dc2626';
      input.style.outline     = valid ? '' : '1px solid #dc2626';
    });
    input.addEventListener('input', function () {
      input.style.borderColor = '';
      input.style.outline     = '';
    });
  });
});

// ===== TOAST =====
function showToast(icon, msg) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  const toastIcon = toast.querySelector('.toast-icon');
  if (!toast) return;
  toastMsg.textContent = msg;
  toastIcon.textContent = icon;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4000);
}

// ===== BACK TO TOP =====
const backToTop = document.getElementById('backToTop');
if (backToTop) {
  window.addEventListener('scroll', () => {
    backToTop.classList.toggle('visible', window.scrollY > 400);
  });
  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ===== SCROLL-SPY NO SUMÁRIO =====
(function () {
  var toc = document.querySelector('[aria-label="Sumário do artigo"]');
  if (!toc) return;

  var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
  if (!links.length) return;

  // CSS do estado ativo — usa !important para sobrescrever o color inline dos links
  var sStyle = document.createElement('style');
  sStyle.textContent = [
    '[aria-label="Sumário do artigo"] a {',
    '  color: #888 !important;',
    '  transition: color .22s, font-weight .1s;',
    '}',
    '[aria-label="Sumário do artigo"] a.sumario-ativo {',
    '  color: var(--accent, #C0392B) !important;',
    '  font-weight: 700;',
    '}'
  ].join('\n');
  document.head.appendChild(sStyle);

  function setAtivo(id) {
    links.forEach(function (a) {
      a.classList.toggle('sumario-ativo', a.getAttribute('href') === '#' + id);
    });
  }

  // Mapeia ids a partir dos links do sumário
  var headings = links.reduce(function (acc, a) {
    var id = a.getAttribute('href').slice(1);
    var el = document.getElementById(id);
    if (el) acc.push(el);
    return acc;
  }, []);

  if (!headings.length) return;

  // Ativa o primeiro por padrão (antes de qualquer scroll)
  setAtivo(headings[0].id);

  // rootMargin: janela de detecção = entre 15% e 60% do topo do viewport
  var obs = new IntersectionObserver(function (entries) {
    // Pega o último heading visível na zona (evita flickering com múltiplos simultâneos)
    var visible = entries.filter(function (e) { return e.isIntersecting; });
    if (visible.length) {
      setAtivo(visible[visible.length - 1].target.id);
    }
  }, { rootMargin: '-15% 0% -60% 0%', threshold: 0 });

  headings.forEach(function (h) { obs.observe(h); });
})();

// ===== READING PROGRESS =====
const progressBar = document.getElementById('readingProgress');
if (progressBar) {
  window.addEventListener('scroll', () => {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? (window.scrollY / docH) * 100 : 0;
    progressBar.style.width = pct + '%';
  });
}

// ===== TICKER =====
(function () {
  const track = document.getElementById('tickerTrack');
  if (!track) return;
  // Duplica para loop contínuo
  track.innerHTML += track.innerHTML;
})();

// ===== LAZY IMAGE FALLBACK =====
document.querySelectorAll('img').forEach(img => {
  img.addEventListener('error', function () {
    this.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect fill="%23e8e8e8" width="400" height="200"/><text fill="%23999" font-family="Arial" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".35em">Imagem indisponível</text></svg>';
    this.alt = 'Imagem indisponível';
  });
});

// ===== MOBILE BOTTOM NAV =====
(function() {
  var nav = document.createElement('nav');
  nav.className = 'mobile-bottom-nav';
  var base = window.location.pathname.includes('/pages/') ? '' : 'pages/';
  var path = window.location.pathname;

  var items = [
    { href: base === '' ? 'index.html' : '../index.html', icon: '🏠', label: 'Início' },
    { href: base + 'novidades.html', icon: '📰', label: 'Notícias' },
    { href: base + 'vagas.html', icon: '💼', label: 'Vagas' },
    { href: base + 'tempo.html', icon: '🌤️', label: 'Tempo' },
    { href: base + 'noticias-locais.html', icon: '📍', label: 'Local' },
  ];

  nav.innerHTML = items.map(function(item) {
    var isActive = path.toLowerCase().includes(item.label.toLowerCase()) ||
      (item.label === 'Início' && (path === '/' || path.endsWith('index.html')));
    return '<a href="' + item.href + '" class="' + (isActive ? 'active' : '') + '">' +
      '<span class="nav-icon">' + item.icon + '</span>' +
      '<span>' + item.label + '</span>' +
      '</a>';
  }).join('');

  document.body.appendChild(nav);
})();

// ===== WHATSAPP FLUTUANTE =====
(function () {
  // Páginas e palavras-chave relacionadas a facilities/portaria → número comercial especializado
  var facilitiesPages = [
    'servicos.html', 'campinas.html', 'guia-seguranca-americana.html',
    'portaria', 'facilities', 'controle-acesso', 'terceirizacao'
  ];
  var path = window.location.pathname + window.location.href;
  var isFacilities = facilitiesPages.some(function (kw) { return path.indexOf(kw) !== -1; });

  var number  = isFacilities ? '5519999115496' : '5519999115496';
  var message = isFacilities
    ? 'Olá! Vi o site Empresas & Negócios e gostaria de saber mais sobre portaria e facilities para minha empresa.'
    : 'Olá! Vim pelo site Empresas & Negócios e gostaria de mais informações.';

  var btn = document.createElement('a');
  btn.id = 'waFloat';
  btn.href = 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
  btn.target = '_blank';
  btn.rel = 'noopener noreferrer';
  btn.setAttribute('aria-label', 'Fale conosco pelo WhatsApp');
  btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.554 4.103 1.524 5.823L.057 23.428a.75.75 0 0 0 .915.915l5.605-1.467A11.95 11.95 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.71 9.71 0 0 1-4.953-1.355l-.355-.211-3.676.963.98-3.579-.232-.368A9.712 9.712 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z"/></svg>';

  btn.style.cssText = [
    'position:fixed', 'bottom:24px', 'right:24px', 'z-index:9999',
    'background:#25D366', 'color:#fff', 'width:56px', 'height:56px',
    'border-radius:50%', 'display:flex', 'align-items:center', 'justify-content:center',
    'box-shadow:0 4px 16px rgba(37,211,102,0.45)', 'text-decoration:none',
    'transition:transform .2s, box-shadow .2s', 'cursor:pointer'
  ].join(';');

  btn.addEventListener('mouseenter', function () {
    this.style.transform = 'scale(1.1)';
    this.style.boxShadow = '0 6px 24px rgba(37,211,102,0.6)';
  });
  btn.addEventListener('mouseleave', function () {
    this.style.transform = 'scale(1)';
    this.style.boxShadow = '0 4px 16px rgba(37,211,102,0.45)';
  });

  document.body.appendChild(btn);

  // Ajusta posição no mobile para não ficar sob o bottom nav (~56px)
  var waStyle = document.createElement('style');
  waStyle.textContent = '@media (max-width:768px){#waFloat{bottom:76px!important}}';
  document.head.appendChild(waStyle);
})();
