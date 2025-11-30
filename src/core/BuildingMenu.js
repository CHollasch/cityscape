import { BuildingTypes, BuildingConfig } from '../ecs/components.js';

// Menu categories like SimCity 4
export const MenuCategories = {
  ZONES: 'zones',
  UTILITIES: 'utilities',
  CIVIC: 'civic',
  TRANSPORTATION: 'transportation',
  BULLDOZE: 'bulldoze',
};

export const MenuItems = {
  [MenuCategories.ZONES]: {
    name: 'Zones',
    icon: 'Z',
    items: [
      { id: 'zone-residential', name: 'Residential', cost: 0, key: '1' },
      { id: 'zone-commercial', name: 'Commercial', cost: 0, key: '2' },
      { id: 'zone-industrial', name: 'Industrial', cost: 0, key: '3' },
    ],
  },

  [MenuCategories.UTILITIES]: {
    name: 'Utilities',
    icon: 'U',
    items: [
      {
        id: 'power',
        name: 'Power',
        submenu: [
          {
            id: BuildingTypes.COAL_POWER_PLANT,
            ...BuildingConfig[BuildingTypes.COAL_POWER_PLANT],
          },
          {
            id: BuildingTypes.WIND_TURBINE,
            ...BuildingConfig[BuildingTypes.WIND_TURBINE],
          },
          {
            id: BuildingTypes.SOLAR_FARM,
            ...BuildingConfig[BuildingTypes.SOLAR_FARM],
          },
          {
            id: BuildingTypes.NUCLEAR_PLANT,
            ...BuildingConfig[BuildingTypes.NUCLEAR_PLANT],
          },
        ],
      },
      {
        id: 'water',
        name: 'Water',
        submenu: [
          {
            id: BuildingTypes.WATER_PUMP,
            ...BuildingConfig[BuildingTypes.WATER_PUMP],
          },
          {
            id: BuildingTypes.WATER_TOWER,
            ...BuildingConfig[BuildingTypes.WATER_TOWER],
          },
          {
            id: BuildingTypes.WATER_TREATMENT,
            ...BuildingConfig[BuildingTypes.WATER_TREATMENT],
          },
        ],
      },
      {
        id: 'sewage',
        name: 'Sewage',
        submenu: [
          {
            id: BuildingTypes.SEWAGE_PLANT_SMALL,
            ...BuildingConfig[BuildingTypes.SEWAGE_PLANT_SMALL],
          },
          {
            id: BuildingTypes.SEWAGE_PLANT_LARGE,
            ...BuildingConfig[BuildingTypes.SEWAGE_PLANT_LARGE],
          },
        ],
      },
    ],
  },

  [MenuCategories.CIVIC]: {
    name: 'Civic Buildings',
    icon: 'C',
    items: [
      {
        id: 'education',
        name: 'Education',
        submenu: [
          {
            id: BuildingTypes.ELEMENTARY_SCHOOL,
            ...BuildingConfig[BuildingTypes.ELEMENTARY_SCHOOL],
          },
          {
            id: BuildingTypes.HIGH_SCHOOL,
            ...BuildingConfig[BuildingTypes.HIGH_SCHOOL],
          },
          {
            id: BuildingTypes.COLLEGE,
            ...BuildingConfig[BuildingTypes.COLLEGE],
          },
        ],
      },
      {
        id: 'health',
        name: 'Health',
        submenu: [
          {
            id: BuildingTypes.CLINIC,
            ...BuildingConfig[BuildingTypes.CLINIC],
          },
          {
            id: BuildingTypes.HOSPITAL,
            ...BuildingConfig[BuildingTypes.HOSPITAL],
          },
        ],
      },
      {
        id: 'safety',
        name: 'Safety',
        submenu: [
          {
            id: BuildingTypes.POLICE_STATION,
            ...BuildingConfig[BuildingTypes.POLICE_STATION],
          },
          {
            id: BuildingTypes.FIRE_STATION,
            ...BuildingConfig[BuildingTypes.FIRE_STATION],
          },
        ],
      },
    ],
  },

  [MenuCategories.TRANSPORTATION]: {
    name: 'Transportation',
    icon: 'T',
    items: [
      { id: 'road', name: 'Road', cost: 10, key: 'R' },
      // Future: highways, bridges, tunnels, bus stops, etc.
    ],
  },

  [MenuCategories.BULLDOZE]: {
    name: 'Bulldoze',
    icon: 'B',
    items: [{ id: 'bulldoze', name: 'Demolish', cost: 0, key: 'B' }],
  },
};
