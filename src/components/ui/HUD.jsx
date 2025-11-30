import React from 'react';
import { OverlayInfo } from '../../core/OverlayTypes.js';

export const HUD = ({ gameState }) => {
  const budgetColor = gameState.budget >= 0 ? '#2ecc71' : '#e74c3c';

  // Calculate unemployment rate
  const unemploymentRate =
    gameState.population > 0
      ? ((gameState.unemployed || 0) / gameState.population) * 100
      : 0;

  const unemploymentColor =
    unemploymentRate > 20
      ? '#e74c3c'
      : unemploymentRate > 10
        ? '#f39c12'
        : '#2ecc71';

  // Calculate time of day
  const hourOfDay = Math.floor((gameState.time * 2) % 24);
  const timeString = `${hourOfDay.toString().padStart(2, '0')}:00`;
  const timeOfDayLabel =
    hourOfDay >= 6 && hourOfDay < 12
      ? 'Morning'
      : hourOfDay >= 12 && hourOfDay < 18
        ? 'Afternoon'
        : hourOfDay >= 18 && hourOfDay < 22
          ? 'Evening'
          : 'Night';

  return (
    <div className="hud">
      <div className="hud-item" style={{ color: budgetColor }}>
        Budget: ${gameState.budget.toLocaleString()}
      </div>

      <div className="hud-item">
        Population: {gameState.population.toLocaleString()}
      </div>

      {gameState.population > 0 && (
        <div className="hud-item" style={{ color: unemploymentColor }}>
          Unemployment: {unemploymentRate.toFixed(1)}%
        </div>
      )}

      <div className="hud-item">Tool: {gameState.currentTool}</div>

      <div className="hud-item" style={{ color: '#3498db' }}>
        View:{' '}
        {OverlayInfo[gameState.currentOverlay]?.name || 'Normal View'} (
        {OverlayInfo[gameState.currentOverlay]?.key || 'Esc'})
      </div>

      <div className="hud-item">
        {gameState.paused ? (
          <span style={{ color: '#ff0' }}>PAUSED (Space)</span>
        ) : (
          <span>Speed: {gameState.gameSpeed}x</span>
        )}
      </div>

      <div className="hud-item" style={{ color: '#ffa500' }}>
        {timeOfDayLabel} {timeString}
      </div>

      {/* Overlay Legend - only show when overlay is active */}
      {gameState.currentOverlay !== 'none' &&
        OverlayInfo[gameState.currentOverlay]?.legend && (
          <div className="hud-legend" style={{ marginTop: '10px' }}>
            <div className="legend-title">
              {OverlayInfo[gameState.currentOverlay].name}:
            </div>
            {OverlayInfo[gameState.currentOverlay].legend.map(
              (item, index) => (
                <div className="legend-row" key={index}>
                  <span className="legend-dot" style={{ color: item.color }}>
                    ■
                  </span>
                  <span className="legend-label">{item.label}</span>
                </div>
              ),
            )}
          </div>
        )}

      {/* People Legend - only show in normal view */}
      {gameState.currentOverlay === 'none' && (
        <div className="hud-legend">
          <div className="legend-title">People:</div>
          <div className="legend-row">
            <span className="legend-dot" style={{ color: '#00ffaa' }}>
              ●
            </span>
            <span className="legend-label">Home</span>
            <span className="legend-dot" style={{ color: '#ffaa00' }}>
              ●
            </span>
            <span className="legend-label">→Work</span>
          </div>
          <div className="legend-row">
            <span className="legend-dot" style={{ color: '#0088ff' }}>
              ●
            </span>
            <span className="legend-label">Work</span>
            <span className="legend-dot" style={{ color: '#00ff88' }}>
              ●
            </span>
            <span className="legend-label">→Home</span>
          </div>
        </div>
      )}
    </div>
  );
};
