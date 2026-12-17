(() => {
  const WIDGET_VERSION = '1.0.1';
  const GITHUB_REPO = 'xuanx991/agy-christmas-candy';
  const DISMISS_KEY = 'agy_christmas_candy_dismissed_version';

  function compareVersions(a, b) {
    const pa = String(a).replace(/^v/i, '').split('.').map(Number);
    const pb = String(b).replace(/^v/i, '').split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function isDismissedVersion(version) {
    try { return localStorage.getItem(DISMISS_KEY) === String(version); } catch { return false; }
  }

  function dismissVersion(version) {
    try { localStorage.setItem(DISMISS_KEY, String(version)); } catch {}
  }

  function fetchLatestVersion(onFound) {
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.tag_name) {
          const latest = String(data.tag_name).replace(/^v/i, '');
          if (compareVersions(latest, WIDGET_VERSION) > 0) {
            onFound(latest, data.html_url || `https://github.com/${GITHUB_REPO}/releases`);
          }
          return null;
        }
        return fetch(`https://raw.githubusercontent.com/${GITHUB_REPO}/main/plugin.json`).then((r) => (r.ok ? r.json() : null));
      })
      .then((pkg) => {
        if (pkg && pkg.version) {
          const latest = String(pkg.version).replace(/^v/i, '');
          if (compareVersions(latest, WIDGET_VERSION) > 0) {
            onFound(latest, `https://github.com/${GITHUB_REPO}`);
          }
        }
      })
      .catch(() => {});
  }

  function init(options = {}) {
    const inputStage = options.root || document.querySelector('.input-stage');
    const canvas = options.canvas || document.getElementById('christmas-candy-canvas');
    const snowCanvas = options.snowCanvas || document.getElementById('christmas-candy-snowdrift');
    const toggle = options.toggle === undefined
      ? document.getElementById('christmas-candy-toggle')
      : options.toggle;
    if (!inputStage || !canvas || !snowCanvas) {
      throw new Error('ChristmasCandy: input root and canvas elements are required.');
    }
    const inputSurface = options.surface || inputStage.querySelector('.chat-input') || inputStage;
    let updateInfo = null;
    let updatePill = null;
    let menuUpdateLink = null;

    function isDarkTheme() {
      const bg = getComputedStyle(document.body).backgroundColor || '';
      const m = bg.match(/\d+/g);
      if (m && m.length >= 3) {
        const lum = 0.299 * Number(m[0]) + 0.587 * Number(m[1]) + 0.114 * Number(m[2]);
        return lum < 128;
      }
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function syncUpdateUI() {
      const canShow = Boolean(updateInfo && enabled && !occluded);
      const dismissed = updateInfo ? isDismissedVersion(updateInfo.version) : false;
      // 方案 A：首次未忽略时，在圣诞挂件上显示横版一条线双按钮胶囊
      if (canShow && !dismissed) {
        if (!updatePill) {
          const dark = isDarkTheme();
          updatePill = document.createElement('div');
          updatePill.className = 'agy-widget-update-pill';
          updatePill.style.cssText = [
            'position:absolute', 'top:-34px', 'right:76px', 'z-index:20',
            'pointer-events:auto', 'display:inline-flex', 'align-items:center', 'gap:8px',
            dark ? 'background:rgba(30,32,40,0.94)' : 'background:rgba(255,255,255,0.94)',
            dark ? 'border:1px solid rgba(244,63,94,0.35)' : 'border:1px solid rgba(225,29,72,0.24)',
            'padding:4px 6px 4px 12px', 'border-radius:999px',
            'font-size:11.5px', 'line-height:1.2', 'white-space:nowrap',
            'backdrop-filter:blur(12px)', '-webkit-backdrop-filter:blur(12px)',
            dark ? 'box-shadow:0 6px 18px rgba(0,0,0,0.38)' : 'box-shadow:0 4px 14px rgba(190,45,72,0.10),0 1px 3px rgba(0,0,0,0.05)'
          ].join(';');

          const label = document.createElement('span');
          label.style.cssText = [
            'display:inline-flex', 'align-items:center', 'gap:6px',
            'font-weight:600',
            dark ? 'color:#f3f4f6' : 'color:#1f2329'
          ].join(';');
          label.innerHTML = `<span style="width:6px;height:6px;border-radius:50%;background:#f43f5e;flex-shrink:0;"></span><span>有新版 v${updateInfo.version}</span>`;

          const updateBtn = document.createElement('a');
          updateBtn.href = updateInfo.url;
          updateBtn.target = '_blank';
          updateBtn.rel = 'noopener noreferrer';
          updateBtn.textContent = '立即更新';
          updateBtn.style.cssText = [
            'display:inline-flex', 'align-items:center', 'justify-content:center',
            'padding:3px 10px', 'border-radius:999px',
            'background:#f43f5e', 'color:#ffffff', 'font-weight:600',
            'text-decoration:none', 'cursor:pointer', 'transition:opacity 0.15s ease'
          ].join(';');
          updateBtn.addEventListener('mouseenter', () => { updateBtn.style.opacity = '0.88'; });
          updateBtn.addEventListener('mouseleave', () => { updateBtn.style.opacity = '1'; });

          const laterBtn = document.createElement('button');
          laterBtn.type = 'button';
          laterBtn.title = '稍后提醒（收进悬停菜单）';
          laterBtn.textContent = '稍后更新';
          laterBtn.style.cssText = [
            'border:none', 'display:inline-flex', 'align-items:center', 'justify-content:center',
            'padding:3px 10px', 'border-radius:999px',
            dark ? 'background:rgba(255,255,255,0.10)' : 'background:#f3f4f6',
            dark ? 'color:#d1d5db' : 'color:#4b5563',
            'font-size:11.5px', 'font-weight:500', 'cursor:pointer', 'transition:opacity 0.15s ease'
          ].join(';');
          laterBtn.addEventListener('mouseenter', () => { laterBtn.style.opacity = '0.82'; });
          laterBtn.addEventListener('mouseleave', () => { laterBtn.style.opacity = '1'; });
          laterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dismissVersion(updateInfo.version);
            syncUpdateUI();
          });

          updatePill.appendChild(label);
          updatePill.appendChild(updateBtn);
          updatePill.appendChild(laterBtn);
          inputStage.appendChild(updatePill);
        }
        updatePill.style.display = 'inline-flex';
      } else if (updatePill) {
        updatePill.style.display = 'none';
      }

      // 方案 B：点「稍后更新」后，将更新提醒收进悬停菜单（toggle）里
      if (toggle) {
        if (canShow && dismissed) {
          if (!menuUpdateLink) {
            menuUpdateLink = document.createElement('a');
            menuUpdateLink.href = updateInfo.url;
            menuUpdateLink.target = '_blank';
            menuUpdateLink.rel = 'noopener noreferrer';
            menuUpdateLink.style.cssText = [
              'display:inline-flex', 'align-items:center', 'gap:4px', 'margin-left:8px',
              'padding:1px 6px', 'border-radius:999px', 'background:#fff1f2',
              'color:#e11d48', 'font-size:10.5px', 'font-weight:600', 'text-decoration:none'
            ].join(';');
            menuUpdateLink.innerHTML = `<span style="width:5px;height:5px;border-radius:50%;background:#e11d48;"></span><span>有新版 v${updateInfo.version}</span>`;
            menuUpdateLink.addEventListener('click', (e) => e.stopPropagation());
          }
          if (!toggle.contains(menuUpdateLink)) toggle.appendChild(menuUpdateLink);
        } else if (menuUpdateLink && toggle.contains(menuUpdateLink)) {
          menuUpdateLink.remove();
        }
      }
    }

    const checkForUpdates = () => {
      if (document.hidden) return;
      fetchLatestVersion((latest, url) => {
        if (!updateInfo || updateInfo.version !== latest) {
          updateInfo = { version: latest, url };
          syncUpdateUI();
        }
      });
    };
    checkForUpdates();
    const updateTimer = window.setInterval(checkForUpdates, 6 * 60 * 60 * 1000);
    const decoration = inputStage.querySelector('.christmas-candy-decoration');
    const reindeer = inputStage.querySelector('.christmas-candy-reindeer');
    const context = canvas.getContext('2d');
    const snowContext = snowCanvas.getContext('2d');
    const types = ['snow', 'snow', 'snow', 'snow', 'snow', 'snow', 'snow', 'dust', 'star', 'candy', 'lollipop', 'tree', 'cane', 'stocking', 'bell', 'gingerbread', 'gift'];
    const particles = [];
    const snowHeights = new Float32Array(256);
    const snowTargets = new Float32Array(256);
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let fallStart = 0;
    let fallLeft = 0;
    let fallRight = 0;
    let fallEnd = 0;
    let snowWidth = 0;
    let snowHeight = 44;
    let snowLeft = 0;
    let snowRadiusLeft = 22;
    let snowRadiusRight = 22;
    let snowBase = 0;
    let snowTargetBase = 0;
    let snowAlpha = 1;
    let snowMelting = false;
    let animationFrame = 0;
    let revealFrame = 0;
    let occlusionTimer = 0;
    let previousTime = 0;
    let occluded = false;
    const MODE_KEY = 'agy_active_input_widget';
    const isModeChristmas = () => {
      try {
        const v = localStorage.getItem(MODE_KEY);
        if (!v) {
          localStorage.setItem(MODE_KEY, 'christmas');
          return true;
        }
        return v === 'christmas';
      } catch {
        return true;
      }
    };
    let enabled = isModeChristmas();

    function random(min, max) {
      return min + Math.random() * (max - min);
    }

    function pickType() {
      return types[Math.floor(Math.random() * types.length)];
    }

    function sizeFor(type) {
      if (type === 'dust') return random(.7, 1.4);
      if (type === 'snow') return random(1.2, 2.8);
      if (type === 'star') return random(2.3, 3.8);
      if (type === 'candy' || type === 'lollipop') return random(7, 9.5);
      return random(8.5, 11.5);
    }

    function createParticle(initial = false) {
      const type = pickType();
      return {
        type,
        x: random(fallLeft, fallRight),
        y: initial ? random(fallStart, fallEnd) : random(fallStart - 30, fallStart - 8),
        size: sizeFor(type),
        speed: random(9, 24),
        drift: random(5, 17),
        phase: random(0, Math.PI * 2),
        phaseSpeed: random(.25, .65),
        rotation: ['snow', 'dust', 'star', 'candy'].includes(type) ? random(-Math.PI, Math.PI) : random(-.24, .24),
        rotationSpeed: random(-.07, .07),
        opacity: random(.48, .82),
        variant: Math.random()
      };
    }

    function populate() {
      particles.length = 0;
      const spanWidth = Math.max(200, fallRight - fallLeft);
      const count = Math.max(8, Math.min(16, Math.round(spanWidth / 55)));
      for (let i = 0; i < count; i += 1) particles.push(createParticle(true));
    }

    function drawSnow(particle) {
      context.fillStyle = '#dcecff';
      context.beginPath();
      context.arc(0, 0, particle.size * .48, 0, Math.PI * 2);
      context.fill();
      if (particle.size > 2) {
        context.strokeStyle = 'rgba(220, 236, 255, .7)';
        context.lineWidth = .45;
        for (let i = 0; i < 3; i += 1) {
          context.rotate(Math.PI / 3);
          context.beginPath();
          context.moveTo(-particle.size, 0);
          context.lineTo(particle.size, 0);
          context.stroke();
        }
      }
    }

    function drawStar(particle) {
      const size = particle.size;
      context.fillStyle = '#f6d79d';
      context.shadowColor = 'rgba(247, 205, 133, .42)';
      context.shadowBlur = 5;
      context.beginPath();
      context.moveTo(0, -size);
      context.quadraticCurveTo(size * .16, -size * .16, size, 0);
      context.quadraticCurveTo(size * .16, size * .16, 0, size);
      context.quadraticCurveTo(-size * .16, size * .16, -size, 0);
      context.quadraticCurveTo(-size * .16, -size * .16, 0, -size);
      context.fill();
    }

    function drawCandy(particle) {
      const size = particle.size;
      context.fillStyle = '#b94b57';
      context.beginPath();
      context.moveTo(-size * .38, -size * .25);
      context.lineTo(-size * .9, -size * .48);
      context.lineTo(-size * .72, 0);
      context.lineTo(-size * .9, size * .48);
      context.lineTo(-size * .38, size * .25);
      context.moveTo(size * .38, -size * .25);
      context.lineTo(size * .9, -size * .48);
      context.lineTo(size * .72, 0);
      context.lineTo(size * .9, size * .48);
      context.lineTo(size * .38, size * .25);
      context.fill();

      context.save();
      context.beginPath();
      context.arc(0, 0, size * .48, 0, Math.PI * 2);
      context.clip();
      context.fillStyle = '#f3eee5';
      context.fillRect(-size * .5, -size * .5, size, size);
      context.strokeStyle = '#c65460';
      context.lineWidth = size * .18;
      context.rotate(-.55);
      for (let x = -size; x <= size; x += size * .4) {
        context.beginPath();
        context.moveTo(x, -size);
        context.lineTo(x, size);
        context.stroke();
      }
      context.restore();
    }

    function drawLollipop(particle) {
      const size = particle.size;
      context.strokeStyle = '#ddd4bf';
      context.lineWidth = 1;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(size * .12, size * .38);
      context.lineTo(size * .4, size * 1.05);
      context.stroke();
      context.fillStyle = '#fff1df';
      context.beginPath();
      context.arc(0, 0, size * .58, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#d94c5b';
      context.lineWidth = size * .16;
      context.beginPath();
      context.arc(0, 0, size * .38, -.4, Math.PI * 1.45);
      context.stroke();
      context.beginPath();
      context.arc(0, 0, size * .15, -.4, Math.PI * 1.5);
      context.stroke();
      context.fillStyle = '#b82e43';
      context.beginPath();
      context.ellipse(size * .03, size * .55, size * .25, size * .13, -.45, 0, Math.PI * 2);
      context.ellipse(size * .36, size * .7, size * .25, size * .13, -.45, 0, Math.PI * 2);
      context.fill();
    }

    function drawTree(particle) {
      const size = particle.size;
      context.fillStyle = '#79513a';
      context.beginPath();
      context.roundRect(-size * .1, size * .6, size * .2, size * .42, size * .05);
      context.fill();
      for (let i = 2; i >= 0; i -= 1) {
        const top = -size * .72 + i * size * .38;
        const halfWidth = size * (.42 + i * .17);
        const bottom = top + size * .7;
        context.fillStyle = ['#6f9f79', '#4f8769', '#346e57'][i];
        context.beginPath();
        context.moveTo(0, top);
        context.quadraticCurveTo(-halfWidth * .28, top + size * .3, -halfWidth, bottom);
        context.quadraticCurveTo(0, bottom + size * .18, halfWidth, bottom);
        context.quadraticCurveTo(halfWidth * .28, top + size * .3, 0, top);
        context.fill();
      }
      const ornaments = [[-.34, .05, '#d84a58'], [.32, .26, '#e7c47b'], [-.48, .53, '#f4eee2'], [.42, .57, '#c83e50']];
      for (const [x, y, color] of ornaments) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(x * size, y * size, size * .09, 0, Math.PI * 2);
        context.fill();
      }
      context.save();
      context.translate(0, -size * .86);
      drawStar({ size: size * .28 });
      context.restore();
    }

    function drawCandyCane(particle) {
      const size = particle.size;
      context.lineCap = 'round';
      context.strokeStyle = '#fff4e6';
      context.lineWidth = size * .58;
      context.beginPath();
      context.moveTo(-size * .3, size * .95);
      context.lineTo(-size * .3, -size * .35);
      context.bezierCurveTo(-size * .3, -size * 1.12, size * .86, -size * 1.12, size * .86, -size * .35);
      context.bezierCurveTo(size * .86, -size * .05, size * .7, size * .02, size * .48, size * .02);
      context.stroke();
      context.strokeStyle = '#cf3f50';
      context.setLineDash([size * .35, size * .31]);
      context.lineDashOffset = size * .1;
      context.stroke();
      context.setLineDash([]);
    }

    function drawStocking(particle) {
      const size = particle.size;
      context.fillStyle = particle.variant > .5 ? '#c93e50' : '#b82e43';
      context.beginPath();
      context.moveTo(-size * .48, -size * .62);
      context.lineTo(size * .35, -size * .62);
      context.lineTo(size * .23, size * .13);
      context.bezierCurveTo(size * .2, size * .38, size * .62, size * .28, size * .78, size * .55);
      context.bezierCurveTo(size, size * .88, size * .62, size * 1.05, size * .28, size * .94);
      context.lineTo(-size * .38, size * .62);
      context.bezierCurveTo(-size * .6, size * .5, -size * .52, size * .25, -size * .45, size * .08);
      context.closePath();
      context.fill();
      context.fillStyle = '#f7f3e9';
      context.beginPath();
      context.roundRect(-size * .62, -size * .87, size * 1.1, size * .42, size * .15);
      context.fill();
      context.beginPath();
      context.ellipse(size * .66, size * .72, size * .28, size * .2, -.45, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7fa07b';
      context.beginPath();
      context.moveTo(-size * .1, -size * .05);
      context.lineTo(size * .12, size * .15);
      context.lineTo(-size * .08, size * .38);
      context.lineTo(-size * .3, size * .15);
      context.closePath();
      context.fill();
    }

    function drawBell(particle) {
      const size = particle.size;
      context.fillStyle = '#deb65f';
      context.beginPath();
      context.moveTo(-size * .78, size * .52);
      context.quadraticCurveTo(-size * .42, size * .25, -size * .42, -size * .25);
      context.bezierCurveTo(-size * .42, -size * .9, size * .42, -size * .9, size * .42, -size * .25);
      context.quadraticCurveTo(size * .42, size * .25, size * .78, size * .52);
      context.quadraticCurveTo(0, size * .78, -size * .78, size * .52);
      context.fill();
      context.fillStyle = '#f4d98e';
      context.beginPath();
      context.ellipse(-size * .2, -size * .2, size * .1, size * .36, -.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#a77a35';
      context.beginPath();
      context.arc(0, size * .68, size * .16, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#c53a4c';
      context.beginPath();
      context.ellipse(-size * .28, -size * .76, size * .38, size * .2, .35, 0, Math.PI * 2);
      context.ellipse(size * .28, -size * .76, size * .38, size * .2, -.35, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.arc(0, -size * .72, size * .15, 0, Math.PI * 2);
      context.fill();
    }

    function drawGingerbread(particle) {
      const size = particle.size;
      context.strokeStyle = '#b87c51';
      context.lineWidth = size * .45;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(-size * .2, -size * .05);
      context.lineTo(-size * .72, size * .22);
      context.moveTo(size * .2, -size * .05);
      context.lineTo(size * .72, size * .22);
      context.moveTo(-size * .18, size * .48);
      context.lineTo(-size * .44, size * .92);
      context.moveTo(size * .18, size * .48);
      context.lineTo(size * .44, size * .92);
      context.stroke();
      context.fillStyle = '#bd8257';
      context.beginPath();
      context.roundRect(-size * .34, -size * .27, size * .68, size * .9, size * .24);
      context.fill();
      context.beginPath();
      context.arc(0, -size * .57, size * .44, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#302b29';
      context.beginPath();
      context.arc(-size * .15, -size * .63, size * .045, 0, Math.PI * 2);
      context.arc(size * .15, -size * .63, size * .045, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#fff0d9';
      context.lineWidth = size * .06;
      context.beginPath();
      context.arc(0, -size * .52, size * .2, .2, Math.PI - .2);
      context.stroke();
      context.fillStyle = '#d84552';
      context.beginPath();
      context.ellipse(-size * .13, -size * .16, size * .18, size * .1, .3, 0, Math.PI * 2);
      context.ellipse(size * .13, -size * .16, size * .18, size * .1, -.3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#f3d58c';
      context.beginPath();
      context.arc(0, size * .14, size * .06, 0, Math.PI * 2);
      context.arc(0, size * .37, size * .06, 0, Math.PI * 2);
      context.fill();
    }

    function drawGift(particle) {
      const size = particle.size;
      context.fillStyle = particle.variant > .5 ? '#b93649' : '#477b65';
      context.beginPath();
      context.roundRect(-size * .72, -size * .5, size * 1.44, size * 1.25, size * .13);
      context.fill();
      context.fillStyle = particle.variant > .5 ? '#e5c17b' : '#e8d7b0';
      context.fillRect(-size * .1, -size * .5, size * .2, size * 1.25);
      context.fillRect(-size * .72, -size * .08, size * 1.44, size * .18);
      context.strokeStyle = context.fillStyle;
      context.lineWidth = size * .14;
      context.beginPath();
      context.ellipse(-size * .23, -size * .62, size * .28, size * .18, .45, 0, Math.PI * 2);
      context.ellipse(size * .23, -size * .62, size * .28, size * .18, -.45, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = 'rgba(255, 255, 255, .2)';
      context.beginPath();
      context.roundRect(-size * .58, -size * .37, size * .16, size * .55, size * .06);
      context.fill();
    }

    function drawParticle(particle) {
      context.save();
      context.translate(
        particle.x + Math.sin(particle.phase) * particle.drift,
        particle.y
      );
      context.rotate(particle.rotation);
      const fadeOut = Math.max(0, Math.min(1, (fallEnd - particle.y) / 24));
      context.globalAlpha = particle.opacity * fadeOut;
      if (particle.type === 'snow') drawSnow(particle);
      if (particle.type === 'dust') {
        context.fillStyle = '#e9c98f';
        context.beginPath();
        context.arc(0, 0, particle.size, 0, Math.PI * 2);
        context.fill();
      }
      if (particle.type === 'star') drawStar(particle);
      if (particle.type === 'candy') drawCandy(particle);
      if (particle.type === 'lollipop') drawLollipop(particle);
      if (particle.type === 'tree') drawTree(particle);
      if (particle.type === 'cane') drawCandyCane(particle);
      if (particle.type === 'stocking') drawStocking(particle);
      if (particle.type === 'bell') drawBell(particle);
      if (particle.type === 'gingerbread') drawGingerbread(particle);
      if (particle.type === 'gift') drawGift(particle);
      context.restore();
    }

    function resetSnowdrift() {
      snowHeights.fill(0);
      snowTargets.fill(0);
      snowBase = 0;
      snowTargetBase = 0;
      snowAlpha = 1;
      snowMelting = false;
      snowContext.clearRect(0, 0, snowWidth, snowHeight);
    }

    function resizeSnowdrift(pixelRatio) {
      const rootBounds = inputStage.getBoundingClientRect();
      const surfaceBounds = inputSurface.getBoundingClientRect();
      const surfaceStyle = window.getComputedStyle(inputSurface);
      snowRadiusLeft = parseFloat(surfaceStyle.borderTopLeftRadius) || 22;
      snowRadiusRight = parseFloat(surfaceStyle.borderTopRightRadius) || 22;
      snowCanvas.style.left = `${surfaceBounds.left - rootBounds.left}px`;
      snowCanvas.style.top = `${surfaceBounds.top - rootBounds.top - 18}px`;
      snowCanvas.style.width = `${surfaceBounds.width}px`;
      snowCanvas.style.height = `${Math.max(snowRadiusLeft, snowRadiusRight) + 22}px`;
      snowCanvas.style.right = 'auto';
      const bounds = snowCanvas.getBoundingClientRect();
      snowWidth = bounds.width;
      snowHeight = bounds.height;
      snowLeft = bounds.left;
      snowCanvas.width = Math.round(snowWidth * pixelRatio);
      snowCanvas.height = Math.round(snowHeight * pixelRatio);
      snowContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      resetSnowdrift();
    }

    function accumulateSnow(x) {
      if (snowMelting || x < snowLeft || x > snowLeft + snowWidth) return;
      const position = (x - snowLeft) / snowWidth * (snowTargets.length - 1);
      const amount = random(.8, 1.15);
      const sampleSize = snowWidth / (snowTargets.length - 1);
      const spread = Math.max(3, Math.min(12, Math.round(24 / sampleSize)));
      for (let offset = -spread; offset <= spread; offset += 1) {
        const index = Math.round(position) + offset;
        if (index < 0 || index >= snowTargets.length) continue;
        const weight = 1 - Math.abs(offset) / (spread + 1);
        snowTargets[index] = Math.min(4.2, snowTargets[index] + amount * weight);
      }
      snowTargetBase = Math.min(5.2, snowTargetBase + .1);
      if (snowTargetBase >= 5.2) snowMelting = true;
    }

    function snowCornerOffset(x) {
      const isLeft = x < snowWidth / 2;
      const radius = isLeft ? snowRadiusLeft : snowRadiusRight;
      const edge = isLeft ? x : snowWidth - x;
      if (edge >= radius) return 0;
      const distance = radius - edge;
      return radius - Math.sqrt(Math.max(0, radius * radius - distance * distance));
    }

    function snowEdgeTaper(x) {
      const isLeft = x < snowWidth / 2;
      const radius = isLeft ? snowRadiusLeft : snowRadiusRight;
      const edge = isLeft ? x : snowWidth - x;
      const progress = Math.max(0, Math.min(1, edge / radius));
      return progress * progress * (3 - 2 * progress);
    }

    function snowSurfaceY(index, step) {
      const x = index * step;
      const thickness = (snowBase + snowHeights[index]) * snowEdgeTaper(x);
      return 18 + snowCornerOffset(x) - thickness;
    }

    function updateSnowdrift(delta) {
      if (snowMelting) {
        snowAlpha -= delta * .8;
        if (snowAlpha <= 0) {
          resetSnowdrift();
          return;
        }
      }

      const easing = Math.min(1, delta * 3.5);
      snowBase += (snowTargetBase - snowBase) * easing;
      let highest = snowBase;
      for (let i = 0; i < snowHeights.length; i += 1) {
        snowHeights[i] += (snowTargets[i] - snowHeights[i]) * easing;
        highest = Math.max(highest, snowBase + snowHeights[i]);
      }

      snowContext.clearRect(0, 0, snowWidth, snowHeight);
      if (highest < .025) return;
      const step = snowWidth / (snowHeights.length - 1);
      const gradient = snowContext.createLinearGradient(0, 18 - highest, 0, snowHeight);
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(1, '#e7eef6');
      snowContext.save();
      snowContext.globalAlpha = snowAlpha;
      snowContext.fillStyle = gradient;
      snowContext.shadowColor = 'rgba(255, 255, 255, .16)';
      snowContext.shadowBlur = 2;
      snowContext.beginPath();
      snowContext.moveTo(0, snowSurfaceY(0, step));
      for (let i = 1; i < snowHeights.length; i += 1) {
        const x = i * step;
        const y = snowSurfaceY(i, step);
        const previousX = (i - 1) * step;
        const previousY = snowSurfaceY(i - 1, step);
        snowContext.quadraticCurveTo(previousX, previousY, (previousX + x) / 2, (previousY + y) / 2);
      }
      snowContext.lineTo(snowWidth, snowSurfaceY(snowHeights.length - 1, step));
      for (let i = snowHeights.length - 1; i >= 0; i -= 1) {
        const x = i * step;
        const taper = snowEdgeTaper(x);
        snowContext.lineTo(x, 18 + snowCornerOffset(x) + taper * 1.6);
      }
      snowContext.closePath();
      snowContext.fill();
      snowContext.restore();
    }

    function resize() {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      const surfaceRect = inputSurface.getBoundingClientRect();
      fallLeft = surfaceRect.left + 12;
      fallRight = Math.max(fallLeft + 40, surfaceRect.right - 12);
      fallEnd = surfaceRect.top - 10;
      fallStart = Math.min(height * .75, fallEnd - 80);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      resizeSnowdrift(pixelRatio);
      populate();
      if (!enabled) context.clearRect(0, 0, width, height);
    }

    function start() {
      if (!animationFrame && enabled && !occluded && !document.hidden) {
        previousTime = performance.now();
        animationFrame = requestAnimationFrame(draw);
      }
    }

    function isInputOccluded() {
      const rect = inputSurface.getBoundingClientRect();
      if (!rect.width || !rect.height) return true;
      const cx = Math.min(window.innerWidth - 1, Math.max(0, rect.left + rect.width * 0.5));
      const cy = Math.min(window.innerHeight - 1, Math.max(0, rect.top + rect.height * 0.5));
      const hit = document.elementFromPoint(cx, cy);
      if (hit && !inputSurface.contains(hit) && !hit.contains(inputSurface)) return true;
      const popups = document.querySelectorAll('[role="listbox"], [role="menu"], [role="dialog"], [role="alert"], [role="status"], [data-radix-popper-content-wrapper], [data-floating-ui-portal], [class*="alert" i], [class*="toast" i], [class*="banner" i], [class*="error" i]');
      for (let i = 0; i < popups.length; i++) {
        const pRect = popups[i].getBoundingClientRect();
        if (pRect.width > rect.width * 0.55 && pRect.height > 20 && pRect.bottom > rect.top - 260 && pRect.top < rect.bottom) {
          return true;
        }
      }
      let cur = inputSurface;
      for (let d = 0; d < 5 && cur; d++, cur = cur.parentElement) {
        const parent = cur.parentElement;
        if (!parent) break;
        const children = parent.children;
        for (let i = 0; i < children.length; i++) {
          const sib = children[i];
          if (sib === cur || sib.contains(inputSurface) || sib === decoration || sib === canvas) continue;
          const st = getComputedStyle(sib);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) <= 0.05) continue;
          if (st.overflowY === 'auto' || st.overflowY === 'scroll') continue;
          const sRect = sib.getBoundingClientRect();
          if (sRect.width > rect.width * 0.55 && sRect.height >= 28 && sRect.height <= 180 && sRect.bottom >= rect.top - 48 && sRect.bottom <= rect.top + 16) {
            const txt = (sib.textContent || '').trim();
            if (txt.length > 0 && txt.length < 260 && sib.querySelector('button') && sib.querySelector('svg')) {
              return true;
            }
          }
        }
      }
      return false;
    }

    function setOccluded(nextOccluded) {
      if (occluded === nextOccluded) return;
      occluded = nextOccluded;
      cancelAnimationFrame(revealFrame);
      revealFrame = 0;
      const effectElements = decoration ? [canvas, decoration] : [canvas];
      if (occluded || !enabled) {
        for (const element of effectElements) {
          element.style.opacity = '0';
          element.style.display = 'none';
        }
        if (toggle) toggle.classList.remove('visible');
        syncUpdateUI();
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        return;
      }
      for (const element of effectElements) {
        element.style.transition = 'opacity 0.16s ease';
        element.style.opacity = '0';
        element.style.display = '';
        void element.offsetWidth;
      }
      revealFrame = requestAnimationFrame(() => {
        revealFrame = 0;
        if (occluded || !enabled) return;
        for (const element of effectElements) element.style.opacity = '1';
        syncUpdateUI();
      });
      start();
    }

    function syncOcclusion() {
      setOccluded(isInputOccluded());
    }

    function draw(time) {
      animationFrame = 0;
      if (!enabled || occluded || document.hidden) return;
      const delta = Math.min((time - previousTime) / 1000 || 0, .034);
      previousTime = time;
      context.clearRect(0, 0, width, height);
      updateSnowdrift(delta);

      for (let i = 0; i < particles.length; i += 1) {
        const particle = particles[i];
        particle.y += particle.speed * delta;
        particle.phase += particle.phaseSpeed * delta;
        particle.rotation += particle.rotationSpeed * delta;
        if (particle.y > fallEnd) {
          if (particle.type === 'snow') {
            accumulateSnow(particle.x + Math.sin(particle.phase) * particle.drift);
          }
          particles[i] = createParticle();
          continue;
        }
        drawParticle(particle);
      }

      animationFrame = requestAnimationFrame(draw);
    }

    function renderToggle() {
      if (toggle) {
        toggle.textContent = `🍬 圣诞糖果特效：${enabled ? '开' : '关'}`;
        toggle.setAttribute('aria-pressed', String(enabled));
      }
      syncUpdateUI();
      inputStage.classList.toggle('christmas-candy-off', !enabled);
      const effectElements = decoration ? [canvas, decoration] : [canvas];
      for (const element of effectElements) {
        if (!enabled) {
          element.style.opacity = '0';
          element.style.display = 'none';
        } else if (!occluded) {
          element.style.display = '';
          element.style.opacity = '1';
        }
      }
    }

    function setEnabled(nextEnabled) {
      enabled = nextEnabled;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      renderToggle();
      if (inputStage) {
        inputStage.querySelectorAll('.agy-widget-update-pill').forEach((el) => {
          el.style.display = enabled ? 'inline-flex' : 'none';
        });
      }
      if (enabled) {
        start();
      } else {
        context.clearRect(0, 0, width, height);
        resetSnowdrift();
      }
    }

    function handleToggle() {
      setEnabled(!enabled);
    }

    function handlePointerMove(event) {
      if (!reindeer || !toggle || occluded) return;
      const x = event.clientX;
      const y = event.clientY;
      const rect = reindeer.getBoundingClientRect();
      const pad = 20;
      const nearReindeer = x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
      let onToggle = false;
      if (toggle.classList.contains('visible')) {
        const toggleRect = toggle.getBoundingClientRect();
        onToggle = x >= toggleRect.left - 6 && x <= toggleRect.right + 6 && y >= toggleRect.top - 6 && y <= toggleRect.bottom + 6;
      }
      toggle.classList.toggle('visible', nearReindeer || onToggle);
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        start();
      }
    }

    function handleMotionChange(event) {
      setEnabled(!event.matches);
    }

    function handleModeChange(e) {
      const m = e?.detail || (() => { try { return localStorage.getItem(MODE_KEY); } catch { return ''; } })();
      setEnabled(m === 'christmas');
    }

    function destroy() {
      cancelAnimationFrame(animationFrame);
      cancelAnimationFrame(revealFrame);
      window.clearInterval(occlusionTimer);
      if (toggle) {
        toggle.removeEventListener('click', handleToggle);
        toggle.classList.remove('visible');
      }
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', resize);
      window.removeEventListener('agy-input-widget-change', handleModeChange);
      window.removeEventListener('storage', handleModeChange);
      const reg = window.__AGY_WIDGET_REGISTRY__;
      if (Array.isArray(reg)) {
        const idx = reg.findIndex(item => item.id === 'christmas');
        if (idx !== -1) {
          reg.splice(idx, 1);
          window.dispatchEvent(new CustomEvent('agy-widget-registry-change'));
        }
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      context.clearRect(0, 0, width, height);
      resetSnowdrift();
      if (inputStage) {
        inputStage.querySelectorAll('.agy-widget-update-pill').forEach((el) => el.remove());
      }
      for (const element of decoration ? [canvas, decoration] : [canvas]) {
        element.style.display = '';
        element.style.opacity = '';
        element.style.transition = '';
      }
      inputStage.classList.remove('christmas-candy-off');
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('agy-input-widget-change', handleModeChange);
    window.addEventListener('storage', handleModeChange);
    const reg = (window.__AGY_WIDGET_REGISTRY__ = window.__AGY_WIDGET_REGISTRY__ || []);
    if (!reg.some(item => item.id === 'christmas')) {
      reg.push({ id: 'christmas', label: '圣诞糖果', order: 20 });
      window.dispatchEvent(new CustomEvent('agy-widget-registry-change'));
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    resize();
    renderToggle();
    syncOcclusion();
    occlusionTimer = window.setInterval(syncOcclusion, 250);
    start();
    return { setEnabled, resize, destroy };
  }

  window.ChristmasCandy = { init };
})();
