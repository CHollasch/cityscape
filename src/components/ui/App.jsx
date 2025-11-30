import React, { useState, useEffect } from 'react';
import { HUD } from './HUD.jsx';
import { BuildingMenu } from './BuildingMenu.jsx';
import { SubmenuPanel } from './SubmenuPanel.jsx';
import { OverlaySelector } from './OverlaySelector.jsx';
import { SaveMenu } from './SaveMenu.jsx';
import './styles.css';

export const App = ({ game }) => {
  const [gameState, setGameState] = useState({
    budget: 0,
    population: 0,
    unemployed: 0,
    currentTool: 'none',
    currentOverlay: 'none',
    paused: false,
    gameSpeed: 1,
    time: 0,
  });

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubmenu, setSelectedSubmenu] = useState(null);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);

  // Update game state from game instance
  useEffect(() => {
    const updateInterval = setInterval(() => {
      if (game && game.gameState) {
        setGameState({
          budget: game.gameState.budget,
          population: game.gameState.population,
          unemployed: game.gameState.unemployed,
          currentTool: game.gameState.currentTool,
          currentBuilding: game.gameState.currentBuilding,
          currentOverlay: game.gameState.currentOverlay,
          paused: game.gameState.paused,
          gameSpeed: game.gameState.gameSpeed,
          time: game.gameState.time,
        });
      }
    }, 100); // Update 10 times per second

    return () => clearInterval(updateInterval);
  }, [game]);

  const handleCategorySelect = (categoryKey) => {
    if (selectedCategory === categoryKey) {
      setSelectedCategory(null);
      setSelectedSubmenu(null);
    } else {
      setSelectedCategory(categoryKey);
      setSelectedSubmenu(null);
    }
  };

  const handleSubmenuToggle = (submenuId) => {
    if (selectedSubmenu === submenuId) {
      setSelectedSubmenu(null);
    } else {
      setSelectedSubmenu(submenuId);
    }
  };

  const handleItemSelect = (item) => {
    if (!game || !game.gameState) return;

    const state = game.gameState;

    // Handle different item types
    if (item.id === 'zone-residential') {
      state.currentTool = 'zone-residential';
      state.currentBuilding = null;
      if (game.renderSystem) {
        game.renderSystem.showServiceRadius = false;
      }
    } else if (item.id === 'zone-commercial') {
      state.currentTool = 'zone-commercial';
      state.currentBuilding = null;
      if (game.renderSystem) {
        game.renderSystem.showServiceRadius = false;
      }
    } else if (item.id === 'zone-industrial') {
      state.currentTool = 'zone-industrial';
      state.currentBuilding = null;
      if (game.renderSystem) {
        game.renderSystem.showServiceRadius = false;
      }
    } else if (item.id === 'road') {
      state.currentTool = 'road';
      state.currentBuilding = null;
      if (game.renderSystem) {
        game.renderSystem.showServiceRadius = false;
      }
    } else if (item.id === 'bulldoze') {
      state.currentTool = 'bulldoze';
      state.currentBuilding = null;
      if (game.renderSystem) {
        game.renderSystem.showServiceRadius = false;
      }
    } else if (typeof item.id === 'number') {
      // It's a building type ID
      state.currentTool = 'place-building';
      state.currentBuilding = item.id;
      if (game.renderSystem) {
        game.renderSystem.showServiceRadius = true;
      }
    }

    // Update local state to reflect the change immediately
    setGameState((prev) => ({
      ...prev,
      currentTool: state.currentTool,
      currentBuilding: state.currentBuilding,
    }));
  };

  const handleOverlayChange = (overlayType) => {
    if (!game || !game.gameState) return;

    game.gameState.currentOverlay = overlayType;

    // Update local state to reflect the change immediately
    setGameState((prev) => ({
      ...prev,
      currentOverlay: overlayType,
    }));
  };

  return (
    <>
      <HUD gameState={gameState} />

      <OverlaySelector
        currentOverlay={gameState.currentOverlay}
        onOverlayChange={handleOverlayChange}
      />

      <button
        className="save-menu-button"
        onClick={() => setSaveMenuOpen(true)}
        title="Save / Load Game (F5)"
      >
        💾 Save/Load
      </button>

      <SaveMenu
        game={game}
        isOpen={saveMenuOpen}
        onClose={() => setSaveMenuOpen(false)}
      />

      {selectedCategory && (
        <SubmenuPanel
          selectedCategory={selectedCategory}
          selectedSubmenu={selectedSubmenu}
          onSubmenuToggle={handleSubmenuToggle}
          onItemSelect={handleItemSelect}
          budget={gameState.budget}
        />
      )}

      <BuildingMenu
        selectedCategory={selectedCategory}
        onCategorySelect={handleCategorySelect}
        hoveredCategory={hoveredCategory}
        onCategoryHover={setHoveredCategory}
      />
    </>
  );
};
