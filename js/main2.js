    $(function () {
      const $slides = $('.slide');
      const $dots = $('.progress button');
      const $label = $('#screenLabel');
      const $screen = $('#holoScreen');
      const $counter = $('#slideCounter');
      const $track = $('.scroll-track');

      let current = -1;
      let ticking = false;

      // Switch active slide and trigger scan signal flash
      function activate(index) {
        const clamped = Math.max(0, Math.min($slides.length - 1, index));
        if (clamped === current) return;

        current = clamped;
        $slides.removeClass('active').eq(current).addClass('active');
        $dots.removeClass('active').eq(current).addClass('active');
        $label.text($slides.eq(current).data('title'));
        $counter.text(
          String(current + 1).padStart(2, '0') + ' / ' + String($slides.length).padStart(2, '0')
        );

        $screen.removeClass('signal');
        void $screen[0].offsetWidth;
        $screen.addClass('signal');
      }

      // Scroll to a specific slide index
      function scrollToSlide(index) {
        const clamped = Math.max(0, Math.min($slides.length - 1, index));
        const targetTop = $track.offset().top + clamped * window.innerHeight;
        $('html, body').animate({ scrollTop: targetTop }, 600);
      }

      // Synchronize active slide with scroll position
      function updateFromScroll() {
        const vh = window.innerHeight;
        const start = $track.offset().top;
        const progress = (window.scrollY - start + vh * 0.5) / vh;
        activate(Math.floor(progress));
        ticking = false;
      }

      $(window).on('scroll resize', function () {
        if (!ticking) {
          window.requestAnimationFrame(updateFromScroll);
          ticking = true;
        }
      });

      // Progress dot navigation
      $dots.on('click', function () {
        scrollToSlide(Number($(this).data('slide')));
      });

      // In-page anchor navigation mapped to slide indices
      const sectionMap = {
        '#home': 0,
        '#about': 1,
        '#skills': 2,
        '#projects': 3,
        '#contact': 4
      };

      $('a[href^="#"]').on('click', function (e) {
        const href = this.getAttribute('href');
        if (Object.prototype.hasOwnProperty.call(sectionMap, href)) {
          e.preventDefault();
          scrollToSlide(sectionMap[href]);
        }
      });

      // Ambient rising particles inside the hologram screen
      const $particles = $('#particles');
      for (let i = 0; i < 24; i++) {
        const x = (Math.random() * 100).toFixed(2) + '%';
        const delay = (-(Math.random() * 8)).toFixed(2) + 's';
        const dur = (5 + Math.random() * 5).toFixed(2) + 's';
        const drift = (Math.random() * 50 - 25).toFixed(1) + 'px';

        $('<i class="holo-particle"></i>')
          .css({
            '--x': x,
            '--delay': delay,
            '--dur': dur,
            '--drift': drift
          })
          .appendTo($particles);
      }

      // Desktop cursor glow and subtle 3D projection tilt
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const $projection = $('.projection');
        const $glow = $('#cursorGlow');

        $(document).on('mousemove', function (e) {
          $glow.css({ left: e.clientX, top: e.clientY });

          const rect = $projection[0].getBoundingClientRect();
          const x = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
          const y = (e.clientY - (rect.top + rect.height / 2)) / rect.height;

          $projection.css('transform', `rotateY(${(x * 1.8).toFixed(2)}deg) rotateX(${(-y * 1.2).toFixed(2)}deg)`);
        });
      }

      // Dismiss boot overlay after initial animation
      setTimeout(() => $('#boot').addClass('done'), 1850);
      updateFromScroll();
    });
