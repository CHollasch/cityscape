import { Person } from '../ecs/components.js';

export class GridSystem {
  constructor(game) {
    this.game = game;
    this.buildTimer = 0;
    this.buildInterval = 3; // Try to build/grow every 3 seconds
  }

  update(world, deltaTime) {
    const state = this.game.gameState;

    if (state.paused) return;

    state.time += deltaTime * state.gameSpeed;
    this.buildTimer += deltaTime * state.gameSpeed;

    // Building growth cycle
    if (this.buildTimer >= this.buildInterval) {
      this.buildTimer = 0;
      this.processZones(world, state);
    }
  }

  processZones(world, state) {
    const personSystem = this.game.personSystem;

    // Count unemployed people
    let unemployedCount = 0;
    const entities = personSystem.personQuery(world);
    for (const eid of entities) {
      if (Person.hasJob[eid] === 0) {
        unemployedCount++;
      }
    }
    state.unemployed = unemployedCount;

    // Scan all zones for building opportunities
    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellType = state.getGridCell(x, y);

        // Only process zoned cells (2=res, 3=com, 4=ind)
        if (cellType >= 2 && cellType <= 4) {
          const cellData = state.getGridData(x, y);

          if (!cellData || !cellData.building) {
            // Try to create new building
            if (
              this.canBuildAt(state, x, y, cellType) &&
              Math.random() < 0.25
            ) {
              // 25% chance per cycle
              this.createBuilding(world, state, x, y, cellType);
            }
          } else {
            // Try to upgrade existing building
            const building = cellData.building;

            if (
              building.level < 3 &&
              Math.random() < 0.08 &&
              this.canUpgradeBuilding(state, cellData.building, x, y)
            ) {
              this.upgradeBuilding(world, state, building, x, y);
            }

            // Residential buildings spawn people
            if (cellType === 2 && building.level > 0) {
              this.trySpawnPerson(world, state, building, x, y);
            }

            // Try to match unemployed people with jobs
            if ((cellType === 3 || cellType === 4) && building.employees) {
              // Jobs available at commercial/industrial
            }
          }
        }
      }
    }

    // Try to match unemployed people with jobs
    this.matchPeopleWithJobs(world, state, personSystem);
  }

  canBuildAt(state, x, y, zoneType) {
    // Zoned cells ARE on roads now, so just need to check connectivity
    // Buildings can appear without services, but won't thrive
    return true;
  }

  canUpgradeBuilding(state, building, x, y) {
    // Level 1 buildings can exist without services (slums/struggling businesses)
    // But they need services to upgrade to level 2+
    if (building.level >= 1) {
      if (!building.hasPower || !building.hasWater || !building.hasSewage) {
        return false;
      }
    }

    // Commercial/Industrial buildings need a manager (jobLevel 4) to upgrade
    if (building.type === 3 || building.type === 4) {
      const hasManager = this.buildingHasManager(building);
      if (!hasManager) {
        return false;
      }
    }

    // Residential needs low crime and decent education for higher levels
    if (building.type === 2 && building.level >= 2) {
      if (state.stats.crime > 60) return false;
      if (state.stats.education < 20) return false;
    }

    return true;
  }

  buildingHasManager(building) {
    // Check if any employee is a manager (jobLevel 4)
    if (!building.employeeIds || building.employeeIds.length === 0) {
      return false;
    }

    for (const eid of building.employeeIds) {
      if (Person.jobLevel[eid] === 4) {
        return true; // Found a manager
      }
    }

    return false;
  }

  // isAdjacentToRoad(state, x, y) {
  //   const directions = [
  //     [0, -1],
  //     [1, 0],
  //     [0, 1],
  //     [-1, 0],
  //   ];
  //
  //   for (const [dx, dy] of directions) {
  //     const nx = x + dx;
  //     const ny = y + dy;
  //     if (state.getGridCell(nx, ny) === 1) {
  //       return true;
  //     }
  //   }
  //   return false;
  // }

  createBuilding(world, state, x, y, zoneType) {
    const building = {
      type: zoneType,
      level: 1,
      capacity: this.getCapacity(zoneType, 1),
      jobCount: zoneType !== 2 ? this.getJobCount(zoneType, 1) : 0,
      employees: 0,
      residents: 0,
      residentIds: [],
      employeeIds: [],
      hasPower: false,
      hasWater: false,
      hasSewage: false,
    };

    state.setGridData(x, y, { building });
  }

  upgradeBuilding(world, state, building, x, y) {
    building.level++;
    building.capacity = this.getCapacity(building.type, building.level);
    building.jobCount =
      building.type !== 2 ? this.getJobCount(building.type, building.level) : 0;
  }

  getCapacity(zoneType, level) {
    switch (zoneType) {
      case 2: // Residential
        return level * 4; // 4, 8, 12 people
      case 3: // Commercial
        return level * 3; // 3, 6, 9 jobs
      case 4: // Industrial
        return level * 5; // 5, 10, 15 jobs
      default:
        return 0;
    }
  }

  getJobCount(zoneType, level) {
    return this.getCapacity(zoneType, level);
  }

  trySpawnPerson(world, state, building, x, y) {
    const personSystem = this.game.personSystem;

    // Spawn person if building has capacity
    if (building.residents < building.capacity && Math.random() < 0.15) {
      // 15% chance per cycle
      const personEid = personSystem.createPerson(world, x, y);
      building.residentIds.push(personEid);
      building.residents++;
      state.population++;
    }
  }

  matchPeopleWithJobs(world, state, personSystem) {
    const entities = personSystem.personQuery(world);

    for (const eid of entities) {
      if (Person.hasJob[eid] === 0) {
        // Person needs a job
        personSystem.findJobForPerson(world, eid);
      }
    }
  }
}
