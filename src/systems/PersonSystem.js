import { addComponent, addEntity, defineQuery } from 'bitecs';
import { Position, Person, Navigation } from '../ecs/components.js';

export class PersonSystem {
  constructor(game, pathfinder) {
    this.game = game;
    this.personQuery = defineQuery([Position, Person, Navigation]);
    this.pathfinder = pathfinder; // A* pathfinding system

    // Dynamic batching: Update more people per frame as population grows
    this.currentBatchOffset = 0;

    // Store paths externally (ECS doesn't support arrays well)
    // But reference them by entity ID in Navigation component
    this.personPaths = new Map(); // eid -> [{x, y}, ...]

    // Performance tracking
    this.lastActivityUpdateTime = 0;
    this.activityUpdateInterval = 0.1; // Update activities every 100ms instead of every frame
  }

  update(world, deltaTime) {
    const state = this.game.gameState;
    if (state.paused) return;

    const entities = this.personQuery(world);
    const totalPeople = entities.length;

    if (totalPeople === 0) return;

    // Dynamic batch size: scale with population for consistent performance
    // Aim to process all people within 10 frames (smoother at 60fps)
    const targetFrames = 10;
    const dynamicBatchSize = Math.max(20, Math.ceil(totalPeople / targetFrames));

    // Activity updates are expensive (pathfinding), do them less frequently
    this.lastActivityUpdateTime += deltaTime;
    const shouldUpdateActivities = this.lastActivityUpdateTime >= this.activityUpdateInterval;
    if (shouldUpdateActivities) {
      this.lastActivityUpdateTime = 0;
    }

    // Batched activity updates (pathfinding)
    if (shouldUpdateActivities) {
      const startIdx = this.currentBatchOffset;
      const endIdx = Math.min(startIdx + dynamicBatchSize, totalPeople);

      for (let i = startIdx; i < endIdx; i++) {
        const eid = entities[i];
        this.updateActivity(world, eid, state);
      }

      // Move to next batch
      this.currentBatchOffset = (endIdx >= totalPeople) ? 0 : endIdx;
    }

    // Movement updates happen every frame for all entities (cheap operation)
    for (let i = 0; i < totalPeople; i++) {
      const eid = entities[i];
      this.movePerson(world, eid, deltaTime);
    }
  }

  updateActivity(world, eid, state) {
    const person = Person;
    const nav = Navigation;
    const activity = person.activity[eid];

    // Fast day/night cycle - 1 real second = 2 game hours (12 second day)
    const hourOfDay = Math.floor((state.time * 2) % 24);

    // Morning: go to work (7 AM - 8 AM)
    if (hourOfDay >= 7 && hourOfDay < 8 && activity === 0) {
      if (person.hasJob[eid] === 1 && person.workX[eid] >= 0) {
        // Go to work
        person.activity[eid] = 1; // Walking to work
        this.setDestination(eid, person.workX[eid], person.workY[eid]);
      } else if (person.hasJob[eid] === 0) {
        // Unemployed - wander to random nearby road
        const wanderDest = this.findRandomNearbyRoad(person.homeX[eid], person.homeY[eid], 15);
        if (wanderDest) {
          person.activity[eid] = 4; // Wandering
          this.setDestination(eid, wanderDest.x, wanderDest.y);
        }
      }
    }

    // Arrive at work
    if (activity === 1 && nav.hasPath[eid] === 0) {
      person.activity[eid] = 2; // At work
    }

    // Evening: go home (5 PM - 6 PM) - for workers AND wanderers
    if (hourOfDay >= 17 && hourOfDay < 18 && (activity === 2 || activity === 4)) {
      person.activity[eid] = 3; // Walking home
      this.setDestination(eid, person.homeX[eid], person.homeY[eid]);
    }

    // Arrive at home
    if (activity === 3 && nav.hasPath[eid] === 0) {
      person.activity[eid] = 0; // At home
    }

    // Reached wander destination (during the day, not evening)
    if (activity === 4 && nav.hasPath[eid] === 0 && hourOfDay < 17) {
      // Keep wandering to another nearby road
      const wanderDest = this.findRandomNearbyRoad(person.homeX[eid], person.homeY[eid], 15);
      if (wanderDest) {
        this.setDestination(eid, wanderDest.x, wanderDest.y);
      } else {
        // No roads nearby, go home early
        person.activity[eid] = 3;
        this.setDestination(eid, person.homeX[eid], person.homeY[eid]);
      }
    }
  }

