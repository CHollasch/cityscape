import { defineQuery } from 'bitecs';
import {
  Position,
  Person,
  BuildingTypes,
  BuildingConfig,
} from '../ecs/components.js';

export class EducationSystem {
  constructor(game) {
    this.game = game;
    this.personQuery = defineQuery([Position, Person]);
    this.lastProcessTime = 0;
    this.DAY_LENGTH = 12; // 12 real seconds = 1 game day
  }

  update(world, deltaTime) {
    const state = this.game.gameState;
    if (state.paused) return;

    // Process education once per day
    if (state.time - this.lastProcessTime >= this.DAY_LENGTH) {
      this.processEducation(world);
      this.processJobLevels(world);
      this.processCarOwnership(world);
      this.lastProcessTime = state.time;
    }
  }

  processEducation(world) {
    const state = this.game.gameState;
    const entities = this.personQuery(world);

    // Find all education buildings
    const educationBuildings = [];
    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const cellData = state.getGridData(x, y);
        if (cellData && cellData.building) {
          const building = cellData.building;
          const type = building.buildingType;

          if (
            type === BuildingTypes.ELEMENTARY_SCHOOL ||
            type === BuildingTypes.HIGH_SCHOOL ||
            type === BuildingTypes.COLLEGE
          ) {
            // Only active if has power, water, sewage
            if (building.hasPower && building.hasWater && building.hasSewage) {
              educationBuildings.push({
                x,
                y,
                type,
                config: BuildingConfig[type],
              });
            }
          }
        }
      }
    }

    // Process each person
    for (const eid of entities) {
      const person = Person;
      const homeX = person.homeX[eid];
      const homeY = person.homeY[eid];
      const currentEducation = person.educationLevel[eid];
      const age = person.age[eid];
      const jobLevel = person.jobLevel[eid];

      // Students and young people get education faster
      const isStudent = jobLevel === 0 || age < 22;
      const educationMultiplier = isStudent ? 1.5 : 1.0;

      // Find closest education building within range
      let bestEducationGain = 0;

      for (const edu of educationBuildings) {
        const distance = Math.abs(homeX - edu.x) + Math.abs(homeY - edu.y);

        if (distance <= edu.config.serviceRadius) {
          // Different buildings provide different amounts
          // Elementary: +1/day, High School: +2/day, College: +3/day
          let educationGain = 0;

          if (edu.type === BuildingTypes.ELEMENTARY_SCHOOL) {
            educationGain = 1;
          } else if (edu.type === BuildingTypes.HIGH_SCHOOL) {
            educationGain = 2;
          } else if (edu.type === BuildingTypes.COLLEGE) {
            educationGain = 3;
          }

          educationGain *= educationMultiplier;
          bestEducationGain = Math.max(bestEducationGain, educationGain);
        }
      }

      // Apply education gain (cap at 100)
      if (bestEducationGain > 0) {
        person.educationLevel[eid] = Math.min(
          100,
          currentEducation + bestEducationGain,
        );
      }
    }
  }

  processJobLevels(world) {
    const entities = this.personQuery(world);
    const person = Person;

    for (const eid of entities) {
      const education = person.educationLevel[eid];
      const age = person.age[eid];

      // Determine job level based on education and age
      let newJobLevel;

      if (age < 22 || education < 20) {
        // Student - cannot work
        newJobLevel = 0;
      } else if (education < 40) {
        // Entry level
        newJobLevel = 1;
      } else if (education < 70) {
        // Mid level
        newJobLevel = 2;
      } else if (education < 90) {
        // Senior level
        newJobLevel = 3;
      } else {
        // Manager level (education 90+)
        newJobLevel = 4;
      }

      // Update job level
      const oldJobLevel = person.jobLevel[eid];
      person.jobLevel[eid] = newJobLevel;

      // If became a student (lost job eligibility), clear job
      if (newJobLevel === 0 && oldJobLevel > 0) {
        person.hasJob[eid] = 0;
        person.workX[eid] = -1;
        person.workY[eid] = -1;
      }
    }
  }

  processCarOwnership(world) {
    const entities = this.personQuery(world);
    const person = Person;

    for (const eid of entities) {
      const education = person.educationLevel[eid];
      const jobLevel = person.jobLevel[eid];

      // Senior+ level workers (education 70+) can afford cars
      if (education >= 70 && jobLevel >= 3) {
        person.hasCar[eid] = 1;
      }
    }
  }
}
