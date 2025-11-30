// Overlay view types for data visualization
export const OverlayTypes = {
  NONE: 'none',

  // Service Coverage Overlays
  POWER: 'power',
  WATER: 'water',
  SEWAGE: 'sewage',
  EDUCATION: 'education',
  POLICE: 'police',
  FIRE: 'fire',
  HEALTH: 'health',

  // Economic Overlays
  WEALTH: 'wealth',
  UNEMPLOYMENT: 'unemployment',
  LAND_VALUE: 'land-value',

  // Population Overlays
  POPULATION_DENSITY: 'population-density',
  TRAFFIC: 'traffic',
  JOB_LEVELS: 'job-levels',

  // Building Quality
  BUILDING_LEVEL: 'building-level',
  HAPPINESS: 'happiness',
};

export const OverlayInfo = {
  [OverlayTypes.NONE]: {
    name: 'Normal View',
    description: 'Default view',
    key: 'Escape',
  },

  // Service Coverage
  [OverlayTypes.POWER]: {
    name: 'Power Coverage',
    description: 'Shows which buildings have electricity',
    key: 'F1',
    legend: [
      { color: '#00ff00', label: 'Powered' },
      { color: '#ff0000', label: 'No Power' },
      { color: '#ffff00', label: 'Power Plant' },
    ],
  },
  [OverlayTypes.WATER]: {
    name: 'Water Coverage',
    description: 'Shows which buildings have water',
    key: 'F2',
    legend: [
      { color: '#0088ff', label: 'Water Access' },
      { color: '#ff8800', label: 'No Water' },
      { color: '#00ffff', label: 'Water Facility' },
    ],
  },
  [OverlayTypes.SEWAGE]: {
    name: 'Sewage Coverage',
    description: 'Shows which buildings have sewage',
    key: 'F3',
    legend: [
      { color: '#88ff88', label: 'Sewage Service' },
      { color: '#884400', label: 'No Sewage' },
      { color: '#00aa00', label: 'Treatment Plant' },
    ],
  },
  [OverlayTypes.EDUCATION]: {
    name: 'Education Coverage',
    description: 'Shows school coverage and education levels',
    key: 'F4',
    legend: [
      { color: '#ff00ff', label: 'Elementary' },
      { color: '#00ffff', label: 'High School' },
      { color: '#ffff00', label: 'College' },
      { color: '#666666', label: 'No Coverage' },
    ],
  },
  [OverlayTypes.POLICE]: {
    name: 'Police Coverage',
    description: 'Shows crime levels and police coverage',
    key: 'F5',
    legend: [
      { color: '#00ff00', label: 'Low Crime' },
      { color: '#ffff00', label: 'Medium Crime' },
      { color: '#ff0000', label: 'High Crime' },
      { color: '#0000ff', label: 'Police Station' },
    ],
  },
  [OverlayTypes.FIRE]: {
    name: 'Fire Coverage',
    description: 'Shows fire station coverage',
    key: 'F6',
    legend: [
      { color: '#00ff00', label: 'Covered' },
      { color: '#ff0000', label: 'Not Covered' },
      { color: '#ff8800', label: 'Fire Station' },
    ],
  },
  [OverlayTypes.HEALTH]: {
    name: 'Health Coverage',
    description: 'Shows health facility coverage',
    key: 'F7',
    legend: [
      { color: '#ff6666', label: 'Clinic' },
      { color: '#ff0000', label: 'Hospital' },
      { color: '#00ff00', label: 'Covered' },
      { color: '#888888', label: 'No Coverage' },
    ],
  },

  // Economic
  [OverlayTypes.WEALTH]: {
    name: 'Wealth Levels',
    description: 'Shows income and job levels',
    key: 'F8',
    legend: [
      { color: '#666666', label: 'Student' },
      { color: '#00ff00', label: 'Entry ($50/day)' },
      { color: '#ffff00', label: 'Mid ($100/day)' },
      { color: '#ff8800', label: 'Senior ($200/day)' },
      { color: '#ff00ff', label: 'Manager ($400/day)' },
    ],
  },
  [OverlayTypes.UNEMPLOYMENT]: {
    name: 'Unemployment',
    description: 'Shows employment status',
    key: 'F9',
    legend: [
      { color: '#00ff00', label: 'Employed' },
      { color: '#ff0000', label: 'Unemployed' },
      { color: '#ffff00', label: 'Job Available' },
    ],
  },
  [OverlayTypes.LAND_VALUE]: {
    name: 'Land Value',
    description: 'Shows property values',
    key: 'F10',
    legend: [
      { color: '#884400', label: 'Low' },
      { color: '#ffaa00', label: 'Medium' },
      { color: '#00ff00', label: 'High' },
      { color: '#00ffff', label: 'Premium' },
    ],
  },

  // Population
  [OverlayTypes.POPULATION_DENSITY]: {
    name: 'Population Density',
    description: 'Shows population per building',
    key: 'F11',
    legend: [
      { color: '#004400', label: 'Empty' },
      { color: '#00aa00', label: 'Low (1-4)' },
      { color: '#ffff00', label: 'Medium (5-8)' },
      { color: '#ff8800', label: 'High (9-12)' },
    ],
  },
  [OverlayTypes.TRAFFIC]: {
    name: 'Traffic Flow',
    description: 'Shows commuter traffic',
    key: 'F12',
    legend: [
      { color: '#00ff00', label: 'Light' },
      { color: '#ffff00', label: 'Moderate' },
      { color: '#ff8800', label: 'Heavy' },
      { color: '#ff0000', label: 'Congested' },
    ],
  },
  [OverlayTypes.JOB_LEVELS]: {
    name: 'Job Distribution',
    description: 'Shows education and job levels',
    key: 'Q',
    legend: [
      { color: '#ffffff', label: 'Student' },
      { color: '#88ff88', label: 'Entry' },
      { color: '#ffff00', label: 'Mid-Level' },
      { color: '#ff8800', label: 'Senior' },
      { color: '#ff00ff', label: 'Manager' },
    ],
  },

  // Building Quality
  [OverlayTypes.BUILDING_LEVEL]: {
    name: 'Building Levels',
    description: 'Shows building upgrade levels',
    key: 'W',
    legend: [
      { color: '#884400', label: 'Level 1' },
      { color: '#ffaa00', label: 'Level 2' },
      { color: '#00ff00', label: 'Level 3' },
    ],
  },
  [OverlayTypes.HAPPINESS]: {
    name: 'Satisfaction',
    description: 'Shows building service quality',
    key: 'E',
    legend: [
      { color: '#ff0000', label: 'Poor (Missing Services)' },
      { color: '#ffaa00', label: 'Fair (Some Services)' },
      { color: '#ffff00', label: 'Good (Most Services)' },
      { color: '#00ff00', label: 'Excellent (All Services)' },
    ],
  },
};
