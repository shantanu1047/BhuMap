import { Icon } from './Icons';
import './Sidebar.css';

export function Sidebar({
  navItems,
  activeView,
  onSelectView,
  isOpen,
  onClose,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
        aria-label="Primary Navigation"
      >
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden="true">
            <Icon name="map" size={20} />
          </div>
          <div className="sidebar-brand-text">
            <span className="sidebar-brand-name">BhuMap</span>
            <span className="sidebar-brand-sub">Jharkhand Land GIS</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="sidebar-section-label">Management</p>
          <ul className="sidebar-list">
            {navItems.map((item) => {
              const isActive = item.id === activeView;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}
                    onClick={() => {
                      onSelectView(item.id);
                      onClose();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon name={item.iconName} size={18} />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-demo-card">
            <span className="sidebar-demo-pill">Demo Environment</span>
            <p className="sidebar-demo-text">
              Displaying synthetic Jharkhand cadastral records. Backend API not
              connected yet.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
