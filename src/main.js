import { EventBus } from './core/EventBus.js';
import { AssetLoader } from './core/AssetLoader.js';
import { RenderPipeline } from './rendering/RenderPipeline.js';
import { GameEngine } from './game/GameEngine.js';
import { HudManager } from './hud/HudManager.js';

const bus = new EventBus();
const canvasWrap = document.getElementById('canvas-wrap');
const hudRoot = document.getElementById('hud-root');

const pipeline = new RenderPipeline(canvasWrap, bus);
const hud = new HudManager(hudRoot, bus);
const engine = new GameEngine(bus, pipeline);
const loader = new AssetLoader();

async function bootstrap() {
  try {
    const assets = await loader.loadAll((text) => {
      bus.emit('loader:status', { text });
    });
    engine.initFromAssets(assets);
    bus.emit('loader:hide');
    console.log('75LK-L Multi-Era Delivery initialized (decoupled component architecture).');
  } catch (err) {
    bus.emit('loader:status', {
      text: 'Failed to load multi-era GLB assets. Check local HTTP server.',
    });
    console.error(err);
  }
}

bootstrap();

// Expose clean debug reference if needed
window.__DELIVERY_APP__ = { bus, pipeline, hud, engine };
