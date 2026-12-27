import { HudComponent } from './HudComponent.js';

export class CompleteCard extends HudComponent {
  constructor(bus) {
    const el = document.createElement('section');
    el.className = 'complete-card hidden';
    el.innerHTML = `
      <div class="complete-tag">DELIVERY COMPLETE</div>
      <h2 data-ref="title">Parcel Dropped Off!</h2>
      <p data-ref="sub">Ready for the next randomized era route.</p>
      <button class="next-btn" data-ref="next">Start Next Delivery <kbd>Enter</kbd></button>
    `;
    super(bus, el);

    this.titleEl = el.querySelector('[data-ref="title"]');
    this.subEl = el.querySelector('[data-ref="sub"]');
    el.querySelector('[data-ref="next"]').addEventListener('click', () => {
      this.bus.emit('mission:next');
    });

    this.subscribe('complete:show', ({ title, sub }) => {
      this.titleEl.textContent = title;
      this.subEl.textContent = sub;
      this.el.classList.remove('hidden');
    });
    this.subscribe('complete:hide', () => {
      this.el.classList.add('hidden');
    });
  }
}
