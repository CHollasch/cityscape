import React, { useState, useEffect } from 'react';

export const SaveMenu = ({ game, isOpen, onClose }) => {
  const [saves, setSaves] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [saveNameInput, setSaveNameInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadSavesList();
    }
  }, [isOpen]);

  const loadSavesList = () => {
    if (!game || !game.saveManager) return;

    const allSaves = game.saveManager.getAllSaves();
    setSaves(allSaves);
  };

  const handleSave = (slotIndex) => {
    if (!game || !game.saveManager) return;

    const saveName =
      saveNameInput.trim() || `Save ${slotIndex + 1} - ${new Date().toLocaleString()}`;
    const success = game.saveManager.saveToSlot(slotIndex, saveName);

    if (success) {
      setSaveNameInput('');
      loadSavesList();
      alert(`Game saved to slot ${slotIndex + 1}!`);
    } else {
      alert('Failed to save game!');
    }
  };

  const handleLoad = (slotIndex) => {
    if (!game || !game.saveManager) return;

    const save = saves[slotIndex];
    if (!save) {
      alert('No save data in this slot!');
      return;
    }

    if (
      confirm(
        `Load save "${save.saveName}"?\n\nThis will overwrite your current game.`,
      )
    ) {
      const success = game.saveManager.loadFromSlot(slotIndex);

      if (success) {
        alert('Game loaded successfully!');
        onClose();
      } else {
        alert('Failed to load game!');
      }
    }
  };

  const handleDelete = (slotIndex) => {
    if (!game || !game.saveManager) return;

    const save = saves[slotIndex];
    if (!save) return;

    if (confirm(`Delete save "${save.saveName}"?`)) {
      const success = game.saveManager.deleteSlot(slotIndex);

      if (success) {
        loadSavesList();
        alert('Save deleted!');
      } else {
        alert('Failed to delete save!');
      }
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const formatGameTime = (time) => {
    const days = Math.floor(time / 12);
    const hours = Math.floor((time % 12) * 2);
    return `Day ${days}, ${hours}:00`;
  };

  if (!isOpen) return null;

  return (
    <div className="save-menu-overlay">
      <div className="save-menu">
        <div className="save-menu-header">
          <h2>Save / Load Game</h2>
          <button className="save-menu-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="save-menu-content">
          <div className="save-input-section">
            <input
              type="text"
              className="save-name-input"
              placeholder="Enter save name (optional)"
              value={saveNameInput}
              onChange={(e) => setSaveNameInput(e.target.value)}
              maxLength={50}
            />
          </div>

          <div className="save-slots">
            {saves.map((save, index) => (
              <div
                key={index}
                className={`save-slot ${save ? 'has-save' : 'empty'} ${selectedSlot === index ? 'selected' : ''}`}
                onClick={() => setSelectedSlot(index)}
              >
                <div className="save-slot-header">
                  <span className="save-slot-number">
                    Slot {index + 1}
                    {index === 0 && ' (Auto-Save)'}
                  </span>
                </div>

                {save ? (
                  <div className="save-slot-info">
                    <div className="save-name">{save.saveName}</div>
                    <div className="save-details">
                      <div className="save-stat">
                        💰 ${save.budget.toLocaleString()}
                      </div>
                      <div className="save-stat">👥 {save.population}</div>
                      <div className="save-stat">
                        🕐 {formatGameTime(save.time)}
                      </div>
                    </div>
                    <div className="save-timestamp">
                      {formatTimestamp(save.timestamp)}
                    </div>
                  </div>
                ) : (
                  <div className="save-slot-empty">Empty Slot</div>
                )}

                <div className="save-slot-actions">
                  <button
                    className="save-btn save-action"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSave(index);
                    }}
                  >
                    Save
                  </button>
                  {save && (
                    <>
                      <button
                        className="save-btn load-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoad(index);
                        }}
                      >
                        Load
                      </button>
                      <button
                        className="save-btn delete-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(index);
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="save-menu-footer">
          <div className="save-info">
            Auto-save occurs every 60 seconds to Slot 1
          </div>
        </div>
      </div>
    </div>
  );
};
