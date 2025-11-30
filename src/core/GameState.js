export class GameState {
  constructor() {
    // Grid settings
    this.gridSize = 32; // Size of each grid cell in pixels
    this.gridWidth = 100; // Number of cells wide
    this.gridHeight = 100; // Number of cells tall

    // Camera/viewport
    this.camera = {
      x: 0,
      y: 0,
      zoom: 1,
    };

    // Budget (increased for easier start)
    this.budget = 100000;
    this.income = 0;
    this.expenses = 0;

    // Tax rates (percentage)
    this.taxRates = {
      residential: 5,
      commercial: 7,
      industrial: 6,
    };

    // City stats
    this.population = 0;
    this.stats = {
      power: 100,
      water: 100,
      sewage: 100,
      education: 50,
      crime: 0,
      health: 100,
    };

    // Current tool/mode
    this.currentTool = 'road'; // 'road', 'zone-residential', 'zone-commercial', 'zone-industrial', 'bulldoze', 'place-building'
    this.currentBuilding = null; // BuildingType ID when placing utility buildings
    this.currentOverlay = 'none'; // Current overlay mode (see OverlayTypes)

    // Grid data - using typed arrays for performance
    this.grid = new Uint8Array(this.gridWidth * this.gridHeight);
    // Grid cell types: 0=empty, 1=road, 2=res zone, 3=com zone, 4=ind zone, 5=building
    this.gridData = new Array(this.gridWidth * this.gridHeight).fill(null);

    // Time
    this.time = 0;
    this.gameSpeed = 1; // Speed multiplier
    this.paused = false;
  }

  getGridIndex(x, y) {
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) {
      return -1;
    }
    return y * this.gridWidth + x;
  }

  getGridCell(x, y) {
    const index = this.getGridIndex(x, y);
    return index >= 0 ? this.grid[index] : 0;
  }

  setGridCell(x, y, type) {
    const index = this.getGridIndex(x, y);
    if (index >= 0) {
      this.grid[index] = type;
    }
  }

  getGridData(x, y) {
    const index = this.getGridIndex(x, y);
    return index >= 0 ? this.gridData[index] : null;
  }

  setGridData(x, y, data) {
    const index = this.getGridIndex(x, y);
    if (index >= 0) {
      this.gridData[index] = data;
    }
  }

  // Convert screen coordinates to grid coordinates
  screenToGrid(screenX, screenY) {
    const worldX = screenX / this.camera.zoom + this.camera.x;
    const worldY = screenY / this.camera.zoom + this.camera.y;
    return {
      x: Math.floor(worldX / this.gridSize),
      y: Math.floor(worldY / this.gridSize),
    };
  }

  // Convert grid coordinates to world coordinates
  gridToWorld(gridX, gridY) {
    return {
      x: gridX * this.gridSize,
      y: gridY * this.gridSize,
    };
  }
}
