/**
 * Isolated Shadow DOM on-page visual feedback matching the compact reference UX:
 * 1. Centered bottom horizontal progress pill: `[dot] Filling X of Y [thin bar] | ■ Stop`
 * 2. Subtle green verified border flash on fields as they pass DOM verification.
 * 3. Amber focus ring + compact floating "Answer it" chip on the next field
 *    that needs the user's input (never modifies page layout or clicks anything).
 */

const HOST_ID = 'autofy-floating-progress-host';
const ATTENTION_CHIP_ID = 'autofy-attention-chip-host';
const AUTO_HIDE_DONE_MS = 2800;

const PILL_STYLES = `
  :host {
    all: initial;
    position: fixed;
    left: 50%;
    bottom: 18px;
    transform: translateX(-50%);
    z-index: 2147483640;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    pointer-events: none;
  }
  .card {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    height: 36px;
    padding: 0 8px 0 12px;
    background: #ffffff;
    border: 1px solid #d8d1c4;
    border-radius: 6px;
    box-shadow: 0 8px 24px rgba(17, 66, 57, 0.14), 0 2px 6px rgba(17, 66, 57, 0.08);
    color: #18221f;
    box-sizing: border-box;
    white-space: nowrap;
    max-width: calc(100vw - 24px);
  }
  .top {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: #15803d;
    flex-shrink: 0;
  }
  .dot.pulse {
    animation: autofy-pulse 1.15s ease-in-out infinite;
  }
  .dot.done {
    background: #15803d;
  }
  .dot.warn {
    background: #c25e18;
  }
  .dot.stopped {
    background: #64748b;
  }
  @keyframes autofy-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.4; transform: scale(0.8); }
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    color: #18221f;
    font-variant-numeric: tabular-nums;
  }
  .detail {
    display: none;
  }
  .track {
    width: 56px;
    height: 4px;
    border-radius: 999px;
    background: #ebe5d9;
    overflow: hidden;
    flex-shrink: 0;
  }
  .bar {
    height: 100%;
    border-radius: 999px;
    background: #15803d;
    transition: width 160ms ease;
    width: 0%;
  }
  .bar.done {
    background: #15803d;
  }
  .divider {
    width: 1px;
    height: 16px;
    background: #e5dfd3;
    flex-shrink: 0;
  }
  .counts {
    display: none;
  }
  .stop-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: none;
    background: transparent;
    color: #3b4441;
    border-radius: 4px;
    padding: 4px 7px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }
  .stop-btn:hover {
    background: #f5f2eb;
    color: #be123c;
  }
  .stop-btn::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 1px;
    background: #475569;
    display: inline-block;
  }
  .stop-btn:hover::before {
    background: #be123c;
  }
  .close-btn {
    border: none;
    background: transparent;
    color: #64748b;
    font-size: 14px;
    line-height: 1;
    cursor: pointer;
    padding: 2px 5px;
    border-radius: 4px;
  }
  .close-btn:hover {
    background: #f5f2eb;
    color: #114239;
  }
`;

const CHIP_STYLES = `
  :host {
    all: initial;
    position: fixed;
    z-index: 2147483641;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    pointer-events: none;
  }
  .chip {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #b45309;
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 999px;
    box-shadow: 0 4px 12px rgba(180, 83, 9, 0.28);
    cursor: pointer;
    border: 1px solid #92400e;
    white-space: nowrap;
  }
  .chip:hover {
    background: #92400e;
  }
`;

