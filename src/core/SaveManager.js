import { Person, Position } from '../ecs/components.js';

export class SaveManager {
  constructor(game) {
    this.game = game;
    this.maxSaves = 5;
    this.autoSaveInterval = 60; // Auto-save every 60 seconds
    this.lastAutoSave = 0;
    this.storagePrefix = 'cityscape_save_';
  }

  // Serialize game state to a compact format
  serializeGameState() {
    const state = this.game.gameState;

    // Convert grid (Uint8Array) to base64 for compact storage
    const gridBase64 = this.uint8ArrayToBase64(state.grid);

    // Serialize grid data (buildings) - only store non-null cells
    const compactGridData = [];
    for (let i = 0; i < state.gridData.length; i++) {
      if (state.gridData[i]) {
        compactGridData.push({
          index: i,
          data: state.gridData[i],
        });
      }
    }

    // Note: We don't save individual people - they will respawn naturally
    // based on residential buildings

    return {
      version: '1.0',
      timestamp: Date.now(),
      state: {
        budget: state.budget,
        population: state.population,
        unemployed: state.unemployed,
        time: state.time,
        gameSpeed: state.gameSpeed,
        taxRates: state.taxRates,
        stats: state.stats,
        camera: state.camera,
        currentTool: state.currentTool,
        currentBuilding: state.currentBuilding,
        currentOverlay: state.currentOverlay,
      },
      grid: gridBase64,
      gridData: compactGridData,
    };
  }

  // Deserialize and restore game state
  deserializeGameState(saveData) {
    const state = this.game.gameState;

    // Restore basic state
    state.budget = saveData.state.budget;
    state.population = 0; // Will be recalculated
    state.unemployed = saveData.state.unemployed;
    state.time = saveData.state.time;
    state.gameSpeed = saveData.state.gameSpeed;
    state.taxRates = saveData.state.taxRates;
    state.stats = saveData.state.stats;
    state.camera = saveData.state.camera;
    state.currentTool = saveData.state.currentTool;
    state.currentBuilding = saveData.state.currentBuilding;
    state.currentOverlay = saveData.state.currentOverlay || 'none';

    // Restore grid
    const gridArray = this.base64ToUint8Array(saveData.grid);
    state.grid.set(gridArray);

    // Clear existing grid data
    state.gridData.fill(null);

    // Restore grid data (buildings)
    for (const item of saveData.gridData) {
      state.gridData[item.index] = item.data;
    }

    // Clear all people entities
    this.clearAllPeople();

    // Trigger systems to recalculate
    if (this.game.serviceCoverageSystem) {
      this.game.serviceCoverageSystem.calculateCoverage(state);
    }
  }

  // Clear all person entities from the world
  clearAllPeople() {
    const world = this.game.world;
    const personSystem = this.game.personSystem;

    if (!personSystem) return;

    const entities = personSystem.personQuery(world);
    for (const eid of entities) {
      // Remove entity (bitECS doesn't have a built-in remove, entities just get recycled)
      // We'll just clear all the person data
      Person.homeX[eid] = -1;
      Person.homeY[eid] = -1;
      Person.workX[eid] = -1;
      Person.workY[eid] = -1;
      Position.x[eid] = -1;
      Position.y[eid] = -1;
    }
  }

  // Save to specific slot
  saveToSlot(slotIndex, saveName = null) {
    if (slotIndex < 0 || slotIndex >= this.maxSaves) {
      console.error('Invalid save slot:', slotIndex);
      return false;
    }

    try {
      const saveData = this.serializeGameState();
      saveData.slotIndex = slotIndex;
      saveData.saveName =
        saveName || `Save ${slotIndex + 1} - ${new Date().toLocaleString()}`;

      const key = this.storagePrefix + slotIndex;
      localStorage.setItem(key, JSON.stringify(saveData));

      console.log(`Game saved to slot ${slotIndex}`);
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      return false;
    }
  }

  // Load from specific slot
  loadFromSlot(slotIndex) {
    if (slotIndex < 0 || slotIndex >= this.maxSaves) {
      console.error('Invalid save slot:', slotIndex);
      return false;
    }

    try {
      const key = this.storagePrefix + slotIndex;
      const saveDataStr = localStorage.getItem(key);

      if (!saveDataStr) {
        console.error('No save data in slot:', slotIndex);
        return false;
      }

      const saveData = JSON.parse(saveDataStr);
      this.deserializeGameState(saveData);

      console.log(`Game loaded from slot ${slotIndex}`);
      return true;
    } catch (error) {
      console.error('Failed to load game:', error);
      return false;
    }
  }

  // Get save metadata for a slot
  getSaveMetadata(slotIndex) {
    try {
      const key = this.storagePrefix + slotIndex;
      const saveDataStr = localStorage.getItem(key);

      if (!saveDataStr) return null;

      const saveData = JSON.parse(saveDataStr);
      return {
        slotIndex: saveData.slotIndex,
        saveName: saveData.saveName,
        timestamp: saveData.timestamp,
        population: saveData.state.population,
        budget: saveData.state.budget,
        time: saveData.state.time,
      };
    } catch (error) {
      return null;
    }
  }

  // Get all save slots metadata
  getAllSaves() {
    const saves = [];
    for (let i = 0; i < this.maxSaves; i++) {
      const metadata = this.getSaveMetadata(i);
      saves.push(metadata);
    }
    return saves;
  }

  // Load the first available save slot
  loadFirstAvailableSave() {
    // Try to load from slot 0 first (auto-save slot)
    for (let i = 0; i < this.maxSaves; i++) {
      const metadata = this.getSaveMetadata(i);
      if (metadata) {
        console.log(`Loading save from slot ${i}:`, metadata.saveName);
        return this.loadFromSlot(i);
      }
    }
    console.log('No saves found, starting new game');
    return false;
  }

  // Delete a save slot
  deleteSlot(slotIndex) {
    if (slotIndex < 0 || slotIndex >= this.maxSaves) return false;

    try {
      const key = this.storagePrefix + slotIndex;
      localStorage.removeItem(key);
      console.log(`Deleted save slot ${slotIndex}`);
      return true;
    } catch (error) {
      console.error('Failed to delete save:', error);
      return false;
    }
  }

  // Auto-save to slot 0
  autoSave() {
    return this.saveToSlot(0, 'Auto-Save');
  }

  // Update method called every frame
  update(deltaTime) {
    const state = this.game.gameState;
    if (state.paused) return;

    this.lastAutoSave += deltaTime * state.gameSpeed;

    if (this.lastAutoSave >= this.autoSaveInterval) {
      this.lastAutoSave = 0;
      this.autoSave();
    }
  }

  // Utility: Convert Uint8Array to base64
  uint8ArrayToBase64(uint8Array) {
    let binary = '';
    const len = uint8Array.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    return btoa(binary);
  }

  // Utility: Convert base64 to Uint8Array
  base64ToUint8Array(base64) {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
