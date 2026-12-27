import { StatusBadge } from './StatusBadge.js';
import { TopToolbar } from './TopToolbar.js';
import { NavCard } from './NavCard.js';
import { GatePanel } from './GatePanel.js';
import { CompleteCard } from './CompleteCard.js';
import { SpeedCard } from './SpeedCard.js';
import { LoaderOverlay } from './LoaderOverlay.js';

/**
 * Mounts and manages all independent HUD components against a container element.
 */
export class HudManager {
  constructor(mountEl, bus) {
    this.mountEl = mountEl;
    this.bus = bus;
    this.components = [
      new StatusBadge(bus),
      new TopToolbar(bus),
      new NavCard(bus),
      new GatePanel(bus),
      new CompleteCard(bus),
      new SpeedCard(bus),
      new LoaderOverlay(bus),
    ];

    for (const c of this.components) c.mount(mountEl);

    const hint = document.createElement('div');
    hint.className = 'controls-hint';
    hint.innerHTML = `
      <kbd>W</kbd>/<kbd>↑</kbd> Drive
      <span>·</span>
      <kbd>S</kbd>/<kbd>↓</kbd> Reverse
      <span>·</span>
      <kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd> Steer
      <span>·</span>
      <kbd>Space</kbd> Brake
      <span>·</span>
      <kbd>R</kbd> Reset
    `;
    mountEl.appendChild(hint);
    this._hintEl = hint;
  }

  destroy() {
    for (const c of this.components) c.destroy();
    this._hintEl.remove();
  }
}
