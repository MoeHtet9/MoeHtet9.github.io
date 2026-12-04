    (() => {
      const intro = document.getElementById('intro');
      const robot = document.getElementById('robot');
      const subtitle = document.getElementById('subtitle');
      const warning = document.getElementById('warning');
      const explosion = document.getElementById('explosion');
      const yesBtn = document.getElementById('yesBtn');
      const noBtn = document.getElementById('noBtn');
      const retryBtn = document.getElementById('retryBtn');
      const portfolio = document.getElementById('portfolio');

      const welcomeText = 'Hello! Welcome to Ko Moe Htet portfolio. I am Robot 2008.';
      let busy = false;
      let audioCtx = null;
      let voiceStarted = false;
      let timers = [];

      // Timer helpers
      function later(fn, ms) {
        const id = setTimeout(fn, ms);
        timers.push(id);
        return id;
      }

      function clearTimers() {
        timers.forEach(clearTimeout);
        timers = [];
      }

      // Audio synthesizer helpers
      function getAudio() {
        if (!audioCtx) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (AudioContextClass) audioCtx = new AudioContextClass();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      }

      function tone(freq = 440, duration = 0.12, type = 'sine', volume = 0.035, slide = 0) {
        const ctx = getAudio();
        if (!ctx) return;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        if (slide) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(30, freq + slide),
            ctx.currentTime + duration
          );
        }

        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      }

      // Speech synthesis welcome
      function speakWelcome() {
        if (voiceStarted || !('speechSynthesis' in window)) return;

        const synth = window.speechSynthesis;
        const voices = synth.getVoices();
        const myVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('my'));
        const englishVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));

        const utterance = new SpeechSynthesisUtterance(
          myVoice ? welcomeText : "Hello! Welcome to Ko Moe Htet's portfolio. I am Robot 2008."
        );
        utterance.lang = myVoice ? 'my-MM' : 'en-US';
        if (myVoice || englishVoice) utterance.voice = myVoice || englishVoice;
        utterance.rate = 0.88;
        utterance.pitch = 1.08;
        utterance.volume = 1;

        utterance.onstart = () => { voiceStarted = true; };
        utterance.onerror = () => { voiceStarted = false; };

        synth.cancel();
        try {
          synth.speak(utterance);
        } catch (err) {
          voiceStarted = false;
        }
      }

      function typeSubtitle() {
        subtitle.innerHTML =
          'Hello, I\'m <span class="accent">Robot 2008.</span><br>' +
          'Are you ready to check out <span class="accent">Ko Moe Htet\'s</span> Portfolio?';
        speakWelcome();
      }

      // Explosion particle effect
      function spawnParticles() {
        const stage = document.querySelector('.robot-stage');
        const rect = stage.getBoundingClientRect();

        for (let i = 0; i < 42; i++) {
          const particle = document.createElement('i');
          particle.className = 'particle';
          particle.style.left = rect.width / 2 + 'px';
          particle.style.top = rect.height / 2 + 'px';

          const angle = Math.random() * Math.PI * 2;
          const distance = 70 + Math.random() * 190;
          particle.style.setProperty('--dx', Math.cos(angle) * distance + 'px');
          particle.style.setProperty('--dy', Math.sin(angle) * distance + 'px');
          particle.style.background = i % 3 ? '#ffb13b' : '#ff365d';

          stage.appendChild(particle);
          later(() => particle.remove(), 1000);
        }
      }

      // Choice handlers
      function noChoice() {
        if (busy) return;
        busy = true;

        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        tone(130, 0.42, 'sawtooth', 0.07, -90);

        robot.style.animation = 'none';
        robot.style.transition = 'transform 0.25s';
        robot.style.transform = 'scale(1.12) rotate(8deg)';

        later(() => {
          spawnParticles();
          explosion.classList.add('boom');
          robot.style.opacity = '0';
          robot.style.transform = 'scale(0.1)';
          tone(65, 0.65, 'triangle', 0.08, -35);
        }, 220);

        later(() => {
          warning.classList.add('show');
          busy = false;
        }, 850);
      }

      function yesChoice() {
        if (busy) return;
        busy = true;

        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        tone(420, 0.12, 'sine', 0.04, 260);
        later(() => tone(680, 0.28, 'sine', 0.04, 380), 130);

        if (!portfolio) {
          busy = false;
          return;
        }

        const stage = document.querySelector('.robot-stage');
        const left = robot.cloneNode(true);
        const right = robot.cloneNode(true);
        left.removeAttribute('id');
        right.removeAttribute('id');
        left.className = 'robot split-copy left-half';
        right.className = 'robot split-copy right-half';

        stage.appendChild(left);
        stage.appendChild(right);
        robot.style.opacity = '0';
        intro.classList.add('accepted');

        later(() => {
          portfolio.classList.add('show');
          document.body.style.overflow = 'auto';
        }, 1450);

        later(() => {
          intro.style.opacity = '0';
          intro.style.visibility = 'hidden';
        }, 2100);

        later(() => {intro.remove(); window.location.href = "main.html";}, 3000);
        
      }

      function restart() {
        clearTimers();
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();

        warning.classList.remove('show');
        explosion.classList.remove('boom');
        document.querySelectorAll('.split-copy, .particle').forEach((el) => el.remove());

        robot.removeAttribute('style');
        robot.classList.remove('split');
        intro.style.opacity = '';
        intro.style.visibility = '';
        intro.classList.remove('accepted', 'ready', 'robot-arriving', 'booted');

        subtitle.innerHTML = '';
        busy = false;
        voiceStarted = false;
        document.body.style.overflow = 'hidden';
        startSequence();
      }

      // Boot sequence
      function startSequence() {
        later(() => {
          intro.classList.add('booted');
          later(() => {
            intro.classList.add('robot-arriving');
            later(() => {
              intro.classList.add('ready');
              typeSubtitle();
            }, 1700);
          }, 250);
        }, 650);
      }

      // Event listeners
      noBtn.addEventListener('click', noChoice);
      yesBtn.addEventListener('click', yesChoice);
      retryBtn.addEventListener('click', restart);

      const unlockSpeech = () => {
        if (!voiceStarted && intro.isConnected && intro.classList.contains('ready')) {
          speakWelcome();
        }
      };

      window.addEventListener('pointerdown', unlockSpeech, { once: true });
      window.addEventListener('keydown', unlockSpeech, { once: true });
      if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => {};
      }

      document.body.style.overflow = 'hidden';
      if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', startSequence, { once: true });
      } else {
        startSequence();
      }
    })();