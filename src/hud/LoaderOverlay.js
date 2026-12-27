import { HudComponent } from './HudComponent.js';

export class LoaderOverlay extends HudComponent {
  constructor(bus) {
    const el = document.createElement('div');
    el.id = 'loader';
    el.innerHTML = `
      <div class="loader-card">
        <div class="spinner"></div>
        <div class="loader-title">Starting 75LK-L &amp; Multi-Era City…</div>
        <div class="loader-sub" data-ref="status">Loading city blocks &amp; era roadblocks…</div>
      </div>
    `;
    super(bus, el);
    this.statusEl = el.querySelector('[data-ref="status"]');

    this.subscribe('loader:status', ({ text }) => {
      this.statusEl.textContent = text;
    });
    this.subscribe('loader:hide', () => {
      this.el.classList.add('hidden');
    });
  }
}