export function createProgressOverlay({ doc = globalThis.document, onStop } = {}) {
  let host = null;
  let shadow = null;
  let els = null;
  let hideTimer = null;

  let attentionEl = null;
  let prevAttentionOutline = '';
  let prevAttentionOffset = '';
  let prevAttentionRadius = '';
  let chipHost = null;
  const flashedNodes = new Set();

  const clearHideTimer = () => {
    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
  };

  const ensureMounted = () => {
    if (!doc?.createElement || !doc?.body) return null;
    if (host && host.isConnected !== false) return els;

    const existing = doc.getElementById?.(HOST_ID);
    if (existing) {
      try {
        existing.remove();
      } catch {
        // Ignore cleanup failures.
      }
    }

    host = doc.createElement('div');
    host.id = HOST_ID;
    host.setAttribute?.('data-autofy-ui', 'progress');
    host.setAttribute?.('role', 'status');
    host.setAttribute?.('aria-live', 'polite');

    shadow =
      typeof host.attachShadow === 'function'
        ? host.attachShadow({ mode: 'open' })
        : host;

    const style = doc.createElement('style');
    style.textContent = PILL_STYLES;

    const card = doc.createElement('div');
    card.className = 'card';

    const top = doc.createElement('div');
    top.className = 'top';

    const brand = doc.createElement('div');
    brand.className = 'brand';

    const dot = doc.createElement('span');
    dot.className = 'dot pulse';

    const title = doc.createElement('span');
    title.className = 'title';
    title.textContent = 'Autofy';

    brand.appendChild(dot);
    brand.appendChild(title);

    const track = doc.createElement('div');
    track.className = 'track';
    const bar = doc.createElement('div');
    bar.className = 'bar';
    track.appendChild(bar);

    const divider = doc.createElement('span');
    divider.className = 'divider';

    const stopBtn = doc.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'stop-btn';
    stopBtn.textContent = 'Stop';
    stopBtn.addEventListener?.('click', (event) => {
      event?.stopPropagation?.();
      if (typeof onStop === 'function') onStop();
    });

    const closeBtn = doc.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '×';
    closeBtn.setAttribute?.('aria-label', 'Dismiss Autofy progress');
    closeBtn.style.display = 'none';
    closeBtn.addEventListener?.('click', () => hide());

    top.appendChild(brand);
    top.appendChild(track);
    top.appendChild(divider);
    top.appendChild(stopBtn);
    top.appendChild(closeBtn);

    const detail = doc.createElement('div');
    detail.className = 'detail';
    detail.textContent = '';

    const counts = doc.createElement('div');
    counts.className = 'counts';

    card.appendChild(top);
    card.appendChild(detail);
    card.appendChild(counts);

    shadow.appendChild(style);
    shadow.appendChild(card);
    doc.body.appendChild(host);

    els = { card, dot, title, detail, bar, divider, counts, stopBtn, closeBtn };
    return els;
  };

  const clearAttention = () => {
    if (attentionEl?.style) {
      try {
        attentionEl.style.outline = prevAttentionOutline;
        attentionEl.style.outlineOffset = prevAttentionOffset;
        attentionEl.style.borderRadius = prevAttentionRadius;
      } catch {
        // Element may be detached.
      }
    }
    attentionEl = null;
    prevAttentionOutline = '';
    prevAttentionOffset = '';
    prevAttentionRadius = '';

    if (chipHost) {
      try {
        chipHost.remove();
      } catch {
        // Ignore removal errors.
      }
      chipHost = null;
    }
    const stray = doc?.getElementById?.(ATTENTION_CHIP_ID);
    if (stray) {
      try {
        stray.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
  };

  const flashField = (el) => {
    if (!el?.style || flashedNodes.has(el)) return;
    flashedNodes.add(el);
    const prevOutline = el.style.outline || '';
    const prevOffset = el.style.outlineOffset || '';
    const prevTransition = el.style.transition || '';
    try {
      el.style.transition = 'outline-color 180ms ease';
      el.style.outline = '2px solid #15803d';
      el.style.outlineOffset = '1px';
      el.setAttribute?.('data-autofy-filled', 'true');
    } catch {
      flashedNodes.delete(el);
      return;
    }
    setTimeout(() => {
      flashedNodes.delete(el);
      try {
        el.style.outline = prevOutline;
        el.style.outlineOffset = prevOffset;
        el.style.transition = prevTransition;
      } catch {
        // Detached node.
      }
    }, 2600);
  };

  const showAttentionField = (el, { chipLabel = 'Answer it' } = {}) => {
    clearAttention();
    if (!el) return false;
    try {
      el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      el.focus?.({ preventScroll: true });
    } catch {
      // Ignore focus failures on non-focusable wrappers.
    }

    if (el.style) {
      attentionEl = el;
      prevAttentionOutline = el.style.outline || '';
      prevAttentionOffset = el.style.outlineOffset || '';
      prevAttentionRadius = el.style.borderRadius || '';
      el.style.outline = '2px solid #c25e18';
      el.style.outlineOffset = '2px';
    }

    // Mount compact "Answer it" floating chip beside the field when layout rect exists.
    if (doc?.createElement && doc?.body && typeof el.getBoundingClientRect === 'function') {
      try {
        const rect = el.getBoundingClientRect();
        const win = globalThis.window;
        if (rect && rect.width > 0 && win) {
          chipHost = doc.createElement('div');
          chipHost.id = ATTENTION_CHIP_ID;
          chipHost.setAttribute?.('data-autofy-ui', 'attention');
          const chipShadow =
            typeof chipHost.attachShadow === 'function'
              ? chipHost.attachShadow({ mode: 'open' })
              : chipHost;
          const style = doc.createElement('style');
          style.textContent = CHIP_STYLES;
          const btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'chip';
          btn.textContent = chipLabel;
          btn.addEventListener?.('click', () => {
            try {
              el.focus?.();
            } catch {
              // Ignore.
            }
          });
          chipShadow.appendChild(style);
          chipShadow.appendChild(btn);

          const topPx = Math.max(8, Math.min((win.innerHeight || 720) - 40, rect.top + rect.height / 2 - 14));
          const preferRight = rect.right + 104 < (win.innerWidth || 1280);
          if (preferRight) {
            chipHost.style.left = `${Math.round(rect.right + 10)}px`;
          } else {
            chipHost.style.left = `${Math.max(8, Math.round(rect.right - 92))}px`;
          }
          chipHost.style.top = `${Math.round(topPx)}px`;
          doc.body.appendChild(chipHost);
        }
      } catch {
        // Non-fatal positioning failure.
      }
    }

    return true;
  };

  const update = (progress = {}) => {
    clearHideTimer();
    const ui = ensureMounted();
    if (!ui) return;

    const stage = progress.stage || 'filling';
    const total = Number(progress.total || 0);
    const currentIndex = Number(progress.currentIndex || 0);
    const done = Number(progress.filled || 0) + Number(progress.alreadyPopulated || 0);
    const unresolved = Number(progress.unresolved || 0);

    if (stage === 'scanning') {
      ui.dot.className = 'dot pulse';
      ui.bar.className = 'bar';
      ui.title.textContent = total > 0 ? `Reading ${total} questions` : 'Reading form';
      ui.bar.style.width = total > 0 ? '32%' : '16%';
      ui.divider.style.display = 'inline-block';
      ui.stopBtn.style.display = 'inline-flex';
      ui.closeBtn.style.display = 'none';
      return;
    }

    if (stage === 'filling') {
      const pct = total > 0 ? Math.min(100, Math.round((currentIndex / total) * 100)) : 0;
      ui.dot.className = 'dot pulse';
      ui.bar.className = 'bar';
      ui.title.textContent =
        total > 0 ? `Filling ${Math.min(currentIndex, total)} of ${total}` : 'Filling form';
      ui.bar.style.width = `${pct}%`;
      ui.divider.style.display = 'inline-block';
      ui.stopBtn.style.display = 'inline-flex';
      ui.closeBtn.style.display = 'none';
      return;
    }

    if (stage === 'stopped') {
      ui.dot.className = 'dot stopped';
      ui.bar.className = 'bar';
      ui.title.textContent = `Stopped · ${done} kept`;
      ui.divider.style.display = 'inline-block';
      ui.stopBtn.style.display = 'none';
      ui.closeBtn.style.display = 'inline-block';
      hideTimer = setTimeout(hide, 1800);
      return;
    }

    if (stage === 'completed') {
      ui.dot.className = unresolved > 0 ? 'dot warn' : 'dot done';
      ui.bar.className = 'bar done';
      ui.bar.style.width = '100%';
      ui.title.textContent =
        unresolved > 0 ? `${done} filled · ${unresolved} left` : `${done} filled`;
      ui.divider.style.display = 'inline-block';
      ui.stopBtn.style.display = 'none';
      ui.closeBtn.style.display = 'inline-block';
      hideTimer = setTimeout(hide, AUTO_HIDE_DONE_MS);
    }
  };

  const hide = () => {
    clearHideTimer();
    clearAttention();
    if (host) {
      try {
        host.remove();
      } catch {
        // Ignore removal errors.
      }
      host = null;
      shadow = null;
      els = null;
    }
  };

  return {
    update,
    flashField,
    showAttentionField,
    clearAttention,
    hide,
    isVisible() {
      return Boolean(host && host.isConnected !== false);
    },
  };
}
