document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  /* -------------------------------------------------------------
   * Background Floating Hearts Particle System (Canvas)
   * ------------------------------------------------------------- */
  const bgCanvas = document.getElementById('heart-canvas');
  const bgCtx = bgCanvas.getContext('2d');

  let width = (bgCanvas.width = window.innerWidth);
  let height = (bgCanvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = (bgCanvas.width = window.innerWidth);
    height = (bgCanvas.height = window.innerHeight);
  });

  const particles = [];
  const particleCount = 15;

  class HeartParticle {
    constructor() {
      this.reset();
      this.y = Math.random() * height; // starting spread out initially
    }

    reset() {
      this.x = Math.random() * width;
      this.y = height + Math.random() * 100;
      this.size = Math.random() * 8 + 4;
      this.speedY = -(Math.random() * 0.8 + 0.4);
      this.speedX = Math.sin(Math.random() * 10) * 0.3;
      this.alpha = Math.random() * 0.3 + 0.1;
      this.color = Math.random() > 0.5 ? '#ff5e62' : '#00f2fe'; // Rose pink or cyber cyan
    }

    update() {
      this.y += this.speedY;
      this.x += this.speedX;
      
      // Wander horizontal
      this.speedX += (Math.random() - 0.5) * 0.05;
      
      // Fade out near top
      if (this.y < 100) {
        this.alpha -= 0.005;
      }
      
      if (this.y < 0 || this.alpha <= 0) {
        this.reset();
      }
    }

    draw() {
      bgCtx.save();
      bgCtx.globalAlpha = this.alpha;
      bgCtx.fillStyle = this.color;
      
      // Draw Heart Path
      bgCtx.beginPath();
      const topCurveHeight = this.size * 0.3;
      bgCtx.moveTo(this.x, this.y + topCurveHeight);
      
      // Top left curve
      bgCtx.bezierCurveTo(
        this.x - this.size / 2, this.y - this.size / 2, 
        this.x - this.size, this.y + this.size / 3, 
        this.x, this.y + this.size
      );
      
      // Top right curve
      bgCtx.bezierCurveTo(
        this.x + this.size, this.y + this.size / 3, 
        this.x + this.size / 2, this.y - this.size / 2, 
        this.x, this.y + topCurveHeight
      );
      
      bgCtx.closePath();
      bgCtx.fill();
      bgCtx.restore();
    }
  }

  // Populate particles
  for (let i = 0; i < particleCount; i++) {
    particles.push(new HeartParticle());
  }

  function animateParticles() {
    bgCtx.clearRect(0, 0, width, height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    requestAnimationFrame(animateParticles);
  }
  animateParticles();


  /* -------------------------------------------------------------
   * Live ECG Monitor Canvas
   * ------------------------------------------------------------- */
  const ecgCanvas = document.getElementById('ecg-canvas');
  const ecgCtx = ecgCanvas.getContext('2d');
  
  let ecgWidth = (ecgCanvas.width = ecgCanvas.parentElement.clientWidth);
  let ecgHeight = (ecgCanvas.height = ecgCanvas.parentElement.clientHeight);

  window.addEventListener('resize', () => {
    if (ecgCanvas.parentElement) {
      ecgWidth = (ecgCanvas.width = ecgCanvas.parentElement.clientWidth);
      ecgHeight = (ecgCanvas.height = ecgCanvas.parentElement.clientHeight);
    }
  });

  const bpmVal = document.getElementById('bpm-val');
  let currentBPM = 72;
  let targetBPM = 72;
  let heartExcited = false;

  // ECG Line points configuration
  let x = 0;
  let points = [];
  const maxPoints = 250;
  let ecgSpeed = 2; // pixel speed per frame

  // ECG heartbeat shape factors
  // A standard heartbeat cycle: flat -> P (up/down) -> flat -> Q (down) -> R (big up) -> S (big down) -> T (up) -> flat
  function getECGHeight(progress) {
    // progress goes 0 to 1
    if (progress < 0.1) return 0; // flat
    if (progress >= 0.1 && progress < 0.18) {
      // P wave (small bump)
      const pProg = (progress - 0.1) / 0.08;
      return Math.sin(pProg * Math.PI) * -10;
    }
    if (progress >= 0.18 && progress < 0.25) return 0; // flat
    if (progress >= 0.25 && progress < 0.28) {
      // Q wave (dip)
      const qProg = (progress - 0.25) / 0.03;
      return qProg * 8;
    }
    if (progress >= 0.28 && progress < 0.34) {
      // R wave (peak)
      const rProg = (progress - 0.28) / 0.06;
      return -55 + Math.abs(rProg - 0.5) * 2 * 55;
    }
    if (progress >= 0.34 && progress < 0.38) {
      // S wave (deep dip)
      const sProg = (progress - 0.34) / 0.04;
      return 15 - (sProg * 15);
    }
    if (progress >= 0.38 && progress < 0.44) return 0; // flat
    if (progress >= 0.44 && progress < 0.56) {
      // T wave (medium bump)
      const tProg = (progress - 0.44) / 0.12;
      return Math.sin(tProg * Math.PI) * -16;
    }
    return 0; // flat till end of cycle
  }

  let ecgCycleProgress = 0;
  
  function drawECG() {
    ecgCtx.clearRect(0, 0, ecgWidth, ecgHeight);

    // Draw Grid Lines (Clinical style)
    ecgCtx.strokeStyle = 'rgba(0, 242, 254, 0.04)';
    ecgCtx.lineWidth = 1;
    const gridGap = 15;
    for (let gx = 0; gx < ecgWidth; gx += gridGap) {
      ecgCtx.beginPath();
      ecgCtx.moveTo(gx, 0);
      ecgCtx.lineTo(gx, ecgHeight);
      ecgCtx.stroke();
    }
    for (let gy = 0; gy < ecgHeight; gy += gridGap) {
      ecgCtx.beginPath();
      ecgCtx.moveTo(0, gy);
      ecgCtx.lineTo(ecgWidth, gy);
      ecgCtx.stroke();
    }

    // Update ECG cycle progress
    // If heart is excited (speed increases), cycle completes faster
    const cycleFreq = heartExcited ? 0.03 : 0.015;
    ecgCycleProgress += cycleFreq;
    if (ecgCycleProgress > 1.0) {
      ecgCycleProgress = 0;
    }

    // Add current point
    const midY = ecgHeight / 2;
    const currentY = midY + getECGHeight(ecgCycleProgress);
    
    points.push({ x: x, y: currentY });
    if (points.length > maxPoints) {
      points.shift();
    }

    // Advance and redraw trace
    ecgCtx.beginPath();
    ecgCtx.strokeStyle = heartExcited ? 'var(--primary-pink)' : 'var(--primary-cyan)';
    ecgCtx.lineWidth = 2.5;
    ecgCtx.shadowBlur = 10;
    ecgCtx.shadowColor = heartExcited ? 'var(--primary-pink)' : 'var(--primary-cyan-glow)';

    for (let i = 0; i < points.length; i++) {
      // Shift x values back to simulate scrolling
      points[i].x -= ecgSpeed;
      
      if (i === 0) {
        ecgCtx.moveTo(points[i].x, points[i].y);
      } else {
        ecgCtx.lineTo(points[i].x, points[i].y);
      }
    }
    ecgCtx.stroke();
    
    // Draw leading glow node
    if (points.length > 0) {
      const leadPoint = points[points.length - 1];
      ecgCtx.beginPath();
      ecgCtx.fillStyle = heartExcited ? '#fff' : 'var(--primary-cyan)';
      ecgCtx.arc(leadPoint.x, leadPoint.y, 4, 0, Math.PI * 2);
      ecgCtx.fill();
    }

    // Reset x and points bounds occasionally
    x += ecgSpeed;
    if (x > ecgWidth + 200) {
      // Reposition points relative to current width
      points.forEach(p => p.x -= x);
      x = 0;
    }

    // Dynamic BPM calculation
    if (Math.random() > 0.95) {
      const delta = heartExcited ? (125 + Math.floor(Math.random() * 12)) : (70 + Math.floor(Math.random() * 8));
      targetBPM = delta;
    }
    
    // Smooth transition BPM numbers
    if (currentBPM !== targetBPM) {
      currentBPM += currentBPM < targetBPM ? 1 : -1;
      bpmVal.textContent = currentBPM;
    }

    requestAnimationFrame(drawECG);
  }
  
  // Set up ECG hover mechanics
  const ecgCard = document.querySelector('.ecg-card');
  ecgCard.addEventListener('mouseenter', () => {
    heartExcited = true;
    targetBPM = 132;
    ecgSpeed = 4;
  });
  ecgCard.addEventListener('mouseleave', () => {
    heartExcited = false;
    targetBPM = 72;
    ecgSpeed = 2;
  });

  drawECG();


  /* -------------------------------------------------------------
   * Audio Interactivity Setup
   * ------------------------------------------------------------- */
  const audio = document.getElementById('bg-music');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const volumeIcon = document.getElementById('volume-icon');
  let isSoundEnabled = false;

  musicToggleBtn.addEventListener('click', () => {
    isSoundEnabled = !isSoundEnabled;
    if (isSoundEnabled) {
      volumeIcon.setAttribute('data-lucide', 'volume-2');
      // Attempt play (browsers require interaction first)
      audio.volume = 0.40;
      audio.play().catch(err => console.log('Audio playback blocked: ', err));
    } else {
      volumeIcon.setAttribute('data-lucide', 'volume-x');
      audio.pause();
    }
    if (window.lucide) {
      window.lucide.createIcons();
    }
  });


  /* -------------------------------------------------------------
   * Symptom Selection & Love Diagnosis Dashboard
   * ------------------------------------------------------------- */
  const symptomCards = document.querySelectorAll('.symptom-card');
  const diagnoseBtn = document.getElementById('diagnose-btn');
  const terminalOverlay = document.getElementById('terminal-overlay');
  const terminalBodyText = document.getElementById('terminal-body-text');
  const prescriptionModal = document.getElementById('prescription-modal');
  const closeRxBtn = document.getElementById('close-rx-btn');

  const selectedSymptoms = new Set();

  symptomCards.forEach(card => {
    card.addEventListener('click', () => {
      const symptomId = card.getAttribute('data-symptom');
      card.classList.toggle('selected');
      
      if (selectedSymptoms.has(symptomId)) {
        selectedSymptoms.delete(symptomId);
      } else {
        selectedSymptoms.add(symptomId);
      }

      // Enable/Disable clinical diagnose button
      diagnoseBtn.disabled = selectedSymptoms.size === 0;
    });
  });

  diagnoseBtn.addEventListener('click', () => {
    if (selectedSymptoms.size === 0) return;
    
    // Show terminal loader overlay
    terminalOverlay.classList.remove('hidden');
    terminalBodyText.innerHTML = '';
    
    const lines = [
      '>> INITIALIZING NEURAL LOVE SCAN v2.0...',
      '>> ESTABLISHING SECURE CONNECTION TO CARDIAC DATA...',
      '>> SCANNING BRAINWAVE FREQUENCIES...',
      '>> THOUGHT THREAD DETECTED: [Subject: "Jenil Mehta" - 100% matched]',
      '>> EVALUATING PHYSIOLOGICAL VITALS...',
      '>> SYMPTOM LOG ACQUIRED:',
      ...Array.from(selectedSymptoms).map(s => {
        const text = document.querySelector(`[data-symptom="${s}"] h3`).textContent;
        return `   - Verified: ${text} [LEVEL: STAGE 4 CRITICAL]`;
      }),
      '>> DETECTING OVERALL OXYTOCIN SATURATION...',
      '>> OXYTOCIN: OUT OF BOUNDS (Infinite)',
      '>> DETECTING SYSTOLIC STABILITY...',
      '>> ERROR 502: HEART COMPLETELY STOLEN BY JENIL MEHTA',
      '>> STABILIZATION PATHWAY: REQUIRES IMMEDIATE INJECTION OF AFFECTION',
      '>> GENERATING PRESCRIPTION PAD FOR DR. SAUMYA VALAND...'
    ];

    let lineIndex = 0;
    
    function printTerminalLog() {
      if (lineIndex < lines.length) {
        const p = document.createElement('p');
        p.textContent = lines[lineIndex];
        // Style specific log lines
        if (lines[lineIndex].includes('ERROR')) p.style.color = '#ef4444';
        if (lines[lineIndex].includes('INITIALIZING')) p.style.color = 'var(--primary-cyan)';
        
        terminalBodyText.appendChild(p);
        terminalBodyText.scrollTop = terminalBodyText.scrollHeight;
        lineIndex++;
        setTimeout(printTerminalLog, 300);
      } else {
        // Complete execution: Wait 800ms, hide terminal, launch Modal
        setTimeout(() => {
          terminalOverlay.classList.add('hidden');
          prescriptionModal.classList.remove('hidden');
          triggerConfettiBlast();
        }, 800);
      }
    }

    printTerminalLog();
  });

  closeRxBtn.addEventListener('click', () => {
    prescriptionModal.classList.add('hidden');
  });

  // Tap outside modals to close
  window.addEventListener('click', (e) => {
    if (e.target === prescriptionModal) {
      prescriptionModal.classList.add('hidden');
    }
  });


  /* -------------------------------------------------------------
   * The Love Pharmacy (Medicine Cabinets)
   * ------------------------------------------------------------- */
  const medBottleCards = document.querySelectorAll('.pill-bottle');
  const medModal = document.getElementById('med-modal');
  const closeMedBtn = document.getElementById('close-med-btn');

  const medData = {
    m1: {
      title: 'Dopamine Booster',
      indications: 'Acute burnout, heavy ward fatigue, long periods without seeing Jenil.',
      icon: 'sparkles',
      className: 'color-cyan',
      message: 'You are the ultimate natural dopamine in my ecosystem. Medical science says dopamine is a neurotransmitter that controls pleasure and motivation, but in my life, that translation is simple: just your name. A single call or a quick text from you raises my serotonin levels way higher than any drug ever could. Love you, Doc! ❤️',
      action: () => triggerDopamineConfetti()
    },
    m2: {
      title: 'Amiodarone (Heart Stabilizer)',
      indications: 'Persistent arrhythmia and tachycardia induced by extreme cuteness.',
      icon: 'heart-pulse',
      className: 'color-pink',
      message: 'Doctors prescribe Amiodarone to restore normal sinus rhythm in cases of fast, irregular heartbeats. But hear this: there is absolutely no pharmaceutical compound on earth strong enough to stabilize my heart when you look at me with those beautiful eyes. You will just have to accept that I suffer from permanent, sweet, incurable love-tachycardia around you!',
      action: () => {
        // Temporarily accelerate ECG graph
        heartExcited = true;
        targetBPM = 165;
        ecgSpeed = 5.5;
        setTimeout(() => {
          heartExcited = false;
          targetBPM = 72;
          ecgSpeed = 2;
        }, 6000);
      }
    },
    m3: {
      title: 'CPR Emergency Rescue Pack',
      indications: 'Absolute breathlessness caused by your beauty or sweet messages.',
      icon: 'shield-alert',
      className: 'color-purple',
      message: 'Paging code blue! Don\'t worry about fetching the crash cart or charging the defibrillator paddles. For my heart, there is only one resuscitation protocol that works: a hug from you. Your presence alone is enough to jumpstart my system, reboot my happiness, and bring me back to life no matter how tired my day was. You are my absolute life support system! 🏥💖',
      action: () => triggerFloatyConfetti()
    },
    m4: {
      title: 'Vitamin L Capsules',
      indications: 'Essential daily supplements for premium relationship health & happiness.',
      icon: 'heart',
      className: 'color-gold',
      message: 'Here is your daily dose of 5 vital appreciation capsules:<br><br>' +
               '💊 <strong>Capsule 1 (Gratitude):</strong> Thank you for your endless warmth, comforting voice, and beautiful heart.<br>' +
               '💊 <strong>Capsule 2 (Patience):</strong> Thank you for accommodating schedule changes, odd shift hours, and late sleep patterns.<br>' +
               '💊 <strong>Capsule 3 (Admiration):</strong> I am constantly awed by how brilliant you are at treating patients and balancing life.<br>' +
               '💊 <strong>Capsule 4 (Support):</strong> I promise to always stand by you, make you coffee, and rub your shoulders when you get home.<br>' +
               '💊 <strong>Capsule 5 (Love):</strong> I love you so much. I\'ll always be your proudest cheerleader.',
      action: () => triggerGlitterConfetti()
    }
  };

  medBottleCards.forEach(bottle => {
    bottle.addEventListener('click', () => {
      const medId = bottle.getAttribute('data-med');
      const data = medData[medId];
      if (!data) return;

      // Populate Med modal content
      const iconContainer = document.getElementById('med-icon-container');
      const medModalCard = medModal.querySelector('.med-card');
      
      // Clean up previous themes
      medModalCard.className = 'med-card';
      medModalCard.classList.add(data.className);
      
      iconContainer.innerHTML = `<i data-lucide="${data.icon}"></i>`;
      document.getElementById('med-title').textContent = data.title;
      document.getElementById('med-indication-text').textContent = data.indications;
      document.getElementById('med-message').innerHTML = data.message;

      if (window.lucide) {
        window.lucide.createIcons();
      }

      // Show modal
      medModal.classList.remove('hidden');

      // Trigger custom medication actions (confetti or ECG heartbeats)
      if (data.action) {
        data.action();
      }
    });
  });

  closeMedBtn.addEventListener('click', () => {
    medModal.classList.add('hidden');
  });

  // Tap outside modals to close
  window.addEventListener('click', (e) => {
    if (e.target === medModal) {
      medModal.classList.add('hidden');
    }
  });


  /* -------------------------------------------------------------
   * Confetti Explosions Helper Scripts
   * ------------------------------------------------------------- */
  function triggerConfettiBlast() {
    // Large center blast
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#ff5e62', '#00f2fe', '#fff', '#fbc2eb']
    });
  }

  function triggerDopamineConfetti() {
    // Left & Right side blast (climax style)
    const end = Date.now() + (1.5 * 1000);
    const colors = ['#00f2fe', '#ffffff', '#4facfe'];

    (function frame() {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  }

  function triggerFloatyConfetti() {
    // Soft floating bubbles from top
    confetti({
      particleCount: 40,
      angle: 270,
      spread: 90,
      origin: { y: 0 },
      colors: ['#ff5e62', '#ffffff', '#b163ff']
    });
  }

  function triggerGlitterConfetti() {
    // Sparkly micro confetti
    const duration = 1.2 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 25, spread: 360, ticks: 50, zIndex: 1100 };

    function randomInRange(min, max) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 20 * (timeLeft / duration);
      // since particles fall down, animate a bit higher than random
      confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
      confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
    }, 150);
  }

});
