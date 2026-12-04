  $(function () {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Boot sequence tied to real page load time
    const startedAt = window.__portfolioStart || performance.now();
    const $loader = $('#bootLoader');
    const $progress = $('#bootProgress');
    const $percent = $('#bootPercent');
    const $elapsed = $('#bootElapsed');
    const $bootStatus = $('#bootStatus');
    const bootMessages = [
      'CONNECTING MODULES',
      'CALIBRATING INTERFACE',
      'LOADING PORTFOLIO DATA',
      'SYSTEM READY'
    ];

    let bootFinished = false;
    let bootTick = 0;

    const bootTimer = setInterval(function () {
      if (bootFinished) return;

      const elapsed = (performance.now() - startedAt) / 1000;
      const progress = Math.min(94, 8 + elapsed * 13);

      $progress.css('width', `${progress}%`);
      $percent.text(`${Math.floor(progress).toString().padStart(2, '0')}%`);
      $elapsed.text(`${elapsed.toFixed(2)} SEC`);

      const nextMessage = Math.min(2, Math.floor(elapsed / 1.1));
      if (nextMessage !== bootTick) {
        bootTick = nextMessage;
        $bootStatus.text(bootMessages[bootTick]);
      }
    }, 80);

    function finishBoot() {
      if (bootFinished) return;
      bootFinished = true;
      clearInterval(bootTimer);

      const loadSeconds = (performance.now() - startedAt) / 1000;
      $progress.css('width', '100%');
      $percent.text('100%');
      $elapsed.text(`${loadSeconds.toFixed(2)} SEC`);
      $bootStatus.text('ALL SYSTEMS ONLINE');

      setTimeout(function () {
        $loader.addClass('is-done');
        $('body').removeClass('is-booting');
        document.documentElement.classList.add('jarvis-ready');
      }, 280);
    }

    if (document.readyState === 'complete') {
      finishBoot();
    } else {
      $(window).one('load', finishBoot);
    }
    setTimeout(finishBoot, 12000);

    // 2. Core UI & Modal references
    const $scene = $('#scene');
    const $panels = $('.float-panel');
    const $reveal = $('#portraitReveal');
    const modalEl = document.getElementById('moduleModal');
    const modal = modalEl ? new bootstrap.Modal(modalEl) : null;

    // 3. Live HUD clock
    const clockNode = document.getElementById('liveClock');
    function updateClock() {
      if (!clockNode) return;
      clockNode.textContent = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(new Date());
    }
    updateClock();
    setInterval(updateClock, 1000);

    // 4. Connected particle canvas
    const canvas = document.getElementById('particleField');
    const ctx = canvas && canvas.getContext('2d');

    if (canvas && ctx && !prefersReducedMotion) {
      let width = 0;
      let height = 0;
      let dpr = 1;
      let particles = [];
      let rafId = 0;

      function resizeParticles() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.6);
        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(75, Math.max(28, Math.floor((width * height) / 19000)));
        particles = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.5 + 0.5
        }));
      }

      function drawParticles() {
        if (document.hidden) {
          rafId = 0;
          return;
        }

        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < particles.length; i++) {
          const a = particles[i];
          a.x += a.vx;
          a.y += a.vy;

          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;

          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(111, 231, 255, .62)';
          ctx.fill();

          for (let j = i + 1; j < particles.length; j++) {
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.hypot(dx, dy);

            if (dist < 118) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = `rgba(69, 190, 224, ${(1 - dist / 118) * 0.13})`;
              ctx.lineWidth = 0.7;
              ctx.stroke();
            }
          }
        }

        rafId = requestAnimationFrame(drawParticles);
      }

      resizeParticles();
      drawParticles();
      window.addEventListener('resize', resizeParticles, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !rafId) drawParticles();
      });
    }

    // 5. Image error logging
    $reveal.find('img').on('error', function () {
      console.warn('Portfolio image could not be loaded:', this.getAttribute('src'));
    });

    // 6. Spotlight reveal on portrait stage
    $reveal.on('pointerenter', function () {
      $(this).addClass('is-revealing');
    });

    $reveal.on('pointermove', function (e) {
      const rect = this.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      this.style.setProperty('--reveal-x', `${x}%`);
      this.style.setProperty('--reveal-y', `${y}%`);
    });

    $reveal.on('pointerleave', function () {
      $(this).removeClass('is-revealing');
    });

    $reveal.on('click', function (e) {
      if (e.pointerType === 'touch' || window.matchMedia('(hover: none)').matches) {
        $(this).toggleClass('is-revealing');
      }
    });

    // 7. Ambient glow, parallax & 3D card tilt
    $(document).on('pointermove', function (e) {
      document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);

      if (window.innerWidth <= 700) return;

      const normX = e.clientX / window.innerWidth - 0.5;
      const normY = e.clientY / window.innerHeight - 0.5;
      $scene.css('--pointer-x', `${normX * 5}deg`);

      $panels.each(function (i) {
        const factor = (i % 2 ? 1 : -1) * 8;
        const mx = normX * factor;
        const my = normY * factor;
        $(this).css('--mx', `${mx}px`);
        $(this).css('--my', `${my}px`);
        this.style.translate = `${mx}px ${my}px`;

        const rect = this.getBoundingClientRect();
        const px = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
        const py = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
        this.style.setProperty('--tilt-x', `${(px * 5).toFixed(2)}deg`);
        this.style.setProperty('--tilt-y', `${(py * -5).toFixed(2)}deg`);
      });
    });

    $panels.on('pointerleave', function () {
      this.style.setProperty('--tilt-x', '0deg');
      this.style.setProperty('--tilt-y', '0deg');
    });

    // 8. Click ripple effect
    $(document).on('click', function (e) {
      if ($(e.target).closest('button, .modal, .boot-card').length) return;
      const $ripple = $('<span class="ripple" aria-hidden="true"></span>').css({
        left: e.clientX,
        top: e.clientY
      });
      $('body').append($ripple);
      setTimeout(() => $ripple.remove(), 750);
    });

    // 9. Keyboard shortcuts (1-5) & modal module viewer
    function openPortfolioCard(card) {
      const $panel = $(card);
      if (!$panel.length || !modal) return;

      const title = $panel.attr('data-title') || 'Portfolio Module';
      $('#modalTitle').text(title);
      $('#previewTitle').text(title.toUpperCase());

      if ($panel.attr('data-code') === 'PROFILE 001') {
        $('.modal-body1').show();
        $('.modal-body2').hide();
        $('.modal-body3').hide();
        $('.modal-body4').hide();
      } else if ($panel.attr('data-code') === 'ARCHIVE 002') {
        $('.modal-body1').hide();
        $('.modal-body2').show();
        $('.modal-body3').hide();
        $('.modal-body4').hide();
      } else if ($panel.attr('data-code') === 'SKILLS 003') {
        $('.modal-body1').hide();
        $('.modal-body2').hide();
        $('.modal-body3').show();
        $('.modal-body4').hide();
      } else if ($panel.attr('data-code') === 'CONNECT 004') {
        $('.modal-body1').hide();
        $('.modal-body2').hide();
        $('.modal-body3').hide();
        $('.modal-body4').show();
      }

      $('#modalCode').text($panel.attr('data-code') || 'MODULE');
      $('#modalDescription').text($panel.attr('data-description') || '');

      const tags = String($panel.attr('data-tech') || '')
        .split(',')
        .filter(Boolean)
        .map((tech) => $('<span class="tech"></span>').text(tech.trim()));

      $('#modalTech').empty().append(tags);
      modal.show();
    }

    $(document).on('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || $(e.target).is('input, textarea, select')) return;
      if (e.key >= '1' && e.key <= '5') {
        $panels.eq(Number(e.key) - 1).trigger('click');
      }
    });

    $(document).on('click', '.float-panel', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openPortfolioCard(this);
    });

    $(document).on('keydown', '.float-panel', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPortfolioCard(this);
      }
    });

  });
