import { defineComponent, Types } from 'bitecs';

// Person components
export const Position = defineComponent({
  x: Types.f32,
  y: Types.f32,
});

export const Person = defineComponent({
  homeX: Types.i16,
  homeY: Types.i16,
  workX: Types.i16,
  workY: Types.i16,
  educationLevel: Types.ui8, // 0-100
  hasJob: Types.ui8, // 0 or 1
  hasCar: Types.ui8, // 0 or 1
  jobLevel: Types.ui8, // 0=student, 1=entry, 2=mid, 3=senior, 4=manager
  money: Types.i32,
  age: Types.ui8,
  activity: Types.ui8, // 0=at home, 1=walking to work, 2=at work, 3=walking home, 4=wandering
});

// Navigation component for pathfinding
export const Navigation = defineComponent({
  destX: Types.i16, // Destination building X
  destY: Types.i16, // Destination building Y
  pathIndex: Types.ui16, // Current index in path (stored externally)
  sidewalkOffsetX: Types.f32, // Visual offset for sidewalk
  sidewalkOffsetY: Types.f32, // Visual offset for sidewalk
  hasPath: Types.ui8, // 0 or 1
});

// Building components
export const Building = defineComponent({
  gridX: Types.i16,
  gridY: Types.i16,
  buildingType: Types.ui8, // See BuildingTypes enum
  level: Types.ui8, // 1-3
  capacity: Types.ui8,
  occupantCount: Types.ui8,
  jobCount: Types.ui8, // For commercial/industrial
  powerProvided: Types.i16, // For power plants
  waterProvided: Types.i16, // For water facilities
  serviceRadius: Types.ui8, // Range in grid cells
  hasPower: Types.ui8,
  hasWater: Types.ui8,
  hasSewage: Types.ui8,
});

// Building types enum (matches Building.buildingType)
export const BuildingTypes = {
  // Residential
  RESIDENTIAL_SMALL: 1,
  RESIDENTIAL_MEDIUM: 2,
  RESIDENTIAL_LARGE: 3,

  // Commercial
  COMMERCIAL_SMALL: 10,
  COMMERCIAL_MEDIUM: 11,
  COMMERCIAL_LARGE: 12,

  // Industrial
  INDUSTRIAL_SMALL: 20,
  INDUSTRIAL_MEDIUM: 21,
  INDUSTRIAL_LARGE: 22,

  // Power
  COAL_POWER_PLANT: 30,
  WIND_TURBINE: 31,
  SOLAR_FARM: 32,
  NUCLEAR_PLANT: 33,

  // Water
  WATER_PUMP: 40,
  WATER_TOWER: 41,
  WATER_TREATMENT: 42,

  // Sewage
  SEWAGE_PLANT_SMALL: 50,
  SEWAGE_PLANT_LARGE: 51,

  // Education
  ELEMENTARY_SCHOOL: 60,
  HIGH_SCHOOL: 61,
  COLLEGE: 62,

  // Health
  CLINIC: 70,
  HOSPITAL: 71,

  // Safety
  POLICE_STATION: 80,
  FIRE_STATION: 81,
};

// Building data configurations
export const BuildingConfig = {
  // Power plants
  [BuildingTypes.COAL_POWER_PLANT]: {
    name: 'Coal Power Plant',
    cost: 5000,
    monthlyCost: 200,
    powerProvided: 500,
    serviceRadius: 20,
    pollution: 50,
  },
  [BuildingTypes.WIND_TURBINE]: {
    name: 'Wind Turbine',
    cost: 2000,
    monthlyCost: 50,
    powerProvided: 100,
    serviceRadius: 10,
    pollution: 0,
  },
  [BuildingTypes.SOLAR_FARM]: {
    name: 'Solar Farm',
    cost: 8000,
    monthlyCost: 100,
    powerProvided: 300,
    serviceRadius: 15,
    pollution: 0,
  },
  [BuildingTypes.NUCLEAR_PLANT]: {
    name: 'Nuclear Plant',
    cost: 20000,
    monthlyCost: 500,
    powerProvided: 2000,
    serviceRadius: 30,
    pollution: 0,
  },

  // Water
  [BuildingTypes.WATER_PUMP]: {
    name: 'Water Pump',
    cost: 1000,
    monthlyCost: 50,
    waterProvided: 200,
    serviceRadius: 15,
  },
  [BuildingTypes.WATER_TOWER]: {
    name: 'Water Tower',
    cost: 3000,
    monthlyCost: 100,
    waterProvided: 500,
    serviceRadius: 20,
  },
  [BuildingTypes.WATER_TREATMENT]: {
    name: 'Water Treatment Plant',
    cost: 5000,
    monthlyCost: 150,
    waterProvided: 1000,
    serviceRadius: 25,
  },

  // Sewage
  [BuildingTypes.SEWAGE_PLANT_SMALL]: {
    name: 'Sewage Treatment',
    cost: 2000,
    monthlyCost: 100,
    sewageProvided: 300,
    serviceRadius: 15,
  },
  [BuildingTypes.SEWAGE_PLANT_LARGE]: {
    name: 'Large Sewage Plant',
    cost: 6000,
    monthlyCost: 250,
    sewageProvided: 1000,
    serviceRadius: 25,
  },

  // Education
  [BuildingTypes.ELEMENTARY_SCHOOL]: {
    name: 'Elementary School',
    cost: 3000,
    monthlyCost: 200,
    capacity: 100,
    serviceRadius: 10,
    educationProvided: 30,
  },
  [BuildingTypes.HIGH_SCHOOL]: {
    name: 'High School',
    cost: 5000,
    monthlyCost: 300,
    capacity: 200,
    serviceRadius: 15,
    educationProvided: 60,
  },
  [BuildingTypes.COLLEGE]: {
    name: 'College',
    cost: 10000,
    monthlyCost: 500,
    capacity: 300,
    serviceRadius: 20,
    educationProvided: 100,
  },

  // Health
  [BuildingTypes.CLINIC]: {
    name: 'Clinic',
    cost: 2000,
    monthlyCost: 150,
    capacity: 50,
    serviceRadius: 10,
  },
  [BuildingTypes.HOSPITAL]: {
    name: 'Hospital',
    cost: 8000,
    monthlyCost: 400,
    capacity: 200,
    serviceRadius: 20,
  },

  // Safety
  [BuildingTypes.POLICE_STATION]: {
    name: 'Police Station',
    cost: 3000,
    monthlyCost: 200,
    serviceRadius: 15,
    crimeReduction: 50,
  },
  [BuildingTypes.FIRE_STATION]: {
    name: 'Fire Station',
    cost: 3000,
    monthlyCost: 200,
    serviceRadius: 15,
  },
};
