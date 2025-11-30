import { defineQuery } from 'bitecs';
import {
  BuildingTypes,
  BuildingConfig,
  Person,
} from '../ecs/components.js';

export class BudgetSystem {
  constructor(game) {
    this.game = game;
    this.monthlyTimer = 0;
    this.monthlyInterval = 10; // Update budget every 10 seconds (1 month)
    this.dailyTimer = 0;
    this.dailyInterval = 12; // 12 seconds = 1 day
    this.personQuery = defineQuery([Person]);
  }

  update(world, deltaTime) {
    const state = this.game.gameState;

    if (state.paused) return;

    // Monthly budget update
    this.monthlyTimer += deltaTime * state.gameSpeed;
    if (this.monthlyTimer >= this.monthlyInterval) {
      this.monthlyTimer = 0;
      this.calculateBudget(state);
    }

    // Daily income for people
    this.dailyTimer += deltaTime * state.gameSpeed;
    if (this.dailyTimer >= this.dailyInterval) {
      this.dailyTimer = 0;
      this.processDailyIncome(world);
    }
  }

  processDailyIncome(world) {
    const entities = this.personQuery(world);
    const person = Person;

    // Daily wage by job level
    const dailyWages = {
      0: 0, // Student - no income
      1: 50, // Entry level - $50/day
      2: 100, // Mid level - $100/day
      3: 200, // Senior level - $200/day
      4: 400, // Manager level - $400/day
    };

    for (const eid of entities) {
      const hasJob = person.hasJob[eid];
      const jobLevel = person.jobLevel[eid];

      if (hasJob === 1 && jobLevel > 0) {
        const dailyWage = dailyWages[jobLevel] || 0;
        person.money[eid] += dailyWage;
      }
    }
  }

  calculateBudget(state) {
    let income = 0;
    let expenses = 0;

    // Count buildings and calculate costs
    const buildingCounts = {
      residential: 0,
      commercial: 0,
      industrial: 0,
      utility: [],
    };

    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellType = state.getGridCell(x, y);
        const cellData = state.getGridData(x, y);

        if (cellData && cellData.building) {
          const building = cellData.building;

          // Count zoned buildings
          if (cellType === 2) buildingCounts.residential++;
          else if (cellType === 3) buildingCounts.commercial++;
          else if (cellType === 4) buildingCounts.industrial++;

          // Track utility buildings for monthly costs
          const buildingType = building.buildingType;
          if (buildingType && BuildingConfig[buildingType]) {
            const config = BuildingConfig[buildingType];
            if (config.monthlyCost) {
              buildingCounts.utility.push(config);
            }
          }

          // Calculate tax income from residents and workers
          if (building.residents) {
            income +=
              building.residents * (state.taxRates.residential / 100) * 50;
          }
          if (building.employees) {
            const taxRate =
              cellType === 3
                ? state.taxRates.commercial
                : state.taxRates.industrial;
            income += building.employees * (taxRate / 100) * 60;
          }
        }
      }
    }

    // Road maintenance
    let roadCount = 0;
    for (let i = 0; i < state.grid.length; i++) {
      if (state.grid[i] === 1) roadCount++;
    }
    expenses += roadCount * 0.2;

    // Utility building monthly costs
    for (const utilityConfig of buildingCounts.utility) {
      expenses += utilityConfig.monthlyCost;
    }

    // Update state
    state.income = Math.round(income);
    state.expenses = Math.round(expenses);

    const netIncome = state.income - state.expenses;
    state.budget += netIncome;

    // Update city stats
    this.updateCityStats(state);
  }

  updateCityStats(state) {
    // Education - calculate based on schools and population
    let educationCapacity = 0;
    let policeStations = 0;
    let healthCapacity = 0;

    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellData = state.getGridData(x, y);
        if (cellData && cellData.building) {
          const type = cellData.building.buildingType;

          if (
            type >= BuildingTypes.ELEMENTARY_SCHOOL &&
            type <= BuildingTypes.COLLEGE
          ) {
            const config = BuildingConfig[type];
            educationCapacity += config.capacity || 0;
          }

          if (
            type >= BuildingTypes.POLICE_STATION &&
            type <= BuildingTypes.FIRE_STATION
          ) {
            policeStations++;
          }

          if (type >= BuildingTypes.CLINIC && type <= BuildingTypes.HOSPITAL) {
            const config = BuildingConfig[type];
            healthCapacity += config.capacity || 0;
          }
        }
      }
    }

    // Education percentage
    if (state.population > 0) {
      const educationCoverage = Math.min(
        100,
        (educationCapacity / state.population) * 100,
      );
      state.stats.education = Math.round(educationCoverage);
    } else {
      state.stats.education = 50; // Default when no population
    }

    // Crime - inversely related to police coverage and education
    const policeCoverage = Math.min(100, policeStations * 10);
    const targetCrime = Math.max(
      0,
      100 - (policeCoverage + state.stats.education) / 2,
    );
    state.stats.crime = Math.round(state.stats.crime * 0.8 + targetCrime * 0.2);

    // Health - based on health facilities
    if (state.population > 0) {
      const healthCoverage = Math.min(
        100,
        (healthCapacity / state.population) * 150,
      );
      state.stats.health = Math.round(
        state.stats.health * 0.8 + healthCoverage * 0.2,
      );
    } else {
      state.stats.health = 100;
    }

    // Budget affects all services
    if (state.budget < 0) {
      state.stats.education = Math.max(0, state.stats.education - 5);
      state.stats.health = Math.max(0, state.stats.health - 5);
    }
  }
}