  setDestination(eid, destX, destY) {
    const state = this.game.gameState;
    const pos = Position;
    const nav = Navigation;

    // Store destination in Navigation component
    nav.destX[eid] = destX;
    nav.destY[eid] = destY;

    // Find nearest road adjacent to destination building
    const roadDest = this.findNearestRoad(destX, destY);

    // Get current position
    const currentGridX = Math.floor(pos.x[eid] / state.gridSize);
    const currentGridY = Math.floor(pos.y[eid] / state.gridSize);

    // Find nearest road from current position (in case we're in a building)
    const startRoad = this.findNearestRoad(currentGridX, currentGridY);

    // Build complete path with smooth transitions
    const path = [];

    // 1. If currently in a building, add exit transition
    if (currentGridX !== startRoad.x || currentGridY !== startRoad.y) {
      path.push({ x: currentGridX, y: currentGridY }); // Current position (in building)
      path.push({ x: startRoad.x, y: startRoad.y });   // Nearest road (exit building)
    }

    // 2. Calculate A* path from start road to destination road
    const person = Person;
    const usingCar = person.hasCar[eid] === 1;
    const roadPath = this.pathfinder.findPath(
      startRoad.x,
      startRoad.y,
      roadDest.x,
      roadDest.y,
      usingCar
    );

    // 3. Add road path (skip first waypoint if we already added it)
    if (roadPath && roadPath.length > 0) {
      const startIdx = (path.length > 0 &&
                        path[path.length - 1].x === roadPath[0].x &&
                        path[path.length - 1].y === roadPath[0].y) ? 1 : 0;
      for (let i = startIdx; i < roadPath.length; i++) {
        path.push(roadPath[i]);
      }
    }

    // 4. Add entrance transition to destination building
    if (roadDest.x !== destX || roadDest.y !== destY) {
      path.push({ x: destX, y: destY }); // Enter building
    }

    if (path.length > 0) {
      this.personPaths.set(eid, path);
      nav.hasPath[eid] = 1;
      nav.pathIndex[eid] = 0;

      // Generate sidewalk offset for pedestrians (slight randomness)
      if (!usingCar) {
        nav.sidewalkOffsetX[eid] = (Math.random() - 0.5) * 4; // -2 to +2 pixels
        nav.sidewalkOffsetY[eid] = (Math.random() - 0.5) * 4;
      } else {
        nav.sidewalkOffsetX[eid] = 0;
        nav.sidewalkOffsetY[eid] = 0;
      }
    } else {
      nav.hasPath[eid] = 0;
    }
  }


