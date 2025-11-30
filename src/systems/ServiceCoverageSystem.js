import { BuildingTypes } from '../ecs/components.js';

export class ServiceCoverageSystem {
  constructor(game) {
    this.game = game;
    this.updateTimer = 0;
    this.updateInterval = 2; // Update coverage every 2 seconds
  }

  update(world, deltaTime) {
    const state = this.game.gameState;
    if (state.paused) return;

    this.updateTimer += deltaTime * state.gameSpeed;

    if (this.updateTimer >= this.updateInterval) {
      this.updateTimer = 0;
      this.calculateCoverage(state);
    }
  }

  calculateCoverage(state) {
    // Reset all coverage
    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellData = state.getGridData(x, y);
        if (cellData && cellData.building) {
          cellData.building.hasPower = false;
          cellData.building.hasWater = false;
          cellData.building.hasSewage = false;
        }
      }
    }

    // Find all utility buildings and calculate their coverage
    const powerSources = [];
    const waterSources = [];
    const sewageSources = [];

    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellData = state.getGridData(x, y);
        if (cellData && cellData.building) {
          const building = cellData.building;
          const type = building.buildingType || building.type;

          // Categorize utility buildings
          if (
            type >= BuildingTypes.COAL_POWER_PLANT &&
            type <= BuildingTypes.NUCLEAR_PLANT
          ) {
            powerSources.push({ x, y, radius: building.serviceRadius });
          } else if (
            type >= BuildingTypes.WATER_PUMP &&
            type <= BuildingTypes.WATER_TREATMENT
          ) {
            waterSources.push({ x, y, radius: building.serviceRadius });
          } else if (
            type >= BuildingTypes.SEWAGE_PLANT_SMALL &&
            type <= BuildingTypes.SEWAGE_PLANT_LARGE
          ) {
            sewageSources.push({ x, y, radius: building.serviceRadius });
          }
        }
      }
    }

    // Apply coverage from each source
    this.applyCoverage(state, powerSources, 'hasPower');
    this.applyCoverage(state, waterSources, 'hasWater');
    this.applyCoverage(state, sewageSources, 'hasSewage');

    // Update global city stats
    this.updateCityStats(state);
  }

  applyCoverage(state, sources, propertyName) {
    for (const source of sources) {
      const maxDistance = source.radius;

      // Find all adjacent roads to the utility building
      const adjacentRoads = this.getAdjacentRoads(state, source.x, source.y);

      // Start flood fill from each adjacent road
      const allCoveredCells = new Set();
      for (const road of adjacentRoads) {
        const coveredCells = this.floodFillRoads(
          state,
          road.x,
          road.y,
          maxDistance,
        );
        for (const cell of coveredCells) {
          allCoveredCells.add(`${cell.x},${cell.y}`);
        }
      }

      // Apply coverage to all buildings on or adjacent to covered roads
      for (const cellKey of allCoveredCells) {
        const [x, y] = cellKey.split(',').map(Number);

        // Check the road cell itself
        const cellData = state.getGridData(x, y);
        if (cellData && cellData.building) {
          cellData.building[propertyName] = true;
        }

        // Also check all adjacent cells to this road
        const directions = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ];
        for (const [dx, dy] of directions) {
          const nx = x + dx;
          const ny = y + dy;
          if (
            nx >= 0 &&
            nx < state.gridWidth &&
            ny >= 0 &&
            ny < state.gridHeight
          ) {
            const adjacentData = state.getGridData(nx, ny);
            if (adjacentData && adjacentData.building) {
              adjacentData.building[propertyName] = true;
            }
          }
        }
      }
    }
  }

  getAdjacentRoads(state, x, y) {
    const roads = [];
    const directions = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];

    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;
      if (
        nx >= 0 &&
        nx < state.gridWidth &&
        ny >= 0 &&
        ny < state.gridHeight &&
        state.getGridCell(nx, ny) === 1
      ) {
        roads.push({ x: nx, y: ny });
      }
    }

    return roads;
  }

  floodFillRoads(state, startX, startY, maxDistance) {
    const covered = [];
    const visited = new Set();
    const queue = [{ x: startX, y: startY, distance: 0 }];

    visited.add(`${startX},${startY}`);

    while (queue.length > 0) {
      const current = queue.shift();

      // Add this cell to covered list
      covered.push({ x: current.x, y: current.y, distance: current.distance });

      // Don't expand beyond max distance
      if (current.distance >= maxDistance) continue;

      // Check all 4 neighbors
      const neighbors = [
        { x: current.x + 1, y: current.y },
        { x: current.x - 1, y: current.y },
        { x: current.x, y: current.y + 1 },
        { x: current.x, y: current.y - 1 },
      ];

      for (const neighbor of neighbors) {
        const key = `${neighbor.x},${neighbor.y}`;

        // Skip if out of bounds or already visited
        if (
          neighbor.x < 0 ||
          neighbor.x >= state.gridWidth ||
          neighbor.y < 0 ||
          neighbor.y >= state.gridHeight ||
          visited.has(key)
        ) {
          continue;
        }

        const cellType = state.getGridCell(neighbor.x, neighbor.y);

        // Only spread along roads (cellType === 1)
        if (cellType === 1) {
          visited.add(key);
          queue.push({
            x: neighbor.x,
            y: neighbor.y,
            distance: current.distance + 1,
          });
        }
      }
    }

    return covered;
  }

  updateCityStats(state) {
    let totalBuildings = 0;
    let buildingsWithPower = 0;
    let buildingsWithWater = 0;
    let buildingsWithSewage = 0;

    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellData = state.getGridData(x, y);
        const cellType = state.getGridCell(x, y);

        if (
          cellData &&
          cellData.building &&
          (cellType === 2 || cellType === 3 || cellType === 4)
        ) {
          totalBuildings++;
          if (cellData.building.hasPower) buildingsWithPower++;
          if (cellData.building.hasWater) buildingsWithWater++;
          if (cellData.building.hasSewage) buildingsWithSewage++;
        }
      }
    }

    // Update percentages (0-100)
    state.stats.power = totalBuildings
      ? Math.round((buildingsWithPower / totalBuildings) * 100)
      : 100;
    state.stats.water = totalBuildings
      ? Math.round((buildingsWithWater / totalBuildings) * 100)
      : 100;
    state.stats.sewage = totalBuildings
      ? Math.round((buildingsWithSewage / totalBuildings) * 100)
      : 100;
  }

  // Check if a specific location has coverage
  hasServiceAt(x, y, serviceName) {
    const state = this.game.gameState;
    const cellData = state.getGridData(x, y);

    if (cellData && cellData.building) {
      switch (serviceName) {
        case 'power':
          return cellData.building.hasPower;
        case 'water':
          return cellData.building.hasWater;
        case 'sewage':
          return cellData.building.hasSewage;
      }
    }

    return false;
  }
}
