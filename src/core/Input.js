import { BuildingConfig } from '../ecs/components.js';
import { OverlayTypes } from './OverlayTypes.js';

export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.isDragging = false;

    this.setupEventListeners();
  }

  setupEventListeners() {
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
    this.canvas.addEventListener('wheel', (e) => this.onWheel(e));
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;

    // Pan camera with middle mouse
    if (this.mouseDown && e.buttons === 4) {
      const dx = e.movementX / this.game.gameState.camera.zoom;
      const dy = e.movementY / this.game.gameState.camera.zoom;
      this.game.gameState.camera.x -= dx;
      this.game.gameState.camera.y -= dy;
      this.isDragging = true;
    } else if (this.mouseDown && e.buttons === 1) {
      // Left mouse button - use current tool
      this.useTool();
    }
  }

  onMouseDown(e) {
    this.mouseDown = true;

    if (e.button === 0) {
      // Left click - use tool
      this.useTool();
    }
  }

  onMouseUp(e) {
    this.mouseDown = false;
    this.isDragging = false;
  }

  onWheel(e) {
    e.preventDefault();
    const state = this.game.gameState;
    const camera = state.camera;

    // Get world position under cursor before zoom
    const worldX = this.mouseX / camera.zoom + camera.x;
    const worldY = this.mouseY / camera.zoom + camera.y;

    // Calculate new zoom
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.25, Math.min(3, camera.zoom * zoomFactor));

    // Update zoom
    camera.zoom = newZoom;

    // Adjust camera position to keep the same world position under cursor
    camera.x = worldX - this.mouseX / newZoom;
    camera.y = worldY - this.mouseY / newZoom;
  }

  onKeyDown(e) {
    const state = this.game.gameState;

    switch (e.key) {
      // Overlay shortcuts
      case 'Escape':
        state.currentOverlay = OverlayTypes.NONE;
        break;
      case 'F1':
        state.currentOverlay = OverlayTypes.POWER;
        break;
      case 'F2':
        state.currentOverlay = OverlayTypes.WATER;
        break;
      case 'F3':
        state.currentOverlay = OverlayTypes.SEWAGE;
        break;
      case 'F4':
        state.currentOverlay = OverlayTypes.EDUCATION;
        break;
      case 'F5':
        state.currentOverlay = OverlayTypes.POLICE;
        break;
      case 'F6':
        state.currentOverlay = OverlayTypes.FIRE;
        break;
      case 'F7':
        state.currentOverlay = OverlayTypes.HEALTH;
        break;
      case 'F8':
        state.currentOverlay = OverlayTypes.WEALTH;
        break;
      case 'F9':
        state.currentOverlay = OverlayTypes.UNEMPLOYMENT;
        break;
      case 'F10':
        state.currentOverlay = OverlayTypes.LAND_VALUE;
        break;
      case 'F11':
        state.currentOverlay = OverlayTypes.POPULATION_DENSITY;
        break;
      case 'F12':
        state.currentOverlay = OverlayTypes.TRAFFIC;
        break;
      case 'q':
      case 'Q':
        state.currentOverlay = OverlayTypes.JOB_LEVELS;
        break;
      case 'w':
      case 'W':
        state.currentOverlay = OverlayTypes.BUILDING_LEVEL;
        break;
      case 'e':
      case 'E':
        state.currentOverlay = OverlayTypes.HAPPINESS;
        break;

      // Tool shortcuts
      case '1':
        state.currentTool = 'zone-residential';
        state.currentBuilding = null;
        break;
      case '2':
        state.currentTool = 'zone-commercial';
        state.currentBuilding = null;
        break;
      case '3':
        state.currentTool = 'zone-industrial';
        state.currentBuilding = null;
        break;
      case 'r':
      case 'R':
        state.currentTool = 'road';
        state.currentBuilding = null;
        break;
      case 'b':
      case 'B':
        state.currentTool = 'bulldoze';
        state.currentBuilding = null;
        if (this.game.renderSystem) {
          this.game.renderSystem.showServiceRadius = false;
        }
        break;

      // Game control shortcuts
      case ' ':
        e.preventDefault();
        state.paused = !state.paused;
        break;
      case '+':
      case '=':
        state.gameSpeed = Math.min(3, state.gameSpeed + 0.25);
        break;
      case '-':
      case '_':
        state.gameSpeed = Math.max(0.25, state.gameSpeed - 0.25);
        break;
    }
  }

  useTool() {
    const state = this.game.gameState;
    const gridPos = state.screenToGrid(this.mouseX, this.mouseY);

    if (
      gridPos.x < 0 ||
      gridPos.x >= state.gridWidth ||
      gridPos.y >= state.gridHeight ||
      gridPos.y < 0
    ) {
      return;
    }

    const currentCell = state.getGridCell(gridPos.x, gridPos.y);

    switch (state.currentTool) {
      case 'road':
        if (currentCell === 0 && state.budget >= 10) {
          state.setGridCell(gridPos.x, gridPos.y, 1);
          state.budget -= 10;
        }
        break;

      case 'zone-residential':
        // Can only zone on EMPTY cells adjacent to roads
        if (
          currentCell === 0 &&
          this.isAdjacentToRoad(state, gridPos.x, gridPos.y)
        ) {
          state.setGridCell(gridPos.x, gridPos.y, 2);
          // Zoning is FREE!
        }
        break;

      case 'zone-commercial':
        // Can only zone on EMPTY cells adjacent to roads
        if (
          currentCell === 0 &&
          this.isAdjacentToRoad(state, gridPos.x, gridPos.y)
        ) {
          state.setGridCell(gridPos.x, gridPos.y, 3);
        }
        break;

      case 'zone-industrial':
        // Can only zone on EMPTY cells adjacent to roads
        if (
          currentCell === 0 &&
          this.isAdjacentToRoad(state, gridPos.x, gridPos.y)
        ) {
          state.setGridCell(gridPos.x, gridPos.y, 4);
        }
        break;

      case 'place-building':
        // Utility buildings must be on EMPTY cells adjacent to roads
        if (currentCell === 0 && state.currentBuilding) {
          // Check if adjacent to road
          if (this.isAdjacentToRoad(state, gridPos.x, gridPos.y)) {
            const config = BuildingConfig[state.currentBuilding];
            if (config && state.budget >= config.cost) {
              // Place utility building
              state.setGridCell(gridPos.x, gridPos.y, 5); // 5 = utility building
              state.setGridData(gridPos.x, gridPos.y, {
                building: {
                  buildingType: state.currentBuilding,
                  level: 1,
                  serviceRadius: config.serviceRadius || 0,
                  hasPower: true, // Utilities have their own power
                  hasWater: true,
                  hasSewage: true,
                },
              });
              state.budget -= config.cost;
            }
          }
        }
        break;

      case 'bulldoze':
        if (currentCell !== 0) {
          state.setGridCell(gridPos.x, gridPos.y, 0);
          state.setGridData(gridPos.x, gridPos.y, null);
          state.budget += 5; // Small refund
        }
        break;
    }
  }

  isAdjacentToRoad(state, x, y) {
    const directions = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];

    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;
      if (state.getGridCell(nx, ny) === 1) {
        return true;
      }
    }
    return false;
  }

  getMouseGridPosition() {
    return this.game.gameState.screenToGrid(this.mouseX, this.mouseY);
  }
}
