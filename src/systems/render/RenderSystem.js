import { defineQuery } from 'bitecs';
import { Position, Person, BuildingConfig } from '../../ecs/components.js';

export class RenderSystem {
  constructor(game) {
    this.game = game;
    this.personQuery = defineQuery([Position, Person]);

    // UI state (for service radius preview)
    this.showServiceRadius = false;
  }

  update(world, deltaTime) {
    // Rendering doesn't need update logic
  }

  render(ctx) {
    const state = this.game.gameState;
    const camera = state.camera;

    ctx.save();

    // Apply camera transform
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Calculate visible range
    const startX = Math.max(0, Math.floor(camera.x / state.gridSize));
    const startY =  Math.max(0, Math.floor(camera.y / state.gridSize));
    const endX = Math.min(
      state.gridWidth,
      Math.ceil(
        (camera.x + this.game.canvas.width / camera.zoom) / state.gridSize,
      ),
    );
    const endY = Math.min(
      state.gridHeight,
      Math.ceil(
        (camera.y + this.game.canvas.height / camera.zoom) / state.gridSize,
      ),
    );

    // Draw grid
    this.drawGrid(ctx, state, startX, startY, endX, endY);

    // Draw cells and buildings
    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        this.drawCell(ctx, state, x, y);
      }
    }

    // Draw service coverage preview if a utility building is selected
    if (this.showServiceRadius && state.currentBuilding) {
      const mousePos = this.game.input.getMouseGridPosition();
      this.drawServiceCoveragePreview(ctx, state, mousePos.x, mousePos.y);
    }

    // Draw people
    this.drawPeople(ctx, this.game.world);

    // Draw cursor
    this.drawCursor(ctx, state);

    ctx.restore();
  }

  drawGrid(ctx, state, startX, startY, endX, endY) {
    ctx.lineWidth = 1 / state.camera.zoom;

    // Draw grid lines every 5 cells (major grid)
    ctx.strokeStyle = '#333';
    for (let x = Math.floor(startX / 2) * 2; x <= endX; x += 2) {
      const worldX = x * state.gridSize;
      ctx.beginPath();
      ctx.moveTo(worldX, startY * state.gridSize);
      ctx.lineTo(worldX, endY * state.gridSize);
      ctx.stroke();
    }

    for (let y = Math.floor(startY / 2) * 2; y <= endY; y += 2) {
      const worldY = y * state.gridSize;
      ctx.beginPath();
      ctx.moveTo(startX * state.gridSize, worldY);
      ctx.lineTo(endX * state.gridSize, worldY);
      ctx.stroke();
    }
  }

  drawRoad(ctx, state, worldPos, size, x, y) {
    // Check neighboring roads
    const right = state.getGridCell(x + 1, y) === 1;
    const left = state.getGridCell(x - 1, y) === 1;
    const up = state.getGridCell(x, y - 1) === 1;
    const down = state.getGridCell(x, y + 1) === 1;

    const cx = worldPos.x + size / 2;
    const cy = worldPos.y + size / 2;

    // Road dimensions
    const SIDEWALK_WIDTH = 4;
    const ROAD_EDGE_WIDTH = 1;

    // 1. Draw base asphalt (darker with slight texture)
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(worldPos.x, worldPos.y, size, size);

    // Add subtle noise/texture to asphalt - improved with better distribution
    const seed = x * 73856093 + y * 19349663;

    // Small specks for fine texture
    ctx.fillStyle = 'rgba(60, 60, 60, 0.15)';
    for (let i = 0; i < 8; i++) {
      const hash = (seed + i * 2654435761) % 997;
      const nx = worldPos.x + ((hash * 7) % (size - 2)) + 1;
      const ny = worldPos.y + ((hash * 13) % (size - 2)) + 1;
      ctx.fillRect(nx, ny, 1, 1);
    }

    // Larger patches for variation
    ctx.fillStyle = 'rgba(40, 40, 40, 0.2)';
    for (let i = 0; i < 3; i++) {
      const hash = (seed + i * 1000 + 500) % 991;
      const nx = worldPos.x + ((hash * 11) % (size - 4)) + 1;
      const ny = worldPos.y + ((hash * 17) % (size - 4)) + 1;
      ctx.fillRect(nx, ny, 2, 2);
    }

    // 2. Draw sidewalks (only on edges without neighbors)
    ctx.fillStyle = '#505050';

    if (!up) {
      // Top sidewalk
      ctx.fillRect(worldPos.x, worldPos.y, size, SIDEWALK_WIDTH);
      // Sidewalk edge highlight
      ctx.fillStyle = '#606060';
      ctx.fillRect(worldPos.x, worldPos.y, size, 1);
      ctx.fillStyle = '#505050';
    }

    if (!down) {
      // Bottom sidewalk
      ctx.fillRect(
        worldPos.x,
        worldPos.y + size - SIDEWALK_WIDTH,
        size,
        SIDEWALK_WIDTH,
      );
      ctx.fillStyle = '#606060';
      ctx.fillRect(worldPos.x, worldPos.y + size - 1, size, 1);
      ctx.fillStyle = '#505050';
    }

    if (!left) {
      // Left sidewalk
      ctx.fillRect(worldPos.x, worldPos.y, SIDEWALK_WIDTH, size);
      ctx.fillStyle = '#606060';
      ctx.fillRect(worldPos.x, worldPos.y, 1, size);
      ctx.fillStyle = '#505050';
    }

    if (!right) {
      // Right sidewalk
      ctx.fillRect(
        worldPos.x + size - SIDEWALK_WIDTH,
        worldPos.y,
        SIDEWALK_WIDTH,
        size,
      );
      ctx.fillStyle = '#606060';
      ctx.fillRect(worldPos.x + size - 1, worldPos.y, 1, size);
      ctx.fillStyle = '#505050';
    }

    // Fill in corner sidewalk squares for L-shaped and T-shaped intersections
    ctx.fillStyle = '#505050';

    // Top-left corner
    if (!up && !left && (right || down)) {
      ctx.fillRect(worldPos.x, worldPos.y, SIDEWALK_WIDTH, SIDEWALK_WIDTH);
      ctx.fillStyle = '#606060';
      ctx.fillRect(worldPos.x, worldPos.y, SIDEWALK_WIDTH, 1);
      ctx.fillRect(worldPos.x, worldPos.y, 1, SIDEWALK_WIDTH);
      ctx.fillStyle = '#505050';
    }

    // Top-right corner
    if (!up && !right && (left || down)) {
      ctx.fillRect(
        worldPos.x + size - SIDEWALK_WIDTH,
        worldPos.y,
        SIDEWALK_WIDTH,
        SIDEWALK_WIDTH,
      );
      ctx.fillStyle = '#606060';
      ctx.fillRect(
        worldPos.x + size - SIDEWALK_WIDTH,
        worldPos.y,
        SIDEWALK_WIDTH,
        1,
      );
      ctx.fillRect(worldPos.x + size - 1, worldPos.y, 1, SIDEWALK_WIDTH);
      ctx.fillStyle = '#505050';
    }

    // Bottom-left corner
    if (!down && !left && (right || up)) {
      ctx.fillRect(
        worldPos.x,
        worldPos.y + size - SIDEWALK_WIDTH,
        SIDEWALK_WIDTH,
        SIDEWALK_WIDTH,
      );
      ctx.fillStyle = '#606060';
      ctx.fillRect(worldPos.x, worldPos.y + size - 1, SIDEWALK_WIDTH, 1);
      ctx.fillRect(
        worldPos.x,
        worldPos.y + size - SIDEWALK_WIDTH,
        1,
        SIDEWALK_WIDTH,
      );
      ctx.fillStyle = '#505050';
    }

    // Bottom-right corner
    if (!down && !right && (left || up)) {
      ctx.fillRect(
        worldPos.x + size - SIDEWALK_WIDTH,
        worldPos.y + size - SIDEWALK_WIDTH,
        SIDEWALK_WIDTH,
        SIDEWALK_WIDTH,
      );
      ctx.fillStyle = '#606060';
      ctx.fillRect(
        worldPos.x + size - SIDEWALK_WIDTH,
        worldPos.y + size - 1,
        SIDEWALK_WIDTH,
        1,
      );
      ctx.fillRect(
        worldPos.x + size - 1,
        worldPos.y + size - SIDEWALK_WIDTH,
        1,
        SIDEWALK_WIDTH,
      );
      ctx.fillStyle = '#505050';
    }

    // 3. Draw road edges (white lines at road boundaries)
    ctx.fillStyle = '#666666';

    // 4. Draw lane markings (centerline)
    const neighbors = [up, down, left, right].filter((n) => n).length;

    if (neighbors > 0) {
      ctx.strokeStyle = '#555555';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -(worldPos.x + worldPos.y);

      ctx.beginPath();

      // Determine road orientation and draw centerlines
      const hasVertical = up || down;
      const hasHorizontal = left || right;

      if (hasVertical && hasHorizontal) {
        // Intersection - draw both centerlines
        // Vertical centerline
        const vStart = up ? worldPos.y : cy;
        const vEnd = down ? worldPos.y + size : cy;
        ctx.moveTo(cx, vStart);
        ctx.lineTo(cx, vEnd);

        // Horizontal centerline
        const hStart = left ? worldPos.x : cx;
        const hEnd = right ? worldPos.x + size : cx;
        ctx.moveTo(hStart, cy);
        ctx.lineTo(hEnd, cy);
      } else if (hasVertical) {
        // Vertical road only
        const vStart = up ? worldPos.y : worldPos.y + SIDEWALK_WIDTH;
        const vEnd = down
          ? worldPos.y + size
          : worldPos.y + size - SIDEWALK_WIDTH;
        ctx.moveTo(cx, vStart);
        ctx.lineTo(cx, vEnd);
      } else if (hasHorizontal) {
        // Horizontal road only
        const hStart = left ? worldPos.x : worldPos.x + SIDEWALK_WIDTH;
        const hEnd = right
          ? worldPos.x + size
          : worldPos.x + size - SIDEWALK_WIDTH;
        ctx.moveTo(hStart, cy);
        ctx.lineTo(hEnd, cy);
      }

      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 5. Add subtle shadows for depth at intersections
    if (neighbors >= 3) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(
        worldPos.x + SIDEWALK_WIDTH,
        worldPos.y + SIDEWALK_WIDTH,
        size - SIDEWALK_WIDTH * 2,
        size - SIDEWALK_WIDTH * 2,
      );
    }
  }

  drawCell(ctx, state, x, y) {
    const cellType = state.getGridCell(x, y);
    const cellData = state.getGridData(x, y);
    const worldPos = state.gridToWorld(x, y);
    const size = state.gridSize;

    switch (cellType) {
      case 1: // Road
        this.drawRoad(ctx, state, worldPos, size, x, y);
        break;
      case 2: // Residential zone
      case 3: // Commercial zone
      case 4: // Industrial zone
        const zoneColors = {
          2: '#1a3a1a',
          3: '#1a2a4a',
          4: '#4a3a1a',
        };
        ctx.fillStyle = zoneColors[cellType] || '#1a1a1a';
        ctx.fillRect(worldPos.x, worldPos.y, size, size);

        if (cellData && cellData.building) {
          this.drawBuilding(ctx, worldPos, size, cellData.building, cellType);
        }
        break;
    }

    // Draw utility buildings (not zoned)
    if (cellData && cellData.building && cellType === 5) {
      this.drawUtilityBuilding(ctx, worldPos, size, cellData.building);
    }
  }

  drawBuilding(ctx, worldPos, size, building, zoneType) {
    const state = this.game.gameState;
    const padding = 4;

    // Get grid coordinates for overlay rendering
    const x = Math.floor(worldPos.x / size);
    const y = Math.floor(worldPos.y / size);

    // Check if overlay is active
    let color;
    let useOverlay = state.currentOverlay !== 'none';

    if (useOverlay) {
      // Use overlay color
      const overlayColor = this.game.overlayRenderer.getOverlayColor(
        x,
        y,
        state.currentOverlay,
      );
      color = overlayColor || '#333333'; // Use dark gray if no overlay data
    } else {
      // Use default zone colors
      const colors = {
        2: '#2ecc71', // Residential - green
        3: '#3498db', // Commercial - blue
        4: '#f39c12', // Industrial - orange
      };
      color = colors[zoneType] || '#999';
    }

    // Dim color if lacking services (only in normal view)
    const hasAllServices =
      building.hasPower && building.hasWater && building.hasSewage;
    const opacity = useOverlay || hasAllServices ? 1.0 : 0.5;

    // Building body with pulsing effect if lacking services (only in normal view)
    const pulseTime = state.time % 2;
    const pulse =
      useOverlay || hasAllServices
        ? 1.0
        : 0.7 + Math.sin(pulseTime * Math.PI) * 0.3;

    ctx.globalAlpha = opacity * pulse;
    ctx.fillStyle = color;
    ctx.fillRect(
      worldPos.x + padding,
      worldPos.y + padding,
      size - padding * 2,
      size - padding * 2,
    );
    ctx.globalAlpha = 1.0;

    // Service indicators with clear icons
    const iconSize = 8;
    const iconY = worldPos.y + padding + 2;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Power indicator - only show if MISSING
    if (!building.hasPower) {
      ctx.fillStyle = '#ff0000';
      ctx.fillText('⚡', worldPos.x + padding + 4, iconY);
    }

    // Water indicator - only show if MISSING
    if (!building.hasWater) {
      ctx.fillStyle = '#ff0000';
      ctx.fillText('💧', worldPos.x + padding + 12, iconY);
    }

    // Sewage indicator - only show if MISSING
    if (!building.hasSewage) {
      ctx.fillStyle = '#ff0000';
      ctx.fillText('🚽', worldPos.x + padding + 20, iconY);
    }

    // Level indicator (horizontal bars) - brighter for higher levels
    for (let i = 0; i < building.level; i++) {
      const barAlpha = 0.3 + i * 0.2;
      ctx.fillStyle = `rgba(255, 255, 255, ${barAlpha})`;
      ctx.fillRect(
        worldPos.x + padding + 2,
        worldPos.y + size - padding - 4 - i * 4,
        size - padding * 2 - 4,
        2,
      );
    }

    // Population/employee count
    if (building.residents || building.employees) {
      ctx.fillStyle = '#fff';
      ctx.font = `${Math.max(8, 10 / this.game.gameState.camera.zoom)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const count = building.residents || building.employees;
      ctx.fillText(count, worldPos.x + size / 2, worldPos.y + size / 2 + 3);
    }
  }

  drawUtilityBuilding(ctx, worldPos, size, building) {
    const state = this.game.gameState;
    const config = BuildingConfig[building.buildingType];
    const padding = 2;

    // Get grid coordinates for overlay rendering
    const x = Math.floor(worldPos.x / size);
    const y = Math.floor(worldPos.y / size);

    // Check if overlay is active
    let color = '#555';
    if (state.currentOverlay !== 'none') {
      const overlayColor = this.game.overlayRenderer.getOverlayColor(
        x,
        y,
        state.currentOverlay,
      );
      if (overlayColor) {
        color = overlayColor;
      }
    }

    // Building body
    ctx.fillStyle = color;
    ctx.fillRect(
      worldPos.x + padding,
      worldPos.y + padding,
      size - padding * 2,
      size - padding * 2,
    );

    // Border
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      worldPos.x + padding,
      worldPos.y + padding,
      size - padding * 2,
      size - padding * 2,
    );

    // Icon/letter
    ctx.fillStyle = '#fff';
    ctx.font = `${Math.max(10, 12 / this.game.gameState.camera.zoom)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const icon = config ? config.name[0] : '?';
    ctx.fillText(icon, worldPos.x + size / 2, worldPos.y + size / 2);
  }

  drawServiceCoveragePreview(ctx, state, centerX, centerY) {
    if (centerX < 0 || centerY < 0) return;
    if (centerX >= state.gridWidth || centerY >= state.gridHeight) return;

    const config = BuildingConfig[state.currentBuilding];
    if (!config || !config.serviceRadius) return;

    // Only show preview if hovering over empty cell adjacent to road
    const cellType = state.getGridCell(centerX, centerY);
    if (cellType !== 0) return;

    // Find adjacent roads
    const adjacentRoads = [];
    const neighbors = [
      { x: centerX + 1, y: centerY },
      { x: centerX - 1, y: centerY },
      { x: centerX, y: centerY + 1 },
      { x: centerX, y: centerY - 1 },
    ];

    for (const neighbor of neighbors) {
      if (state.getGridCell(neighbor.x, neighbor.y) === 1) {
        adjacentRoads.push(neighbor);
      }
    }

    if (adjacentRoads.length === 0) return; // Not adjacent to any roads

    // Use flood fill from all adjacent roads (combined coverage)
    const serviceCoverage = this.game.serviceCoverageSystem;
    const allCoveredCells = new Map();

    for (const road of adjacentRoads) {
      const coveredCells = serviceCoverage.floodFillRoads(
        state,
        road.x,
        road.y,
        config.serviceRadius,
      );

      for (const cell of coveredCells) {
        const key = `${cell.x},${cell.y}`;
        if (
          !allCoveredCells.has(key) ||
          allCoveredCells.get(key).distance > cell.distance
        ) {
          allCoveredCells.set(key, cell);
        }
      }
    }

    const coveredCells = Array.from(allCoveredCells.values());

    // Draw covered roads with highlight
    ctx.fillStyle = 'rgba(100, 200, 255, 0.3)';
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
    ctx.lineWidth = 2;

    for (const cell of coveredCells) {
      const worldPos = state.gridToWorld(cell.x, cell.y);
      const size = state.gridSize;

      // Fill the road cell
      ctx.fillRect(worldPos.x, worldPos.y, size, size);

      // Draw border
      ctx.strokeRect(worldPos.x, worldPos.y, size, size);
    }

    // Draw distance numbers on some cells
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const cell of coveredCells) {
      if (cell.distance > 0 && cell.distance % 5 === 0) {
        // Show distance every 5 cells
        const worldPos = state.gridToWorld(cell.x, cell.y);
        ctx.fillText(
          cell.distance,
          worldPos.x + state.gridSize / 2,
          worldPos.y + state.gridSize / 2,
        );
      }
    }
  }

  drawPeople(ctx, world) {
    const entities = this.personQuery(world);
    const state = this.game.gameState;

    for (const eid of entities) {
      const activity = Person.activity[eid];

      // Only render people who are visible (not inside buildings)
      // 0 = at home, 2 = at work (inside buildings - don't render)
      // 1 = walking to work, 3 = walking home, 4 = wandering (on roads - render)
      if (activity === 0 || activity === 2) continue;

      const x = Position.x[eid];
      const y = Position.y[eid];
      const hasCar = Person.hasCar[eid];

      // Determine if actually using car (only during commute)
      const isCommuting = activity === 1 || activity === 3;
      const usingCar = hasCar === 1 && isCommuting;

      // Different colors based on activity
      let color = '#00ffaa'; // Default: at home
      if (activity === 1)
        color = '#ffaa00'; // Going to work - orange
      else if (activity === 2)
        color = '#0088ff'; // At work - blue
      else if (activity === 3)
        color = '#00ff88'; // Going home - green
      else if (activity === 4)
        color = '#ff00aa'; // Wandering - magenta

      if (usingCar) {
        // Draw car (small rectangle) - red
        ctx.fillStyle = '#ff3333';
        ctx.fillRect(x - 4, y - 3, 8, 6);
        // Car outline
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 4, y - 3, 8, 6);
      } else {
        // Draw person (circle) - color coded by activity
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        // Outline for visibility
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }

  drawCursor(ctx, state) {
    const mousePos = this.game.input.getMouseGridPosition();

    if (
      mousePos.x >= 0 &&
      mousePos.x < state.gridWidth &&
      mousePos.y >= 0 &&
      mousePos.y < state.gridHeight
    ) {
      const worldPos = state.gridToWorld(mousePos.x, mousePos.y);
      const size = state.gridSize;

      // Highlight color based on tool
      let color = 'rgba(255, 255, 255, 0.3)';

      if (state.currentTool === 'road') {
        color = 'rgba(100, 100, 100, 0.5)';
      } else if (state.currentTool === 'zone-residential') {
        color = 'rgba(46, 204, 113, 0.5)';
      } else if (state.currentTool === 'zone-commercial') {
        color = 'rgba(52, 152, 219, 0.5)';
      } else if (state.currentTool === 'zone-industrial') {
        color = 'rgba(243, 156, 18, 0.5)';
      } else if (state.currentTool === 'bulldoze') {
        color = 'rgba(231, 76, 60, 0.5)';
      }

      ctx.fillStyle = color;
      ctx.fillRect(worldPos.x, worldPos.y, size, size);

      // Border
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(worldPos.x, worldPos.y, size, size);
    }
  }
}
