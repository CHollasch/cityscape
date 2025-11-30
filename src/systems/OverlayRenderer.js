import { OverlayTypes } from '../core/OverlayTypes.js';
import { Person, BuildingTypes } from '../ecs/components.js';

export class OverlayRenderer {
  constructor(game) {
    this.game = game;
  }

  // Get the overlay color for a specific grid cell
  getOverlayColor(x, y, overlayType) {
    const state = this.game.gameState;
    const cellData = state.getGridData(x, y);
    const cellType = state.getGridCell(x, y);

    if (!cellData || !cellData.building) {
      return null; // No building, no overlay
    }

    const building = cellData.building;

    switch (overlayType) {
      case OverlayTypes.NONE:
        return null;

      // Service Coverage Overlays
      case OverlayTypes.POWER:
        return this.getPowerColor(building);

      case OverlayTypes.WATER:
        return this.getWaterColor(building);

      case OverlayTypes.SEWAGE:
        return this.getSewageColor(building);

      case OverlayTypes.EDUCATION:
        return this.getEducationColor(building, x, y);

      case OverlayTypes.POLICE:
        return this.getPoliceColor(building, x, y);

      case OverlayTypes.FIRE:
        return this.getFireColor(building, x, y);

      case OverlayTypes.HEALTH:
        return this.getHealthColor(building, x, y);

      // Economic Overlays
      case OverlayTypes.WEALTH:
        return this.getWealthColor(building);

      case OverlayTypes.UNEMPLOYMENT:
        return this.getUnemploymentColor(building, cellType);

      case OverlayTypes.LAND_VALUE:
        return this.getLandValueColor(building, x, y);

      // Population Overlays
      case OverlayTypes.POPULATION_DENSITY:
        return this.getPopulationDensityColor(building);

      case OverlayTypes.TRAFFIC:
        return this.getTrafficColor(x, y);

      case OverlayTypes.JOB_LEVELS:
        return this.getJobLevelsColor(building);

      // Quality Overlays
      case OverlayTypes.BUILDING_LEVEL:
        return this.getBuildingLevelColor(building);

      case OverlayTypes.HAPPINESS:
        return this.getHappinessColor(building);

      default:
        return null;
    }
  }

  // Service Coverage Colors
  getPowerColor(building) {
    const type = building.buildingType || building.type;
    if (
      type >= BuildingTypes.COAL_POWER_PLANT &&
      type <= BuildingTypes.NUCLEAR_PLANT
    ) {
      return '#ffff00'; // Power plant - yellow
    }
    return building.hasPower ? '#00ff00' : '#ff0000'; // Green or red
  }

  getWaterColor(building) {
    const type = building.buildingType || building.type;
    if (
      type >= BuildingTypes.WATER_PUMP &&
      type <= BuildingTypes.WATER_TREATMENT
    ) {
      return '#00ffff'; // Water facility - cyan
    }
    return building.hasWater ? '#0088ff' : '#ff8800'; // Blue or orange
  }

  getSewageColor(building) {
    const type = building.buildingType || building.type;
    if (
      type >= BuildingTypes.SEWAGE_PLANT_SMALL &&
      type <= BuildingTypes.SEWAGE_PLANT_LARGE
    ) {
      return '#00aa00'; // Treatment plant - dark green
    }
    return building.hasSewage ? '#88ff88' : '#884400'; // Light green or brown
  }

  getEducationColor(building, x, y) {
    const type = building.buildingType || building.type;

    // Show education buildings
    if (type === BuildingTypes.ELEMENTARY_SCHOOL) return '#ff00ff'; // Magenta
    if (type === BuildingTypes.HIGH_SCHOOL) return '#00ffff'; // Cyan
    if (type === BuildingTypes.COLLEGE) return '#ffff00'; // Yellow

    // Show coverage for residential
    if (building.type === 2) {
      const coverage = this.getEducationCoverage(x, y);
      if (coverage >= 3) return '#ffff00'; // College coverage
      if (coverage >= 2) return '#00ffff'; // High school
      if (coverage >= 1) return '#ff00ff'; // Elementary
    }

    return '#666666'; // No coverage
  }

