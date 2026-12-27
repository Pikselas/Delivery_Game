import { HudComponent } from './HudComponent.js';

export class GatePanel extends HudComponent {
  constructor(bus) {
    const el = document.createElement('section');
    el.className = 'gate-panel hidden';
    el.innerHTML = `
      <div class="gate-title">
        <span class="gate-alert">ROAD BLOCKED</span>
        <span>Inspect the construction hoarding &amp; barrier ahead — select the matching Era to enter:</span>
      </div>
      <div class="gate-buttons">
        <button class="gate-btn" data-era="old"><kbd>1</kbd> Old Era</button>
        <button class="gate-btn" data-era="wartime"><kbd>2</kbd> Wartime Era</button>
        <button class="gate-btn" data-era="y2k"><kbd>3</kbd> Year-2000 Era</button>
        <button class="gate-btn" data-era="modern"><kbd>4</kbd> Modern Era</button>
      </div>
      <div class="gate-feedback" data-ref="feedback"></div>
    `;
    super(bus, el);

    this.feedbackEl = el.querySelector('[data-ref="feedback"]');
    el.querySelector('.gate-buttons').addEventListener('click', (e) => {
      const btn = e.target.closest('.gate-btn');
      if (btn) this.bus.emit('gate:selectEra', { era: btn.dataset.era });
    });

    this.subscribe('gate:visibility', ({ visible }) => {
      this.el.classList.toggle('hidden', !visible);
      if (visible) this.feedbackEl.textContent = '';
    });

    this.subscribe('gate:mismatch', ({ message }) => {
      this.el.classList.remove('shake');
      void this.el.offsetWidth;
      this.el.classList.add('shake');
      this.feedbackEl.textContent = message;
    });
  }
}
