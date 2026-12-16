/**
 * Animations — Empresas & Negócios
 * GSAP + ScrollTrigger (carregados via CDN antes deste arquivo)
 * Estilo editorial: sutil, rápido, a serviço do conteúdo.
 */
(function () {
  if (typeof gsap === 'undefined') return;

  // Gate: respeita prefers-reduced-motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);

  // ── Configuração global ───────────────────────────────────────
  gsap.defaults({ ease: 'power2.out' });

  // ── 1. Grids de cards — fade + slide up com stagger ──────────
  const cardSelectors = [
    '.article-card',
    '.card',
    '.card-h',
    '.feat-card',
    '.news-card',
    '.category-card'
  ].join(', ');

  document.querySelectorAll('.section-grid, [data-artigos], .two-col, .three-col, .grid-row').forEach(grid => {
    const cards = grid.querySelectorAll(cardSelectors);
    if (!cards.length) return;
    gsap.from(cards, {
      opacity: 0,
      y: 20,
      duration: 0.42,
      stagger: 0.055,
      scrollTrigger: {
        trigger: grid,
        start: 'top 86%',
        once: true
      }
    });
  });

  // ── 2. Títulos de seção — deslize sutil da esquerda ──────────
  gsap.utils.toArray('.section-title, .section-header h2').forEach(el => {
    gsap.from(el, {
      opacity: 0,
      x: -10,
      duration: 0.35,
      scrollTrigger: {
        trigger: el,
        start: 'top 90%',
        once: true
      }
    });
  });

  // ── 3. Bloco hero / destaque (homepage) ──────────────────────
  const hero = document.querySelector('[data-artigos="hero"], .featured-block, .hero-section');
  if (hero) {
    gsap.from(hero, { opacity: 0, y: 28, duration: 0.55, delay: 0.08 });
  }

  // ── 4. Headings em páginas de artigo ─────────────────────────
  gsap.utils.toArray('.article-body h2, .content-col h2, .artigo-content h2').forEach(el => {
    gsap.from(el, {
      opacity: 0,
      x: -8,
      duration: 0.32,
      scrollTrigger: {
        trigger: el,
        start: 'top 88%',
        once: true
      }
    });
  });

  // ── 5. Imagem hero de artigo ──────────────────────────────────
  const heroImg = document.querySelector('.article-hero-img, .artigo-img-hero, .hero-img');
  if (heroImg) {
    gsap.from(heroImg, { opacity: 0, scale: 1.03, duration: 0.65, ease: 'power1.out', delay: 0.1 });
  }

  // ── 6. Sidebar widgets — entrada escalonada ───────────────────
  gsap.utils.toArray('.sidebar > *, .sidebar-widget').forEach((el, i) => {
    gsap.from(el, {
      opacity: 0,
      y: 16,
      duration: 0.38,
      delay: 0.12 + i * 0.07,
      scrollTrigger: {
        trigger: el,
        start: 'top 92%',
        once: true
      }
    });
  });

  // ── 7. Tags — micro-escala no hover ──────────────────────────
  document.querySelectorAll('.tag, .article-tag, .category-badge').forEach(tag => {
    // Apenas elementos clicáveis
    if (!tag.href && !tag.onclick && tag.tagName !== 'A' && tag.tagName !== 'BUTTON') return;
    tag.addEventListener('mouseenter', () =>
      gsap.to(tag, { scale: 1.06, duration: 0.14 })
    );
    tag.addEventListener('mouseleave', () =>
      gsap.to(tag, { scale: 1, duration: 0.14 })
    );
  });

  // ── 8. Botão WhatsApp flutuante — entrada com spring ─────────
  const wa = document.getElementById('waFloat');
  if (wa) {
    gsap.from(wa, {
      scale: 0,
      opacity: 0,
      duration: 0.38,
      ease: 'back.out(1.6)',
      delay: 1.0
    });
  }

  // ── 9. Banner PS Proteção — fade in no scroll ─────────────────
  document.querySelectorAll('.ps-banner, .cta-block, [class*="banner"]').forEach(el => {
    gsap.from(el, {
      opacity: 0,
      y: 16,
      duration: 0.4,
      scrollTrigger: {
        trigger: el,
        start: 'top 88%',
        once: true
      }
    });
  });

  // ── 10. CTA de artigo — pulse suave no idle ──────────────────
  const cta = document.querySelector('.cta-block, .ps-cta');
  if (cta) {
    // Pulsa uma vez levemente após aparecer
    ScrollTrigger.create({
      trigger: cta,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap.timeline()
          .from(cta, { opacity: 0, y: 20, duration: 0.4 })
          .to(cta, { scale: 1.012, duration: 0.25, ease: 'power1.inOut', yoyo: true, repeat: 1 });
      }
    });
  }

})();