  getPoliceColor(building, x, y) {
    const type = building.buildingType || building.type;
    if (type === BuildingTypes.POLICE_STATION) return '#0000ff'; // Blue

    // Crime level based on coverage and education
    const state = this.game.gameState;
    const crime = state.stats.crime;

    if (crime < 30) return '#00ff00'; // Low crime
    if (crime < 60) return '#ffff00'; // Medium crime
    return '#ff0000'; // High crime
  }

  getFireColor(building, x, y) {
    const type = building.buildingType || building.type;
    if (type === BuildingTypes.FIRE_STATION) return '#ff8800'; // Orange

    // Fire coverage
    const coverage = this.getFireCoverage(x, y);
    return coverage ? '#00ff00' : '#ff0000'; // Green or red
  }

  getHealthColor(building, x, y) {
    const type = building.buildingType || building.type;
    if (type === BuildingTypes.CLINIC) return '#ff6666'; // Light red
    if (type === BuildingTypes.HOSPITAL) return '#ff0000'; // Red

    // Health coverage
    const coverage = this.getHealthCoverage(x, y);
    return coverage ? '#00ff00' : '#888888'; // Green or gray
  }

  // Economic Colors
  getWealthColor(building) {
    if (building.type !== 2) return null; // Only residential

    // Get average job level of residents
    const avgJobLevel = this.getAverageJobLevel(building.residentIds);

    if (avgJobLevel === 0) return '#666666'; // Students
    if (avgJobLevel === 1) return '#00ff00'; // Entry
    if (avgJobLevel === 2) return '#ffff00'; // Mid
    if (avgJobLevel === 3) return '#ff8800'; // Senior
    return '#ff00ff'; // Manager
  }

  getUnemploymentColor(building, cellType) {
    // Commercial/Industrial show job availability
    if (cellType === 3 || cellType === 4) {
      const hasOpenings =
        building.employees < building.jobCount && building.jobCount > 0;
      return hasOpenings ? '#ffff00' : '#666666'; // Yellow or gray
    }

    // Residential show employment
    if (cellType === 2) {
      const unemployedRatio = this.getUnemployedRatio(building.residentIds);
      if (unemployedRatio < 0.2) return '#00ff00'; // Mostly employed
      return '#ff0000'; // Mostly unemployed
    }

    return null;
  }

  getLandValueColor(building, x, y) {
    // Calculate land value based on services, education, crime
    const state = this.game.gameState;
    let value = 0;

    if (building.hasPower) value += 25;
    if (building.hasWater) value += 25;
    if (building.hasSewage) value += 25;
    value += state.stats.education / 4; // 0-25
    value -= state.stats.crime / 4; // -25 to 0

    if (value < 25) return '#884400'; // Low
    if (value < 50) return '#ffaa00'; // Medium
    if (value < 75) return '#00ff00'; // High
    return '#00ffff'; // Premium
  }

  // Population Colors
  getPopulationDensityColor(building) {
    if (building.type !== 2) return null; // Only residential

    const residents = building.residents || 0;

    if (residents === 0) return '#004400'; // Empty
    if (residents <= 4) return '#00aa00'; // Low
    if (residents <= 8) return '#ffff00'; // Medium
    return '#ff8800'; // High
  }

  getTrafficColor(x, y) {
    // Count people at this location
    const state = this.game.gameState;
    const cellType = state.getGridCell(x, y);

    if (cellType !== 1) return null; // Only roads

    // Count nearby commuters (simplified)
    const personSystem = this.game.personSystem;
    if (!personSystem) return '#00ff00';

    const world = this.game.world;
    const entities = personSystem.personQuery(world);

    let count = 0;
    for (const eid of entities) {
      const px = Math.floor(Person.x[eid] / state.gridSize);
      const py = Math.floor(Person.y[eid] / state.gridSize);

      if (Math.abs(px - x) <= 1 && Math.abs(py - y) <= 1) {
        count++;
      }
    }

    if (count < 3) return '#00ff00'; // Light
    if (count < 6) return '#ffff00'; // Moderate
    if (count < 10) return '#ff8800'; // Heavy
    return '#ff0000'; // Congested
  }

