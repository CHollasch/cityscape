import React from 'react';
import { createRoot } from 'react-dom/client';
import { Game } from './game.js';
import { App } from './components/ui/App.jsx';

// Initialize the game when the page loads
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const reactRoot = document.getElementById('react-ui-root');

  if (!canvas) {
    console.error('Canvas element not found!');
    return;
  }

  if (!reactRoot) {
    console.error('React root element not found!');
    return;
  }

  // Initialize game
  const game = new Game(canvas);
  game.start();

  // Initialize React UI
  const root = createRoot(reactRoot);
  root.render(<App game={game} />);

  console.log('Cityscape game started!');
  console.log('Controls:');
  console.log('  1 - Road tool ($10)');
  console.log('  2 - Residential zone ($50)');
  console.log('  3 - Commercial zone ($50)');
  console.log('  4 - Industrial zone ($50)');
  console.log('  B - Bulldoze');
  console.log('  Space - Pause/Resume');
  console.log('  +/- - Adjust game speed');
  console.log('  Mouse wheel - Zoom');
  console.log('  Middle mouse drag - Pan camera');
});
