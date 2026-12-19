export function pageInstallChristmasCandyRuntime(owner, hash, css, decorationHtml) {
  const previous = globalThis.__agyChristmasCandyRuntime;
  if (previous?.owner > owner) return 'superseded';
  if (previous?.owner === owner && previous?.hash === hash) return true;
  previous?.dispose?.();

  const hostId = 'agy-christmas-candy';
  const beautifyHostId = 'agy-beautify-christmas-candy';
  let disposed = false;
  let host = null;
  let style = null;
  let stage = null;
  let effect = null;
  let target = null;
  let resizeObserver = null;
  let lastRectSignature = '';

  const hasConflict = () => Boolean(
    document.getElementById(beautifyHostId)
  );

  const findTarget = () => {
    const excluded = '[data-side-panel-composer], [data-testid="side-question-tab-content"], [data-testid="subagent-tab-composer"], [data-testid="voice-dock-composer"]';
    for (const input of document.querySelectorAll('[data-testid="agent-input-box"]')) {
      if (input.closest(excluded)) continue;
      const inputRect = input.getBoundingClientRect();
      let box = input;
      for (let el = input; el; el = el.parentElement) {
        if (el.matches?.('.surface-composer-card')) box = el;
      }
      if (box === input) box = input.querySelector('.surface-composer-card') || input;
      let roundedContainer = null;
      for (let el = box.parentElement, depth = 1; el && depth <= 5; el = el.parentElement, depth += 1) {
        const rect = el.getBoundingClientRect();
        if (rect.width < inputRect.width - 2 || rect.width > inputRect.width + 120 || rect.height > inputRect.height + 140) continue;
        const computed = getComputedStyle(el);
        const radius = Math.max(...[
          computed.borderTopLeftRadius,
          computed.borderTopRightRadius,
          computed.borderBottomLeftRadius,
          computed.borderBottomRightRadius,
        ].map(value => parseFloat(value) || 0));
        const border = Math.max(...[
          computed.borderTopWidth,
          computed.borderRightWidth,
          computed.borderBottomWidth,
          computed.borderLeftWidth,
        ].map(value => parseFloat(value) || 0));
        const visibleShadow = Boolean(computed.boxShadow && computed.boxShadow !== 'none');
        if (radius >= 12 && (border > 0 || visibleShadow)) roundedContainer = el;
      }
      if (roundedContainer) box = roundedContainer;
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const cx = Math.min(window.innerWidth - 1, Math.max(0, rect.left + rect.width * 0.5));
      const cy = Math.min(window.innerHeight - 1, Math.max(0, rect.top + rect.height * 0.5));
      const hit = document.elementFromPoint(cx, cy);
      if (hit && !box.contains(hit) && !hit.contains(box)) continue;
      return box;
    }
    return null;
  };

  const teardown = () => {
    resizeObserver?.disconnect();
    resizeObserver = null;
    effect?.destroy();
    effect = null;
    host?.remove();
    host = null;
    stage = null;
    style?.remove();
    style = null;
    target = null;
    lastRectSignature = '';
  };

  const position = () => {
    if (!target?.isConnected || !stage) return false;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    stage.style.left = `${rect.left}px`;
    stage.style.top = `${rect.top}px`;
    stage.style.width = `${rect.width}px`;
    stage.style.height = `${rect.height}px`;
    stage.querySelector('.christmas-candy-decoration').style.borderRadius = getComputedStyle(target).borderRadius;
    const signature = [rect.left, rect.top, rect.width, rect.height]
      .map(value => Math.round(value * 10) / 10)
      .join(':');
    if (signature === lastRectSignature) return false;
    lastRectSignature = signature;
    return true;
  };

  const create = () => {
    host = document.createElement('div');
    host.id = hostId;
    host.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'open' });

    style = document.createElement('style');
    style.id = 'agy-christmas-candy-style';
    style.textContent = `${css}\n` + `
      :host {
        position: fixed;
        inset: 0;
        pointer-events: none;
      }
      .agy-christmas-candy-stage {
        position: fixed;
        pointer-events: none;
      }
      .christmas-candy-toggle {
        position: absolute;
        top: -66px;
        right: 12px;
        padding: 4px 9px;
        border: 1px solid rgba(190, 213, 244, .18);
        border-radius: 999px;
        color: rgba(226, 236, 250, .82);
        background: rgba(12, 24, 42, .78);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04);
        backdrop-filter: blur(14px);
        font: 10px/1.4 system-ui, -apple-system, "PingFang SC", sans-serif;
        white-space: nowrap;
        cursor: pointer;
        pointer-events: none;
        opacity: 0;
        visibility: hidden;
        transform: translateY(4px);
        transition: opacity .2s ease, transform .2s ease, visibility .2s ease;
      }
      .christmas-candy-toggle.visible {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
        transform: translateY(0);
      }
      .christmas-candy-toggle:hover {
        color: #fff4e0;
        border-color: rgba(255, 220, 164, .35);
        background: rgba(23, 37, 58, .9);
      }
    `;
    shadow.appendChild(style);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <canvas class="christmas-candy-canvas" id="christmas-candy-canvas" aria-hidden="true"></canvas>
      <div class="input-stage agy-christmas-candy-stage">
        <div class="christmas-candy-decoration" aria-hidden="true">${decorationHtml}</div>
        <button class="christmas-candy-toggle" id="christmas-candy-toggle" type="button" aria-pressed="true"></button>
      </div>
    `;
    while (wrapper.firstChild) shadow.appendChild(wrapper.firstChild);
    document.documentElement.appendChild(host);
    stage = shadow.querySelector('.agy-christmas-candy-stage');
    position();
    effect = window.ChristmasCandy.init({
      root: stage,
      surface: target,
      canvas: shadow.querySelector('#christmas-candy-canvas'),
      snowCanvas: shadow.querySelector('#christmas-candy-snowdrift'),
      toggle: shadow.querySelector('#christmas-candy-toggle'),
    });
    resizeObserver = new ResizeObserver(() => {
      if (position()) effect?.resize();
    });
    resizeObserver.observe(target);
  };

  const sync = () => {
    if (disposed) return 'disposed';
    if (hasConflict()) {
      teardown();
      return 'conflict';
    }
    const nextTarget = findTarget();
    if (!nextTarget) {
      teardown();
      return 'idle';
    }
    if (target !== nextTarget || !host?.isConnected || !style?.isConnected) {
      teardown();
      target = nextTarget;
      try {
        create();
      } catch {
        teardown();
        return 'error';
      }
    } else if (position()) {
      effect?.resize();
    }
    return 'active';
  };

  const api = {
    owner,
    hash,
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      clearInterval(timer);
      teardown();
      if (globalThis.__agyChristmasCandyRuntime === api) {
        delete globalThis.__agyChristmasCandyRuntime;
      }
    },
  };
  globalThis.__agyChristmasCandyRuntime = api;
  const timer = setInterval(sync, 1500);
  sync();
  return true;
}