  getJobLevelsColor(building) {
    if (building.type === 2) {
      // Residential - show average job level
      const avgJobLevel = this.getAverageJobLevel(building.residentIds);
      if (avgJobLevel === 0) return '#ffffff'; // Student
      if (avgJobLevel === 1) return '#88ff88'; // Entry
      if (avgJobLevel === 2) return '#ffff00'; // Mid
      if (avgJobLevel === 3) return '#ff8800'; // Senior
      return '#ff00ff'; // Manager
    } else if (building.type === 3 || building.type === 4) {
      // Commercial/Industrial - show required job level
      const avgJobLevel = this.getAverageJobLevel(building.employeeIds);
      if (avgJobLevel === 0) return '#ffffff';
      if (avgJobLevel === 1) return '#88ff88';
      if (avgJobLevel === 2) return '#ffff00';
      if (avgJobLevel === 3) return '#ff8800';
      return '#ff00ff';
    }

    return null;
  }

  // Quality Colors
  getBuildingLevelColor(building) {
    const level = building.level || 1;

    if (level === 1) return '#884400'; // Brown
    if (level === 2) return '#ffaa00'; // Orange
    return '#00ff00'; // Green
  }

  getHappinessColor(building) {
    let serviceCount = 0;
    if (building.hasPower) serviceCount++;
    if (building.hasWater) serviceCount++;
    if (building.hasSewage) serviceCount++;

    if (serviceCount === 0) return '#ff0000'; // Poor
    if (serviceCount === 1) return '#ffaa00'; // Fair
    if (serviceCount === 2) return '#ffff00'; // Good
    return '#00ff00'; // Excellent
  }

  // Helper methods
  getEducationCoverage(x, y) {
    const state = this.game.gameState;
    let maxTier = 0;

    // Find education buildings within range
    for (let by = 0; by < state.gridHeight; by++) {
      for (let bx = 0; bx < state.gridWidth; bx++) {
        const cellData = state.getGridData(bx, by);
        if (cellData && cellData.building) {
          const building = cellData.building;
          const type = building.buildingType;
          const distance = Math.abs(x - bx) + Math.abs(y - by);

          if (
            type === BuildingTypes.ELEMENTARY_SCHOOL &&
            distance <= building.serviceRadius
          ) {
            maxTier = Math.max(maxTier, 1);
          } else if (
            type === BuildingTypes.HIGH_SCHOOL &&
            distance <= building.serviceRadius
          ) {
            maxTier = Math.max(maxTier, 2);
          } else if (
            type === BuildingTypes.COLLEGE &&
            distance <= building.serviceRadius
          ) {
            maxTier = Math.max(maxTier, 3);
          }
        }
      }
    }

    return maxTier;
  }

  getFireCoverage(x, y) {
    const state = this.game.gameState;

    for (let by = 0; by < state.gridHeight; by++) {
      for (let bx = 0; bx < state.gridWidth; bx++) {
        const cellData = state.getGridData(bx, by);
        if (cellData && cellData.building) {
          const building = cellData.building;
          const type = building.buildingType;

          if (type === BuildingTypes.FIRE_STATION) {
            const distance = Math.abs(x - bx) + Math.abs(y - by);
            if (distance <= (building.serviceRadius || 15)) {
              return true;
            }
          }
        }
      }
    }

    return false;
  }

  getHealthCoverage(x, y) {
    const state = this.game.gameState;

    for (let by = 0; by < state.gridHeight; by++) {
      for (let bx = 0; bx < state.gridWidth; bx++) {
        const cellData = state.getGridData(bx, by);
        if (cellData && cellData.building) {
          const building = cellData.building;
          const type = building.buildingType;

          if (
            type === BuildingTypes.CLINIC ||
            type === BuildingTypes.HOSPITAL
          ) {
            const distance = Math.abs(x - bx) + Math.abs(y - by);
            if (distance <= (building.serviceRadius || 15)) {
              return true;
            }
          }
        }
      }
    }

    return false;
  }

  getAverageJobLevel(personIds) {
    if (!personIds || personIds.length === 0) return 0;

    let total = 0;
    for (const eid of personIds) {
      total += Person.jobLevel[eid] || 0;
    }

    return Math.round(total / personIds.length);
  }

  getUnemployedRatio(personIds) {
    if (!personIds || personIds.length === 0) return 0;

    let unemployed = 0;
    for (const eid of personIds) {
      if (Person.hasJob[eid] === 0 && Person.jobLevel[eid] > 0) {
        unemployed++;
      }
    }

    return unemployed / personIds.length;
  }
}
