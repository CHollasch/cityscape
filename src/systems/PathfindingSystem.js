// A* pathfinding for individual agents
export class PathfindingSystem {
  constructor(game) {
    this.game = game;
    this.pathCache = new Map(); // Cache paths for performance
    this.maxCacheSize = 2000; // Increased cache size
    this.cacheHits = 0;
    this.cacheMisses = 0;

    // Pre-allocate reusable data structures for performance
    this.openSetMap = new Map();
    this.closedSet = new Set();
    this.cameFrom = new Map();
    this.gScore = new Map();
    this.fScore = new Map();
  }

  // Find path from (startX, startY) to (endX, endY) using A*
  findPath(startX, startY, endX, endY, allowMiddleOfRoad = false) {
    const state = this.game.gameState;

    // Check cache first - this is critical for performance
    const cacheKey = `${startX},${startY}-${endX},${endY}`;
    const cached = this.pathCache.get(cacheKey);
    if (cached) {
      this.cacheHits++;
      return [...cached]; // Return copy
    }

    this.cacheMisses++;

    // Reuse data structures for performance
    const openSet = [];
    this.closedSet.clear();
    this.cameFrom.clear();
    this.gScore.clear();
    this.fScore.clear();
    this.openSetMap.clear();

    const startKey = `${startX},${startY}`;
    const endKey = `${endX},${endY}`;

    // Early exit if start == end
    if (startX === endX && startY === endY) {
      return [];
    }

    openSet.push({ x: startX, y: startY, key: startKey, f: 0 });
    this.openSetMap.set(startKey, true);
    this.gScore.set(startKey, 0);
    this.fScore.set(startKey, this.heuristic(startX, startY, endX, endY));

    let iterations = 0;
    const maxIterations = 1000; // Prevent infinite loops

    while (openSet.length > 0 && iterations < maxIterations) {
      iterations++;

      // Find node with lowest fScore (simple min search, faster than sort for small sets)
      let minIdx = 0;
      let minF = openSet[0].f;
      for (let i = 1; i < openSet.length; i++) {
        if (openSet[i].f < minF) {
          minF = openSet[i].f;
          minIdx = i;
        }
      }

      const current = openSet[minIdx];
      openSet[minIdx] = openSet[openSet.length - 1];
      openSet.pop();
      this.openSetMap.delete(current.key);

      // Reached goal
      if (current.x === endX && current.y === endY) {
        const path = this.reconstructPath(this.cameFrom, current.key);

        // Cache the path
        if (this.pathCache.size >= this.maxCacheSize) {
          // Remove random entry (faster than tracking LRU)
          const keys = Array.from(this.pathCache.keys());
          const randomKey = keys[Math.floor(Math.random() * keys.length)];
          this.pathCache.delete(randomKey);
        }
        this.pathCache.set(cacheKey, path);

        return path;
      }

      this.closedSet.add(current.key);

      // Check neighbors (inline for performance)
      const neighbors = [
        { x: current.x, y: current.y - 1, cost: 10 },
        { x: current.x + 1, y: current.y, cost: 10 },
        { x: current.x, y: current.y + 1, cost: 10 },
        { x: current.x - 1, y: current.y, cost: 10 },
        { x: current.x + 1, y: current.y - 1, cost: 14 },
        { x: current.x + 1, y: current.y + 1, cost: 14 },
        { x: current.x - 1, y: current.y + 1, cost: 14 },
        { x: current.x - 1, y: current.y - 1, cost: 14 },
      ];

      for (let i = 0; i < neighbors.length; i++) {
        const nx = neighbors[i].x;
        const ny = neighbors[i].y;

        if (nx < 0 || nx >= state.gridWidth || ny < 0 || ny >= state.gridHeight) {
          continue;
        }

        const cellType = state.getGridCell(nx, ny);
        if (cellType !== 1) continue; // Only roads

        const neighborKey = `${nx},${ny}`;
        if (this.closedSet.has(neighborKey)) continue;

        const tentativeGScore = this.gScore.get(current.key) + neighbors[i].cost;

        if (!this.gScore.has(neighborKey) || tentativeGScore < this.gScore.get(neighborKey)) {
          this.cameFrom.set(neighborKey, current.key);
          this.gScore.set(neighborKey, tentativeGScore);

          const h = this.heuristic(nx, ny, endX, endY);
          const f = tentativeGScore + h;
          this.fScore.set(neighborKey, f);

          if (!this.openSetMap.has(neighborKey)) {
            openSet.push({ x: nx, y: ny, key: neighborKey, f: f });
            this.openSetMap.set(neighborKey, true);
          }
        }
      }
    }

    // No path found - cache empty path to avoid recalculating
    this.pathCache.set(cacheKey, null);
    return null;
  }


  heuristic(x1, y1, x2, y2) {
    // Manhattan distance
    return Math.abs(x2 - x1) + Math.abs(y2 - y1);
  }

  reconstructPath(cameFrom, currentKey) {
    const path = [];
    let current = currentKey;

    while (cameFrom.has(current)) {
      const coords = current.split(',');
      path.unshift({ x: parseInt(coords[0]), y: parseInt(coords[1]) });
      current = cameFrom.get(current);
    }

    return path;
  }

  clearCache() {
    this.pathCache.clear();
    this.cacheHits = 0;
    this.cacheMisses = 0;
  }

  update(world, deltaTime) {
    // Periodic cache cleanup if needed
  }
}
