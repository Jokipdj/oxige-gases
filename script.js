/**
 * Oxigê Gases Ltda — Script Principal
 * Interações: Visor Hero, Lightbox, Tabs CO₂/Eventos, Scroll Reveal,
 * Menu Mobile, Calculadora de Autonomia e Orçamento WhatsApp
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
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /**
   * Modal Lightbox para ampliar fotos dos produtos e do Hero.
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

    // Triggers dos cards de produto (botão ampliar + clique na própria imagem)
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
   * Visor interativo do Hero com crossfade suave, miniaturas e rotação opcional.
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
   * Tabs interativas da seção Soluções Especiais (Água com Gás, Eventos e BioCO₂).
   */
  function initSpotlightTabs() {
    const tabs = document.querySelectorAll('.spotlight-tab');
    const imgEl = document.getElementById('spotlightImg');
    const titleEl = document.getElementById('spotlightTitle');
    const textEl = document.getElementById('spotlightText');
    const waBtn = document.getElementById('spotlightWaBtn');

    if (!tabs.length || !imgEl || !titleEl || !textEl || !waBtn) return;

    let switchTimer = null;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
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
   * Formulário de Orçamento Rápido -> Validação dos 3 campos e abertura do WhatsApp.
   */
  function initQuoteForm() {
    const form = document.getElementById('quoteForm');
    if (!form) return;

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

      const waMessage =
        `Olá, Oxigê Gases! Gostaria de solicitar um orçamento rápido:\n` +
        `• Nome / Empresa: ${name}\n` +
        `• Necessidade: ${need}\n` +
        `• Bairro / Cidade: ${location}`;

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
    const lightboxApi = initLightbox();
    initHeroShowcase(lightboxApi);
    initSpotlightTabs();
    initMobileMenu();
    initProductQuoteTriggers();
    initOxygenCalculator();
    initQuoteForm();
  });
})();