  findNearestRoad(x, y) {
    const state = this.game.gameState;

    // Check adjacent cells first (4 cardinal directions)
    const adjacent = [
      { x: x, y: y - 1 }, // North
      { x: x + 1, y: y }, // East
      { x: x, y: y + 1 }, // South
      { x: x - 1, y: y }, // West
    ];

    for (const pos of adjacent) {
      if (pos.x >= 0 && pos.x < state.gridWidth && pos.y >= 0 && pos.y < state.gridHeight) {
        if (state.getGridCell(pos.x, pos.y) === 1) { // Is road
          return { x: pos.x, y: pos.y };
        }
      }
    }

    // If no adjacent road, check diagonals
    const diagonals = [
      { x: x + 1, y: y - 1 }, // NE
      { x: x + 1, y: y + 1 }, // SE
      { x: x - 1, y: y + 1 }, // SW
      { x: x - 1, y: y - 1 }, // NW
    ];

    for (const pos of diagonals) {
      if (pos.x >= 0 && pos.x < state.gridWidth && pos.y >= 0 && pos.y < state.gridHeight) {
        if (state.getGridCell(pos.x, pos.y) === 1) { // Is road
          return { x: pos.x, y: pos.y };
        }
      }
    }

    // If still no road found, search in expanding radius
    for (let radius = 2; radius <= 10; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue; // Only perimeter

          const nx = x + dx;
          const ny = y + dy;

          if (nx >= 0 && nx < state.gridWidth && ny >= 0 && ny < state.gridHeight) {
            if (state.getGridCell(nx, ny) === 1) { // Is road
              return { x: nx, y: ny };
            }
          }
        }
      }
    }

    // Fallback: return original destination
    return { x, y };
  }

  findRandomNearbyRoad(centerX, centerY, maxRadius) {
    const state = this.game.gameState;
    const roadCandidates = [];

    // Find all roads within radius
    for (let dy = -maxRadius; dy <= maxRadius; dy++) {
      for (let dx = -maxRadius; dx <= maxRadius; dx++) {
        const nx = centerX + dx;
        const ny = centerY + dy;

        // Check bounds
        if (nx < 0 || nx >= state.gridWidth || ny < 0 || ny >= state.gridHeight) {
          continue;
        }

        // Check if it's a road
        if (state.getGridCell(nx, ny) === 1) {
          const distance = Math.abs(dx) + Math.abs(dy); // Manhattan distance
          roadCandidates.push({ x: nx, y: ny, distance });
        }
      }
    }

    // No roads found
    if (roadCandidates.length === 0) {
      return null;
    }

    // Pick a random road, preferring closer ones
    // Weight by inverse distance (closer roads more likely)
    const weights = roadCandidates.map(r => 1 / (r.distance + 1));
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);

    let random = Math.random() * totalWeight;
    for (let i = 0; i < roadCandidates.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return { x: roadCandidates[i].x, y: roadCandidates[i].y };
      }
    }

    // Fallback: return first candidate
    return { x: roadCandidates[0].x, y: roadCandidates[0].y };
  }


  movePerson(world, eid, deltaTime) {
    const pos = Position;
    const person = Person;
    const nav = Navigation;
    const state = this.game.gameState;

    // Check if has valid path
    if (nav.hasPath[eid] === 0) {
      // No path - person should be in a building
      // Position them in the center of their current activity location
      const activity = person.activity[eid];
      let buildingX, buildingY;

      if (activity === 0) {
        // At home
        buildingX = person.homeX[eid];
        buildingY = person.homeY[eid];
      } else if (activity === 2) {
        // At work
        buildingX = person.workX[eid];
        buildingY = person.workY[eid];
      } else {
        return; // No path and not in building - shouldn't happen
      }

      const buildingWorld = state.gridToWorld(buildingX, buildingY);
      pos.x[eid] = buildingWorld.x + state.gridSize / 2;
      pos.y[eid] = buildingWorld.y + state.gridSize / 2;
      return;
    }

    // Has path - follow it
    const path = this.personPaths.get(eid);
    if (!path || path.length === 0) {
      nav.hasPath[eid] = 0;
      return;
    }

    // Get current waypoint
    const pathIdx = nav.pathIndex[eid];
    if (pathIdx >= path.length) {
      // Reached end of path - person is now at destination
      this.personPaths.delete(eid);
      nav.hasPath[eid] = 0;
      return;
    }

    const waypoint = path[pathIdx];
    const waypointWorld = state.gridToWorld(waypoint.x, waypoint.y);

    // Calculate target position
    const activity = person.activity[eid];
    const isCommuting = activity === 1 || activity === 3;
    const usingCar = person.hasCar[eid] === 1 && isCommuting;

    let targetX = waypointWorld.x + state.gridSize / 2;
    let targetY = waypointWorld.y + state.gridSize / 2;

    // Check if this waypoint is a road (only apply sidewalk offset on roads)
    const cellType = state.getGridCell(waypoint.x, waypoint.y);
    const isRoad = cellType === 1;

    // Apply sidewalk offset for pedestrians on roads only
    if (!usingCar && isRoad) {
      const sidewalkOffset = state.gridSize * 0.28;

      // Determine direction
      let dirX = 0, dirY = 0;
      if (pathIdx + 1 < path.length) {
        dirX = path[pathIdx + 1].x - waypoint.x;
        dirY = path[pathIdx + 1].y - waypoint.y;
      }

      // Apply perpendicular offset
      if (Math.abs(dirX) > Math.abs(dirY)) {
        targetY += (eid % 2 === 0) ? sidewalkOffset : -sidewalkOffset;
      } else if (Math.abs(dirY) > Math.abs(dirX)) {
        targetX += (eid % 2 === 0) ? sidewalkOffset : -sidewalkOffset;
      }

      // Add random offset
      targetX += nav.sidewalkOffsetX[eid];
      targetY += nav.sidewalkOffsetY[eid];
    }

    // Move towards target
    const dx = targetX - pos.x[eid];
    const dy = targetY - pos.y[eid];
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Reached waypoint?
    if (distance < 3) {
      nav.pathIndex[eid]++;
      return;
    }

    // Calculate movement speed
    const baseSpeed = state.gridSize * 5;
    const speedMultiplier = usingCar ? 3 : 1;
    const moveSpeed = baseSpeed * speedMultiplier * deltaTime * state.gameSpeed;

    // Move
    const dirX = dx / distance;
    const dirY = dy / distance;

    pos.x[eid] += dirX * moveSpeed;
    pos.y[eid] += dirY * moveSpeed;

    // Clamp to bounds
    pos.x[eid] = Math.max(0, Math.min(pos.x[eid], state.gridWidth * state.gridSize - 1));
    pos.y[eid] = Math.max(0, Math.min(pos.y[eid], state.gridHeight * state.gridSize - 1));
  }

  createPerson(world, homeX, homeY) {
    const eid = addEntity(world);
    const state = this.game.gameState;

    addComponent(world, Position, eid);
    addComponent(world, Person, eid);
    addComponent(world, Navigation, eid);

    // Set position inside home (people start at home)
    const homeWorld = state.gridToWorld(homeX, homeY);
    Position.x[eid] = homeWorld.x + state.gridSize / 2;
    Position.y[eid] = homeWorld.y + state.gridSize / 2;

    // Initialize navigation
    Navigation.hasPath[eid] = 0;
    Navigation.pathIndex[eid] = 0;
    Navigation.destX[eid] = homeX;
    Navigation.destY[eid] = homeY;
    Navigation.sidewalkOffsetX[eid] = 0;
    Navigation.sidewalkOffsetY[eid] = 0;

    // Set person data
    Person.homeX[eid] = homeX;
    Person.homeY[eid] = homeY;
    Person.workX[eid] = -1;
    Person.workY[eid] = -1;

    // Initialize education and job level
    const roll = Math.random();
    let initialEducation;
    let initialAge;
    let initialJobLevel;

    if (roll < 0.15) {
      // Student
      initialEducation = Math.floor(Math.random() * 20);
      initialAge = 18 + Math.floor(Math.random() * 4);
      initialJobLevel = 0;
    } else if (roll < 0.9) {
      // Entry level
      initialEducation = 20 + Math.floor(Math.random() * 20);
      initialAge = 22 + Math.floor(Math.random() * 40);
      initialJobLevel = 1;
    } else {
      // Mid level
      initialEducation = 40 + Math.floor(Math.random() * 30);
      initialAge = 28 + Math.floor(Math.random() * 30);
      initialJobLevel = 2;
    }

    Person.educationLevel[eid] = initialEducation;
    Person.age[eid] = initialAge;
    Person.jobLevel[eid] = initialJobLevel;
    Person.hasJob[eid] = 0;
    Person.hasCar[eid] = initialEducation >= 70 && initialJobLevel >= 3 ? 1 : 0;
    Person.money[eid] = 0;
    Person.activity[eid] = 0; // At home

    return eid;
  }

  findJobForPerson(world, eid) {
    const person = Person;
    const state = this.game.gameState;

    // Students cannot work
    if (person.jobLevel[eid] === 0) return;

    const homeX = person.homeX[eid];
    const homeY = person.homeY[eid];
    const personJobLevel = person.jobLevel[eid];

    let closestJob = null;
    let closestDistance = Infinity;

    // Search for jobs
    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellType = state.getGridCell(x, y);
        if (cellType !== 3 && cellType !== 4) continue;

        const cellData = state.getGridData(x, y);
        if (!cellData || !cellData.building) continue;

        const building = cellData.building;
        if (!building.jobCount || building.employees >= building.jobCount) continue;

        const distance = Math.abs(x - homeX) + Math.abs(y - homeY);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestJob = { x, y, building };
        }
      }
    }

    if (closestJob) {
      person.workX[eid] = closestJob.x;
      person.workY[eid] = closestJob.y;
      person.hasJob[eid] = 1;

      closestJob.building.employees++;
      if (!closestJob.building.employeeIds) {
        closestJob.building.employeeIds = [];
      }
      closestJob.building.employeeIds.push(eid);
    }
  }
}
