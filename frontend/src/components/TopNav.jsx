import { Icon } from './Icons';
import './TopNav.css';

export function TopNav({
  title,
  searchQuery,
  onSearchChange,
  onOpenSidebar,
}) {
  return (
    <header className="topnav">
      <div className="topnav-left">
        <button
          type="button"
          className="topnav-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <Icon name="menu" size={20} />
        </button>

        <div className="topnav-title-group">
          <h1 className="topnav-title">{title}</h1>
          <span className="topnav-subtitle">
            Government of Jharkhand • Digital Cadastral Overview (Demo)
          </span>
        </div>
      </div>

      <div className="topnav-right">
        <div className="topnav-search">
          <Icon name="search" size={16} className="topnav-search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search Parcel ID, Mauza, District, Khata..."
            aria-label="Search land records"
            className="topnav-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="topnav-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="topnav-profile" title="Synthetic Demo Officer Profile">
          <div className="topnav-avatar" aria-hidden="true">
            CO
          </div>
          <div className="topnav-profile-info">
            <span className="topnav-profile-name">Circle Officer</span>
            <span className="topnav-profile-role">Ranchi Pilot (Demo)</span>
          </div>
        </div>
      </div>
    </header>
  );
}
