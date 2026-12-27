import { MODE_BUTTON_TEXT } from '../config.js';
import { HudComponent } from './HudComponent.js';

export class TopToolbar extends HudComponent {
  constructor(bus) {
    const el = document.createElement('div');
    el.className = 'top-toggles';
    el.innerHTML = `
      <div class="score-pill">Deliveries: <strong data-ref="score">0</strong></div>
      <button data-ref="school" class="pill" title="Extend & visit Old High School District">School Area</button>
      <button data-ref="mode" class="pill active" title="Cycle Night Mode / Soft Preview / Day Mode">Night Mode</button>
      <button data-ref="ink" class="pill active" title="Toggle Grease Pencil ink outlines">Ink Lines</button>
      <button data-ref="bloom" class="pill active" title="Toggle nighttime bloom glow">Glow</button>
    `;
    super(bus, el);

    this.scoreEl = el.querySelector('[data-ref="score"]');
    this.btnSchool = el.querySelector('[data-ref="school"]');
    this.btnMode = el.querySelector('[data-ref="mode"]');
    this.btnInk = el.querySelector('[data-ref="ink"]');
    this.btnBloom = el.querySelector('[data-ref="bloom"]');

    this.btnSchool.addEventListener('click', () => this.bus.emit('world:gotoSchool'));
    this.btnMode.addEventListener('click', () => this.bus.emit('render:cycleMode'));
    this.btnInk.addEventListener('click', () => this.bus.emit('render:toggleInk'));
    this.btnBloom.addEventListener('click', () => this.bus.emit('render:toggleBloom'));

    this.subscribe('score:changed', ({ score }) => {
      this.scoreEl.textContent = score;
    });
    this.subscribe('render:modeChanged', ({ mode }) => {
      this.btnMode.textContent = MODE_BUTTON_TEXT[mode];
      this.btnMode.classList.toggle('active', mode !== 'day');
    });
    this.subscribe('render:inkChanged', ({ showInk }) => {
      this.btnInk.classList.toggle('active', showInk);
    });
    this.subscribe('render:bloomChanged', ({ bloomEnabled }) => {
      this.btnBloom.classList.toggle('active', bloomEnabled);
    });
  }
}
