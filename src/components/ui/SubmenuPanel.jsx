import React from 'react';
import { MenuItems } from '../../core/BuildingMenu.js';
import { BuildingConfig } from '../../ecs/components.js';

export const SubmenuPanel = ({
  selectedCategory,
  selectedSubmenu,
  onSubmenuToggle,
  onItemSelect,
  budget,
}) => {
  if (!selectedCategory) return null;

  const category = MenuItems[selectedCategory];
  if (!category || !category.items) return null;

  return (
    <div className="submenu-panel">
      <div className="submenu-header">{category.name}</div>

      <div className="submenu-items">
        {category.items.map((item) => {
          if (item.submenu) {
            // Expandable submenu
            const isExpanded = selectedSubmenu === item.id;

            return (
              <div key={item.id} className="submenu-section">
                <button
                  className={`submenu-header-button ${isExpanded ? 'expanded' : ''}`}
                  onClick={() => onSubmenuToggle(item.id)}
                >
                  <span className="submenu-arrow">
                    {isExpanded ? '▼' : '▶'}
                  </span>
                  <span className="submenu-name">{item.name}</span>
                </button>

                {isExpanded && (
                  <div className="submenu-subitems">
                    {item.submenu.map((subItem) => {
                      const config = BuildingConfig[subItem.id];
                      const name = subItem.name || config?.name || 'Unknown';
                      const cost =
                        subItem.cost !== undefined
                          ? subItem.cost
                          : config?.cost || 0;
                      const canAfford = budget >= cost;

                      return (
                        <button
                          key={subItem.id}
                          className={`submenu-item ${!canAfford ? 'disabled' : ''}`}
                          onClick={() => canAfford && onItemSelect(subItem)}
                          disabled={!canAfford}
                        >
                          <span className="item-name">{name}</span>
                          <span className="item-cost">
                            ${cost.toLocaleString()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          } else {
            // Regular item (no submenu)
            const config =
              item.cost !== undefined ? item : BuildingConfig[item.id];
            const name = item.name || config?.name || 'Unknown';
            const cost =
              item.cost !== undefined ? item.cost : config?.cost || 0;
            const canAfford = budget >= cost;

            return (
              <button
                key={item.id}
                className={`submenu-item ${!canAfford ? 'disabled' : ''}`}
                onClick={() => canAfford && onItemSelect(item)}
                disabled={!canAfford}
              >
                <span className="item-name">{name}</span>
                <span className="item-cost">${cost.toLocaleString()}</span>
              </button>
            );
          }
        })}
      </div>
    </div>
  );
};
