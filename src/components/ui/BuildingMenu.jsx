import React from 'react';
import { MenuItems } from '../../core/BuildingMenu.js';

export const BuildingMenu = ({
  selectedCategory,
  onCategorySelect,
  hoveredCategory,
  onCategoryHover,
}) => {
  return (
    <div className="building-menu">
      {Object.entries(MenuItems).map(([key, category]) => {
        const isSelected = selectedCategory === key;
        const isHovered = hoveredCategory === key;

        return (
          <button
            key={key}
            className={`menu-button ${isSelected ? 'selected' : ''} ${isHovered ? 'hovered' : ''}`}
            onClick={() => onCategorySelect(key)}
            onMouseEnter={() => onCategoryHover(key)}
            onMouseLeave={() => onCategoryHover(null)}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
};
