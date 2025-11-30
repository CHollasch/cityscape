import { createWorld } from 'bitecs';
import { RenderSystem } from './systems/render/RenderSystem.js';
import { GridSystem } from './systems/GridSystem.js';
import { BudgetSystem } from './systems/BudgetSystem.js';
import { PersonSystem } from './systems/PersonSystem.js';
import { ServiceCoverageSystem } from './systems/ServiceCoverageSystem.js';
import { PathfindingSystem } from './systems/PathfindingSystem.js';
import { EducationSystem } from './systems/EducationSystem.js';
import { OverlayRenderer } from './systems/OverlayRenderer.js';
import { SaveManager } from './core/SaveManager.js';
import { GameState } from './core/GameState.js';
import { Input } from './core/Input.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = createWorld();
    this.gameState = new GameState();

    // Set canvas size
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Initialize systems
    this.gridSystem = new GridSystem(this);
    this.budgetSystem = new BudgetSystem(this);
    this.serviceCoverageSystem = new ServiceCoverageSystem(this);
    this.pathfindingSystem = new PathfindingSystem(this);
    this.personSystem = new PersonSystem(this, this.pathfindingSystem);
    this.educationSystem = new EducationSystem(this);
    this.overlayRenderer = new OverlayRenderer(this);
    this.saveManager = new SaveManager(this);
    this.renderSystem = new RenderSystem(this);

    this.systems = [
      this.gridSystem,
      this.budgetSystem,
      this.serviceCoverageSystem,
      this.pathfindingSystem,
      this.personSystem,
      this.educationSystem,
      this.saveManager,
      this.renderSystem,
    ];

    // Initialize input (must be after renderSystem exists)
    this.input = new Input(canvas, this);

    // Game loop
    this.lastTime = performance.now();
    this.running = true;
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  update(deltaTime) {
    // Update all systems
    for (const system of this.systems) {
      if (system.update) {
        system.update(this.world, deltaTime);
      }
    }
  }

  render() {
    // Clear canvas
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Render (only RenderSystem has render method)
    if (this.renderSystem.render) {
      this.renderSystem.render(this.ctx);
    }
  }

  loop(currentTime) {
    if (!this.running) return;

    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1); // Cap at 100ms
    this.lastTime = currentTime;

    this.update(deltaTime);
    this.render();

    requestAnimationFrame((time) => this.loop(time));
  }

  start() {
    console.log('Cityscape starting...');
    console.log('Systems initialized:', this.systems.length);

    // Auto-load the first available save
    this.saveManager.loadFirstAvailableSave();

    this.loop(performance.now());
  }

  stop() {
    this.running = false;
  }
}
