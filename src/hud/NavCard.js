import { HudComponent } from './HudComponent.js';

export class NavCard extends HudComponent {
  constructor(bus) {
    const el = document.createElement('aside');
    el.className = 'nav-card';
    el.innerHTML = `
      <div class="nav-header">
        <span class="nav-tag" data-ref="tag">DISPATCH #1</span>
        <span class="era-badge" data-ref="badge">MODERN CITY</span>
      </div>
      <div class="nav-next" data-ref="next">Loading route…</div>
      <ol class="nav-steps" data-ref="steps"></ol>
    `;
    super(bus, el);

    this.tagEl = el.querySelector('[data-ref="tag"]');
    this.badgeEl = el.querySelector('[data-ref="badge"]');
    this.nextEl = el.querySelector('[data-ref="next"]');
    this.stepsEl = el.querySelector('[data-ref="steps"]');

    this.subscribe('mission:updated', (state) => this._update(state));
  }

  _update({ missionNumber, eraBadge, nextText, stepLabels, activeStepIdx }) {
    this.tagEl.textContent = `DISPATCH #${missionNumber}`;
    this.badgeEl.textContent = eraBadge;
    this.nextEl.textContent = nextText;

    this.stepsEl.innerHTML = stepLabels
      .map((label, i) => {
        const cls = i < activeStepIdx ? 'done' : (i === activeStepIdx ? 'active' : '');
        const prefix = i < activeStepIdx ? '✓' : (i === activeStepIdx ? '▶' : '•');
        return `<li class="${cls}"><span>${prefix}</span><span>${label}</span></li>`;
      })
      .join('');
  }
}
