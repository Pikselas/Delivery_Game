import { HudComponent } from './HudComponent.js';

export class SpeedCard extends HudComponent {
  constructor(bus) {
    const el = document.createElement('div');
    el.className = 'speed-card';
    el.innerHTML = `
      <div class="speed-val"><span data-ref="speed">0</span> <small>km/h</small></div>
      <div class="dist-val">Distance: <span data-ref="dist">0</span> m</div>
      <div data-ref="turn" class="turn-pill"></div>
      <div data-ref="hit" class="hit-pill">BOUNDARY</div>
    `;
    super(bus, el);

    this.speedEl = el.querySelector('[data-ref="speed"]');
    this.distEl = el.querySelector('[data-ref="dist"]');
    this.turnEl = el.querySelector('[data-ref="turn"]');
    this.hitEl = el.querySelector('[data-ref="hit"]');

    this.subscribe('hud:telemetry', ({ speedKmh, distance, hitActive, upcomingTurn }) => {
      this.speedEl.textContent = speedKmh;
      this.distEl.textContent = distance;
      this.hitEl.classList.toggle('show', hitActive);
      if (upcomingTurn) {
        this.turnEl.textContent = upcomingTurn;
        this.turnEl.classList.add('show');
      } else {
        this.turnEl.classList.remove('show');
      }
    });
  }
}
