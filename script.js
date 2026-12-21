/**
 * Oxigê Gases Ltda — Script Principal
 * Interações: Visor Hero, Lightbox, Filtros de Catálogo, Tabs CO₂/Eventos,
 * Scroll Reveal, Scroll-Spy, Busca de Cidades, Calculadora Medicinal e Orçamento WhatsApp
 */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '5531986494668';
  const RESIDUAL_SAFETY_PRESSURE = 10; // kgf/cm² (margem de segurança padrão)

  function buildWhatsAppUrl(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function parseDecimal(raw) {
    if (typeof raw !== 'string') return NaN;
    const normalized = raw.trim().replace(',', '.');
    if (!normalized) return NaN;
    return Number(normalized);
  }

  function formatIntBR(value) {
    return Math.round(value).toLocaleString('pt-BR');
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function initFooterYear() {
    const yearEl = document.getElementById('currentYear');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /**
   * Animação progressiva suave ao rolar a página.
   */
  function initScrollReveal() {
    const targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    document.documentElement.classList.add('has-motion');

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /**
   * Scroll-Spy no menu superior e controle do botão Voltar ao Topo.
   */
  function initScrollSpyAndBackToTop() {
    const navLinks = Array.from(document.querySelectorAll('.nav__link'));
    const backToTopBtn = document.getElementById('backToTopBtn');

    const trackedSections = navLinks
      .map((link) => {
        const href = link.getAttribute('href') || '';
        const target = href.startsWith('#') ? document.querySelector(href) : null;
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    function updateOnScroll() {
      const scrollY = window.scrollY || window.pageYOffset;

      if (backToTopBtn) {
        backToTopBtn.hidden = scrollY < 500;
      }

      if (!trackedSections.length) return;

      const anchorOffset = 140;
      let current = null;

      trackedSections.forEach(({ link, target }) => {
        const top = target.getBoundingClientRect().top + scrollY;
        if (scrollY + anchorOffset >= top) {
          current = link;
        }
      });

      // Garante destaque em Localização ao chegar no final da página
      if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 40) {
        current = trackedSections[trackedSections.length - 1].link;
      }

      navLinks.forEach((link) => {
        const isActive = link === current;
        link.classList.toggle('is-active', isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    window.addEventListener('scroll', updateOnScroll, { passive: true });
    updateOnScroll();
  }

  /**
   * Modal Lightbox para ampliar fotos dos produtos, Hero e CO₂.
   */
  function initLightbox() {
    const lightbox = document.getElementById('mediaLightbox');
    const backdrop = document.getElementById('lightboxBackdrop');
    const closeBtn = document.getElementById('lightboxClose');
    const imgEl = document.getElementById('lightboxImg');
    const titleEl = document.getElementById('lightboxTitle');
    const descEl = document.getElementById('lightboxDesc');
    const waBtn = document.getElementById('lightboxWaBtn');

    if (!lightbox || !imgEl || !titleEl || !descEl || !waBtn) return null;

    let lastTrigger = null;

    function openLightbox({ src, alt, title, desc, waText }, triggerEl) {
      lastTrigger = triggerEl || document.activeElement;
      imgEl.src = src;
      imgEl.alt = alt || title || 'Oxigê Gases';
      titleEl.textContent = title || 'Oxigê Gases';
      descEl.textContent = desc || '';
      waBtn.href = buildWhatsAppUrl(
        waText || 'Olá, Oxigê Gases! Gostaria de solicitar um orçamento.'
      );
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (backdrop) backdrop.addEventListener('click', closeLightbox);

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !lightbox.hidden) {
        closeLightbox();
      }
    });

    document.querySelectorAll('.lightbox-trigger').forEach((btn) => {
      const payload = {
        src: btn.getAttribute('data-src'),
        title: btn.getAttribute('data-title'),
        desc: btn.getAttribute('data-desc'),
        waText: btn.getAttribute('data-wa')
      };

      btn.addEventListener('click', () => openLightbox(payload, btn));

      const cardMedia = btn.closest('.product-card__media');
      const cardImg = cardMedia ? cardMedia.querySelector('img') : null;
      if (cardImg) {
        cardImg.addEventListener('click', () => openLightbox(payload, btn));
      }
    });

    return { openLightbox };
  }

  /**
   * Visor interativo do Hero com crossfade suave, miniaturas e rotação automática.
   */
  function initHeroShowcase(lightboxApi) {
    const showcase = document.getElementById('heroShowcase');
    const mainImg = document.getElementById('heroMainImg');
    const zoomBtn = document.getElementById('heroZoomBtn');
    const thumbs = Array.from(document.querySelectorAll('.hero-thumb'));

    if (!showcase || !mainImg || !thumbs.length) return;

    let activeIndex = 0;
    let switchTimer = null;
    let autoTimer = null;

    function selectSlide(index) {
      const safeIndex = ((index % thumbs.length) + thumbs.length) % thumbs.length;
      const thumb = thumbs[safeIndex];
      activeIndex = safeIndex;

      thumbs.forEach((btn, i) => {
        const active = i === safeIndex;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      const nextSrc = thumb.getAttribute('data-src');
      const nextAlt = thumb.getAttribute('data-alt') || '';

      if (mainImg.getAttribute('src') === nextSrc) return;

      window.clearTimeout(switchTimer);
      mainImg.classList.add('is-switching');

      switchTimer = window.setTimeout(() => {
        if (nextSrc) mainImg.src = nextSrc;
        mainImg.alt = nextAlt;
        mainImg.classList.remove('is-switching');
      }, 170);
    }

    thumbs.forEach((thumb, idx) => {
      thumb.addEventListener('click', () => {
        selectSlide(idx);
        stopAuto();
      });
    });

    function startAuto() {
      const prefersReduced =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;
      stopAuto();
      autoTimer = window.setInterval(() => {
        selectSlide(activeIndex + 1);
      }, 5500);
    }

    function stopAuto() {
      if (autoTimer) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    showcase.addEventListener('mouseenter', stopAuto);
    showcase.addEventListener('mouseleave', startAuto);
    showcase.addEventListener('focusin', stopAuto);

    if (zoomBtn && lightboxApi) {
      const openActiveInLightbox = () => {
        const activeThumb = thumbs[activeIndex];
        const title = activeThumb.getAttribute('data-title') || 'Oxigê Gases';
        lightboxApi.openLightbox(
          {
            src: activeThumb.getAttribute('data-src'),
            alt: activeThumb.getAttribute('data-alt'),
            title,
            desc: activeThumb.getAttribute('data-desc'),
            waText: `Olá, Oxigê Gases! Gostaria de solicitar um orçamento para ${title}.`
          },
          zoomBtn
        );
      };

      zoomBtn.addEventListener('click', openActiveInLightbox);
      mainImg.style.cursor = 'zoom-in';
      mainImg.addEventListener('click', openActiveInLightbox);
    }

    startAuto();
  }

  /**
   * Filtros instantâneos por categoria no catálogo de produtos.
   */
  function initCatalogFilters() {
    const filterButtons = document.querySelectorAll('.filter-chip');
    const cards = document.querySelectorAll('#productsGrid .product-card');
    if (!filterButtons.length || !cards.length) return;

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter') || 'all';

        filterButtons.forEach((b) => {
          const isMatch = b === btn;
          b.classList.toggle('is-active', isMatch);
          b.setAttribute('aria-pressed', String(isMatch));
        });

        cards.forEach((card) => {
          const categories = (card.getAttribute('data-category') || '').split(/\s+/);
          const show = filter === 'all' || categories.includes(filter);
          card.classList.toggle('is-filtered-out', !show);
          if (show) {
            card.classList.add('is-visible');
          }
        });
      });
    });
  }

  /**
   * Tabs interativas da seção Soluções Especiais (Água com Gás, Eventos e BioCO₂).
   */
  function initSpotlightTabs(lightboxApi) {
    const tabs = Array.from(document.querySelectorAll('.spotlight-tab'));
    const imgEl = document.getElementById('spotlightImg');
    const zoomBtn = document.getElementById('spotlightZoomBtn');
    const titleEl = document.getElementById('spotlightTitle');
    const textEl = document.getElementById('spotlightText');
    const waBtn = document.getElementById('spotlightWaBtn');

    if (!tabs.length || !imgEl || !titleEl || !textEl || !waBtn) return;

    let activeTab = tabs[0];
    let switchTimer = null;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeTab = tab;
        tabs.forEach((t) => {
          const isMatch = t === tab;
          t.classList.toggle('is-active', isMatch);
          t.setAttribute('aria-selected', String(isMatch));
        });

        const nextImg = tab.getAttribute('data-img');
        const nextAlt = tab.getAttribute('data-alt') || '';
        const nextTitle = tab.getAttribute('data-title') || '';
        const nextText = tab.getAttribute('data-text') || '';
        const nextWa = tab.getAttribute('data-wa') || '';

        titleEl.textContent = nextTitle;
        textEl.textContent = nextText;
        waBtn.href = buildWhatsAppUrl(nextWa);

        if (nextImg && imgEl.getAttribute('src') !== nextImg) {
          window.clearTimeout(switchTimer);
          imgEl.classList.add('is-switching');
          switchTimer = window.setTimeout(() => {
            imgEl.src = nextImg;
            imgEl.alt = nextAlt;
            imgEl.classList.remove('is-switching');
          }, 160);
        }
      });
    });

    if (zoomBtn && lightboxApi) {
      const openSpotlightLightbox = () => {
        lightboxApi.openLightbox(
          {
            src: activeTab.getAttribute('data-img'),
            alt: activeTab.getAttribute('data-alt'),
            title: activeTab.getAttribute('data-title'),
            desc: activeTab.getAttribute('data-text'),
            waText: activeTab.getAttribute('data-wa')
          },
          zoomBtn
        );
      };

      zoomBtn.addEventListener('click', openSpotlightLightbox);
      imgEl.style.cursor = 'zoom-in';
      imgEl.addEventListener('click', openSpotlightLightbox);
    }
  }

  /**
   * Busca rápida de cidades atendidas na seção de cobertura.
   */
  function initCitySearch() {
    const input = document.getElementById('citySearchInput');
    const listItems = Array.from(document.querySelectorAll('#cityList li'));
    const fallbackBox = document.getElementById('cityFallback');
    const fallbackBtn = document.getElementById('cityFallbackBtn');

    if (!input || !listItems.length || !fallbackBox || !fallbackBtn) return;

    function filterCities() {
      const rawQuery = input.value.trim();
      const query = normalizeText(rawQuery);
      let visibleCount = 0;

      listItems.forEach((item) => {
        const keywords = normalizeText(item.getAttribute('data-city') || item.textContent);
        const match = !query || keywords.includes(query);
        item.hidden = !match;
        if (match) visibleCount += 1;
      });

      fallbackBox.hidden = visibleCount > 0;
      const cityLabel = rawQuery ? ` para ${rawQuery}` : '';
      fallbackBtn.href = buildWhatsAppUrl(
        `Olá, Oxigê Gases! Gostaria de consultar o atendimento e entrega${cityLabel}.`
      );
    }

    input.addEventListener('input', filterCities);
  }

  /**
   * Controle do menu hambúrguer responsivo.
   */
  function initMobileMenu() {
    const toggleBtn = document.getElementById('menuToggle');
    const drawer = document.getElementById('mobileDrawer');
    if (!toggleBtn || !drawer) return;

    function setMenuState(isOpen) {
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      toggleBtn.setAttribute(
        'aria-label',
        isOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'
      );
      drawer.hidden = !isOpen;
    }

    toggleBtn.addEventListener('click', () => {
      const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      setMenuState(!isExpanded);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuState(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        setMenuState(false);
        toggleBtn.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && !drawer.hidden) {
        setMenuState(false);
      }
    });
  }

  /**
   * Links secundários dos cards e aplicações:
   * rolam até #orcamento, pré-selecionam a categoria e focam o campo Nome.
   */
  function initProductQuoteTriggers() {
    const triggers = document.querySelectorAll('.quote-trigger');
    const quoteSection = document.getElementById('orcamento');
    const needSelect = document.getElementById('quoteNeed');
    const nameInput = document.getElementById('quoteName');

    if (!triggers.length || !quoteSection || !needSelect) return;

    triggers.forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        const category = btn.getAttribute('data-category');
        if (category) {
          needSelect.value = category;
          needSelect.classList.remove('is-invalid');
          const needError = document.getElementById('quoteNeedError');
          if (needError) needError.textContent = '';
        }

        quoteSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        window.setTimeout(() => {
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 450);
      });
    });
  }

  /**
   * Calculadora de Autonomia de Oxigênio Medicinal (com reserva residual de 10 kgf/cm²).
   */
  function initOxygenCalculator() {
    const cylinderSelect = document.getElementById('calcCylinder');
    const cylinderPills = document.querySelectorAll('.cylinder-pill');
    const pressureInput = document.getElementById('calcPressure');
    const flowInput = document.getElementById('calcFlow');
    const pressureDecBtn = document.getElementById('pressureDec');
    const pressureIncBtn = document.getElementById('pressureInc');

    const pressurePercentHint = document.getElementById('pressurePercentHint');
    const pressureMeterFill = document.getElementById('pressureMeterFill');
    const cylinderGaugeFill = document.getElementById('cylinderGaugeFill');
    const cylinderGaugePct = document.getElementById('cylinderGaugePct');

    const resultCard = document.getElementById('calcResultCard');
    const timeDisplay = document.getElementById('calcTimeDisplay');
    const daysDisplay = document.getElementById('calcDaysDisplay');
    const volumeDisplay = document.getElementById('calcVolumeDisplay');
    const minutesDisplay = document.getElementById('calcMinutesDisplay');
    const okAlert = document.getElementById('calcOkAlert');
    const lowAlert = document.getElementById('calcLowAlert');
    const whatsappBtn = document.getElementById('calcWhatsappBtn');

    if (
      !cylinderSelect ||
      !pressureInput ||
      !flowInput ||
      !resultCard ||
      !timeDisplay ||
      !whatsappBtn
    ) {
      return;
    }

    function syncCylinderPills(selectedVolume) {
      cylinderPills.forEach((pill) => {
        const isMatch = pill.getAttribute('data-volume') === String(selectedVolume);
        pill.classList.toggle('is-active', isMatch);
        pill.setAttribute('aria-pressed', String(isMatch));
      });
    }

    function formatAutonomy(totalMinutes) {
      const roundedMinutes = Math.max(0, Math.round(totalMinutes));
      const hours = Math.floor(roundedMinutes / 60);
      const mins = roundedMinutes % 60;
      const paddedMins = String(mins).padStart(2, '0');
      const mainLabel = `${hours}h ${paddedMins}min`;

      let daysLabel = 'Reserva técnica atingida — solicite a reposição';
      if (roundedMinutes > 0 && hours < 24) {
        daysLabel = 'Menos de 24 horas de uso contínuo';
      } else if (hours >= 24) {
        const days = Math.floor(hours / 24);
        const remHours = hours % 24;
        const dayWord = days === 1 ? 'dia' : 'dias';
        const hourWord = remHours === 1 ? 'hora' : 'horas';
        daysLabel =
          remHours > 0
            ? `Aprox. ${days} ${dayWord} e ${remHours} ${hourWord} de uso contínuo`
            : `Aprox. ${days} ${dayWord} de uso contínuo`;
      }

      return { roundedMinutes, mainLabel, daysLabel };
    }

    function updateCalculation() {
      const hydraulicVolume = parseFloat(cylinderSelect.value) || 40;
      syncCylinderPills(hydraulicVolume);

      const rawPressure = parseDecimal(pressureInput.value);
      const pressure = Number.isNaN(rawPressure) ? 0 : clamp(rawPressure, 0, 200);

      const usefulPressure =
        pressure <= RESIDUAL_SAFETY_PRESSURE ? 0 : pressure - RESIDUAL_SAFETY_PRESSURE;

      const rawFlow = parseDecimal(flowInput.value);
      const flow =
        Number.isNaN(rawFlow) || rawFlow <= 0 ? 0.5 : clamp(rawFlow, 0.5, 15);

      const availableVolumeL = hydraulicVolume * usefulPressure;
      const autonomyMinutes = availableVolumeL / flow;

      const { roundedMinutes, mainLabel, daysLabel } = formatAutonomy(autonomyMinutes);

      const pressurePct = clamp(Math.round((pressure / 200) * 100), 0, 100);
      if (pressurePercentHint) {
        pressurePercentHint.textContent = `${pressurePct}% da carga`;
      }
      if (cylinderGaugeFill) {
        cylinderGaugeFill.style.height = `${pressurePct}%`;
      }
      if (cylinderGaugePct) {
        cylinderGaugePct.textContent = `${pressurePct}%`;
      }

      const isLow = pressure <= 50 || autonomyMinutes < 360;

      if (pressureMeterFill) {
        pressureMeterFill.style.width = `${pressurePct}%`;
        pressureMeterFill.style.background = isLow
          ? 'linear-gradient(90deg, #F59E0B 0%, #D97706 100%)'
          : 'linear-gradient(90deg, #10B981 0%, #166534 100%)';
      }

      timeDisplay.textContent = mainLabel;
      if (daysDisplay) daysDisplay.textContent = daysLabel;
      if (volumeDisplay) volumeDisplay.textContent = `${formatIntBR(availableVolumeL)} L`;
      if (minutesDisplay) minutesDisplay.textContent = `${formatIntBR(roundedMinutes)} min`;

      resultCard.classList.toggle('is-low', isLow);
      resultCard.classList.toggle('is-adequate', !isLow);

      if (lowAlert) lowAlert.hidden = !isLow;
      if (okAlert) okAlert.hidden = isLow;

      const selectedOption = cylinderSelect.options[cylinderSelect.selectedIndex];
      const cylinderLabel = selectedOption
        ? selectedOption.getAttribute('data-label') || selectedOption.textContent.trim()
        : `${hydraulicVolume} Litros`;

      const flowFormatted = String(flow).replace('.', ',');
      const waMessage =
        `Olá, Oxigê Gases! Simulei na Calculadora Medicinal e gostaria de pedir uma recarga / troca:\n` +
        `• Cilindro: ${cylinderLabel}\n` +
        `• Pressão atual: ${pressure} kgf/cm²\n` +
        `• Fluxo prescrito: ${flowFormatted} L/min\n` +
        `• Tempo restante estimado: ${mainLabel} (${formatIntBR(availableVolumeL)} L úteis)`;

      whatsappBtn.href = buildWhatsAppUrl(waMessage);
    }

    function adjustPressure(delta) {
      const current = parseDecimal(pressureInput.value);
      const safeCurrent = Number.isNaN(current) ? 0 : current;
      const next = clamp(safeCurrent + delta, 0, 200);
      pressureInput.value = String(next);
      updateCalculation();
    }

    cylinderPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const volume = pill.getAttribute('data-volume');
        if (volume) {
          cylinderSelect.value = volume;
          updateCalculation();
        }
      });
    });

    document.querySelectorAll('.cylinder-preset').forEach((presetBtn) => {
      presetBtn.addEventListener('click', () => {
        const volume = presetBtn.getAttribute('data-volume');
        const calcSection = document.getElementById('calculadora');
        if (volume) {
          cylinderSelect.value = volume;
          updateCalculation();
        }
        if (calcSection) {
          calcSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    if (pressureDecBtn) {
      pressureDecBtn.addEventListener('click', () => adjustPressure(-10));
    }

    if (pressureIncBtn) {
      pressureIncBtn.addEventListener('click', () => adjustPressure(10));
    }

    cylinderSelect.addEventListener('change', updateCalculation);

    pressureInput.addEventListener('input', updateCalculation);
    pressureInput.addEventListener('blur', () => {
      const val = parseDecimal(pressureInput.value);
      pressureInput.value = String(Number.isNaN(val) ? 0 : clamp(val, 0, 200));
      updateCalculation();
    });

    flowInput.addEventListener('input', updateCalculation);
    flowInput.addEventListener('blur', () => {
      const val = parseDecimal(flowInput.value);
      const clamped = Number.isNaN(val) ? 2 : clamp(val, 0.5, 15);
      flowInput.value = String(clamped).replace('.', ',');
      updateCalculation();
    });

    updateCalculation();
  }

  /**
   * Formulário de Orçamento Rápido -> Validação dos 3 campos, chips opcionais e abertura do WhatsApp.
   */
  function initQuoteForm() {
    const form = document.getElementById('quoteForm');
    if (!form) return;

    const chips = Array.from(form.querySelectorAll('.quote-chip'));

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const group = chip.getAttribute('data-group');
        if (group === 'urgency') {
          chip.classList.toggle('is-active');
        } else if (group) {
          chips
            .filter((c) => c.getAttribute('data-group') === group)
            .forEach((c) => c.classList.toggle('is-active', c === chip));
        }
      });
    });

    const fields = [
      {
        input: document.getElementById('quoteName'),
        errorEl: document.getElementById('quoteNameError'),
        message: 'Informe seu nome ou o nome da empresa.'
      },
      {
        input: document.getElementById('quoteNeed'),
        errorEl: document.getElementById('quoteNeedError'),
        message: 'Selecione o que você precisa.'
      },
      {
        input: document.getElementById('quoteLocation'),
        errorEl: document.getElementById('quoteLocationError'),
        message: 'Informe seu bairro e cidade para entrega.'
      }
    ];

    const feedbackEl = document.getElementById('quoteSuccessFeedback');

    function clearFieldError(field) {
      if (!field.input) return;
      field.input.classList.remove('is-invalid');
      if (field.errorEl) field.errorEl.textContent = '';
    }

    fields.forEach((field) => {
      if (!field.input) return;
      const eventName = field.input.tagName === 'SELECT' ? 'change' : 'input';
      field.input.addEventListener(eventName, () => clearFieldError(field));
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalid = null;

      fields.forEach((field) => {
        if (!field.input) return;
        const value = field.input.value.trim();
        if (!value) {
          field.input.classList.add('is-invalid');
          if (field.errorEl) field.errorEl.textContent = field.message;
          if (!firstInvalid) firstInvalid = field.input;
        } else {
          clearFieldError(field);
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const name = fields[0].input.value.trim();
      const need = fields[1].input.value.trim();
      const location = fields[2].input.value.trim();

      const activeDetails = chips
        .filter((chip) => chip.classList.contains('is-active'))
        .map((chip) => chip.getAttribute('data-value'))
        .filter(Boolean);

      const detailsLine = activeDetails.length
        ? `\n• Detalhes: ${activeDetails.join(' | ')}`
        : '';

      const waMessage =
        `Olá, Oxigê Gases! Gostaria de solicitar um orçamento rápido:\n` +
        `• Nome / Empresa: ${name}\n` +
        `• Necessidade: ${need}\n` +
        `• Bairro / Cidade: ${location}` +
        detailsLine;

      const url = buildWhatsAppUrl(waMessage);
      window.open(url, '_blank', 'noopener,noreferrer');

      if (feedbackEl) {
        feedbackEl.hidden = false;
        feedbackEl.innerHTML =
          `Mensagem preparada! Caso o WhatsApp não tenha aberto automaticamente, ` +
          `<a href="${url}" target="_blank" rel="noopener noreferrer" style="text-decoration: underline;">clique aqui para enviar</a>.`;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initIcons();
    initFooterYear();
    initScrollReveal();
    initScrollSpyAndBackToTop();
    const lightboxApi = initLightbox();
    initHeroShowcase(lightboxApi);
    initCatalogFilters();
    initSpotlightTabs(lightboxApi);
    initCitySearch();
    initMobileMenu();
    initProductQuoteTriggers();
    initOxygenCalculator();
    initQuoteForm();
  });
})();
