# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Cityscape** is a browser-based city builder game inspired by SimCity 4. Built with vanilla JavaScript, Canvas 2D, and bitECS (Entity Component System). The game simulates individual people with AI, pathfinding, job matching, utility services with range-based coverage, and a full economy system.

**Core Philosophy:**
- Individual people are actual entities that walk/drive around
- Service buildings (power, water, sewage) have radius-based coverage like SimCity 4
- Zoning is FREE (just like SimCity 4)
- Balanced, fun gameplay with meaningful progression

## Development Commands

**Start dev server:**
```bash
npm run dev
```
Opens at http://localhost:5173 with hot module reloading.

**Build for production:**
```bash
npm run build
```

**Preview production build:**
```bash
npm run preview
```

**Format code:**
```bash
npx prettier --write .
```

## Architecture

### ECS (Entity Component System)

Uses **bitECS** for high-performance data-oriented design.

**Components** (src/ecs/components.js):
- `Position` - World coordinates (f32 x, y)
- `Velocity` - Movement velocity
- `Person` - Individual person data (home, work, education, car, age, etc.)
- `Building` - Building metadata (type, level, capacity, service flags)

**Building Types** (30+ types defined in BuildingTypes enum):
- Residential/Commercial/Industrial (zoned, grow automatically)
- Power: Coal Plant, Wind Turbine, Solar Farm, Nuclear Plant
- Water: Pump, Tower, Treatment Plant
- Sewage: Small/Large Treatment Plants
- Education: Elementary, High School, College
- Health: Clinic, Hospital
- Safety: Police Station, Fire Station

Each building type has a configuration (BuildingConfig) with cost, monthly cost, service radius, and special properties.

### Project Structure

```
src/
├── main.js                    # Entry point
├── game.js                    # Main game loop, system orchestration
├── core/
│   ├── GameState.js           # Central game state (grid, budget, camera)
│   ├── Input.js               # Mouse/keyboard input + menu handling
│   └── BuildingMenu.js        # Menu structure (categories, items)
├── ecs/
│   └── components.js          # ECS component definitions + building configs
└── systems/
    ├── RenderSystem.js        # Canvas rendering (grid, buildings, people, UI, menu)
    ├── GridSystem.js          # Building growth, zoning logic
    ├── BudgetSystem.js        # Economy, taxes, expenses, city stats
    ├── PersonSystem.js        # Individual people AI, movement, job matching
    ├── ServiceCoverageSystem.js # Calculate which buildings have power/water/sewage
    └── PathfindingSystem.js   # A* pathfinding for people movement
```

### Key Systems

**GameState** (src/core/GameState.js)
- Grid: 100x100 cells, 32px each
- Uses Uint8Array for cell types (0=empty, 1=road, 2=res, 3=com, 4=ind, 5=utility)
- Parallel gridData array stores rich building/entity data
- Starting budget: $50,000
- Camera: zoom (0.25-3x), pan (x, y)
- Current tool + currentBuilding (for utility placement)

**Input System** (src/core/Input.js)
- Menu clicking: Bottom menu bar with categories (Zones, Utilities, Civic, Transportation, Bulldoze)
- Keyboard shortcuts: 1=residential, 2=commercial, 3=industrial, R=road, B=bulldoze
- Mouse: Left=use tool, Middle=pan, Wheel=zoom
- Menu interaction: Click category → shows submenu → click item to select
- Service radius preview when placing utility buildings

**Grid System** (src/systems/GridSystem.js)
- Building growth cycle every 3 seconds
- Buildings appear on zones adjacent to roads (15% chance/cycle)
- Requires power, water, sewage coverage to grow
- Buildings upgrade to level 2-3 (8% chance/cycle) if services are good
- Residential buildings spawn people (5% chance/cycle) up to capacity
- Capacity scales with level: Res=4/8/12, Com=3/6/9, Ind=5/10/15

**Person System** (src/systems/PersonSystem.js)
- Individual people entities with AI
- Daily routine: Home (night) → Walk to work (7-8 AM) → Work (day) → Walk home (5-6 PM)
- Pathfinding using A* to navigate roads and sidewalks
- Education level (0-100) determines if they can drive (cars are 3x faster)
- Job matching: unemployed people search for jobs at commercial/industrial buildings
- Person rendering: Circles for pedestrians, rectangles for cars

**Service Coverage System** (src/systems/ServiceCoverageSystem.js)
- Runs every 2 seconds
- Calculates radius-based coverage for all utility buildings
- Each utility has a service radius (10-30 grid cells)
- Buildings within radius get hasPower/hasWater/hasSewage flags
- Updates global city stats (power/water/sewage percentages)

**Budget System** (src/systems/BudgetSystem.js)
- Monthly cycle (every 10 seconds)
- **Income:** Tax from residents (res 5%, com 7%, ind 6%) × population × earnings
- **Expenses:** Road maintenance + utility monthly costs + population-scaled services
- City stats updated based on buildings:
  - Education: school capacity vs population
  - Crime: police coverage + education (inverse)
  - Health: health facility capacity

**Render System** (src/systems/RenderSystem.js)
- Culled rendering (only visible cells)
- Roads: gray with sidewalks (lighter edges) and center line
- Zones: color-coded (res=green, com=blue, ind=orange)
- Buildings: Show level (horizontal bars), service indicators (colored dots), population count
- Utility buildings: Gray rectangles with letter icon, service radius circle on placement
- People: Cyan circles (pedestrians), red rectangles (cars)
- HUD: Budget, population, tool, speed (top-left)
- Menu: Bottom bar with category buttons → submenu panel with items + costs

## Game Mechanics

**Zoning** (SimCity 4 style):
- Zoning is FREE - no cost to zone land
- Must be adjacent to a road to develop
- Buildings grow automatically if services are available
- Building types depend on zone (residential/commercial/industrial)

**Utility Buildings:**
- Cost money upfront (e.g., Coal Plant = $5,000)
- Have monthly operating costs (e.g., Coal Plant = $200/month)
- Provide services in a radius (e.g., Coal Plant = 20 cells)
- Different types have trade-offs:
  - Coal: Cheap, high pollution
  - Wind: Moderate cost, clean, smaller radius
  - Nuclear: Expensive, massive output, large radius

**People Simulation:**
- Each person is an entity with:
  - Home location (residential building)
  - Work location (commercial/industrial building)
  - Education level (affects car ownership)
  - Age, money
- People walk/drive on roads between home and work
- Unemployed people seek jobs automatically
- Education from schools increases education level over time

**Service Coverage:**
- Buildings need power, water, sewage to function
- Coverage calculated by radius from utility buildings
- No coverage = buildings won't grow or upgrade
- City stats show % of buildings with each service

**Economy:**
- Tax income from employed population
- Road maintenance costs ($0.20 per road cell/month)
- Utility operating costs (varies by building type)
- Negative budget degrades city services
- Balance income vs expenses to grow city

**Progression:**
- Start with $50,000
- Build roads (only $10 each)
- Zone for free
- Place power/water/sewage buildings to enable growth
- Buildings grow and people move in
- People get jobs and pay taxes
- Use tax income to expand services and infrastructure

## Code Style

Prettier configuration:
- Single quotes
- 2-space indentation
- 80 character line width

ES6 modules throughout. bitECS uses data-oriented arrays for performance.
- Don't run vite, I will have it running in the background, just check the PID of the process's status