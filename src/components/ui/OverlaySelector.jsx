import React, { useState } from 'react';
import { OverlayTypes, OverlayInfo } from '../../core/OverlayTypes.js';

export const OverlaySelector = ({ currentOverlay, onOverlayChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const overlayCategories = {
    Services: [
      OverlayTypes.POWER,
      OverlayTypes.WATER,
      OverlayTypes.SEWAGE,
      OverlayTypes.EDUCATION,
      OverlayTypes.POLICE,
      OverlayTypes.FIRE,
      OverlayTypes.HEALTH,
    ],
    Economic: [
      OverlayTypes.WEALTH,
      OverlayTypes.UNEMPLOYMENT,
      OverlayTypes.LAND_VALUE,
    ],
    Population: [
      OverlayTypes.POPULATION_DENSITY,
      OverlayTypes.TRAFFIC,
      OverlayTypes.JOB_LEVELS,
    ],
    Quality: [OverlayTypes.BUILDING_LEVEL, OverlayTypes.HAPPINESS],
  };

  const handleOverlayClick = (overlayType) => {
    onOverlayChange(overlayType);
  };

  const handleNormalView = () => {
    onOverlayChange(OverlayTypes.NONE);
  };

  return (
    <div className="overlay-selector">
      <button
        className="overlay-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Toggle Overlay Menu (Tab)"
      >
        <span className="overlay-icon">👁️</span>
        <span className="overlay-label">Overlays</span>
        <span className="overlay-arrow">{isOpen ? '▼' : '▶'}</span>
      </button>

      {isOpen && (
        <div className="overlay-panel">
          <div className="overlay-header">
            <h3>Data Overlays</h3>
            <button className="overlay-close" onClick={() => setIsOpen(false)}>
              ×
            </button>
          </div>

          <div className="overlay-content">
            {/* Normal View */}
            <div className="overlay-category">
              <button
                className={`overlay-item ${currentOverlay === OverlayTypes.NONE ? 'active' : ''}`}
                onClick={handleNormalView}
              >
                <span className="overlay-name">Normal View</span>
                <span className="overlay-key">Esc</span>
              </button>
            </div>

            {/* Categories */}
            {Object.entries(overlayCategories).map(([categoryName, overlays]) => (
              <div key={categoryName} className="overlay-category">
                <div className="overlay-category-title">{categoryName}</div>
                {overlays.map((overlayType) => {
                  const info = OverlayInfo[overlayType];
                  return (
                    <button
                      key={overlayType}
                      className={`overlay-item ${currentOverlay === overlayType ? 'active' : ''}`}
                      onClick={() => handleOverlayClick(overlayType)}
                      title={info.description}
                    >
                      <span className="overlay-name">{info.name}</span>
                      <span className="overlay-key">{info.key}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
