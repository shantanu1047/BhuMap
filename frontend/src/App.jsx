import { useMemo, useState } from 'react';
import { LandRecordsTable } from './components/LandRecordsTable';
import { MapPreview } from './components/MapPreview';
import { Sidebar } from './components/Sidebar';
import { StatCard } from './components/StatCard';
import { TopNav } from './components/TopNav';
import {
  DEMO_BANNER_INFO,
  DEMO_DOCUMENTS,
  NAVIGATION_ITEMS,
} from './data/demoLandData';
import { DASHBOARD_STATS, PARCEL_RECORDS } from './data/parcelDataset';
import './App.css';

function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedParcelId, setSelectedParcelId] = useState(
    PARCEL_RECORDS[0]?.id || null,
  );
  const [selectionTick, setSelectionTick] = useState(0);
  const [showDemoNotice, setShowDemoNotice] = useState(true);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return PARCEL_RECORDS.filter((record) => {
      const matchesStatus =
        statusFilter === 'All' || record.status === statusFilter;

      if (!matchesStatus) return false;
      if (!normalizedQuery) return true;

      const searchableText = [
        record.id,
        record.district,
        record.circle,
        record.mauza,
        record.khataNo,
        record.plotNo,
        record.ownerName,
        record.landType,
      ]
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedQuery);
    });
  }, [searchQuery, statusFilter]);

  const selectedParcel = useMemo(() => {
    return (
      filteredRecords.find((item) => item.id === selectedParcelId) ||
      filteredRecords[0] ||
      null
    );
  }, [filteredRecords, selectedParcelId]);

  const handleSelectParcel = (parcelOrId, focusMap = true) => {
    const id = typeof parcelOrId === 'string' ? parcelOrId : parcelOrId?.id;
    if (!id) return;
    setSelectedParcelId(id);
    if (focusMap) {
      setSelectionTick((tick) => tick + 1);
    }
  };

  const currentNavItem =
    NAVIGATION_ITEMS.find((item) => item.id === activeView) ||
    NAVIGATION_ITEMS[0];

  return (
    <div className="app-shell">
      <Sidebar
        navItems={NAVIGATION_ITEMS}
        activeView={activeView}
        onSelectView={setActiveView}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="app-main">
        <TopNav
          title={currentNavItem.label}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        <main className="app-content">
          {showDemoNotice && (
            <div className="demo-banner" role="status">
              <div className="demo-banner-left">
                <span className="demo-banner-badge">
                  {DEMO_BANNER_INFO.label}
                </span>
                <span className="demo-banner-text">
                  {DEMO_BANNER_INFO.scope} — Last updated:{' '}
                  {DEMO_BANNER_INFO.lastSynced}
                </span>
              </div>
              <span className="demo-banner-count">
                Showing {filteredRecords.length.toLocaleString('en-IN')} of{' '}
                {PARCEL_RECORDS.length.toLocaleString('en-IN')} demo parcels
              </span>
            </div>
          )}

          {activeView === 'dashboard' && (
            <>
              <section
                className="stats-grid"
                aria-label="Jharkhand Land Registry Key Metrics"
              >
                {DASHBOARD_STATS.map((stat) => (
                  <StatCard
                    key={stat.id}
                    title={stat.title}
                    value={stat.value}
                    subtitle={stat.subtitle}
                    trend={stat.trend}
                    trendType={stat.trendType}
                    iconName={stat.iconName}
                    accentTone={stat.accentTone}
                  />
                ))}
              </section>

              <section className="dashboard-workspace">
                <LandRecordsTable
                  records={filteredRecords}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  selectedParcelId={selectedParcel?.id}
                  onSelectParcel={(parcel) => handleSelectParcel(parcel, true)}
                  pageSize={8}
                />

                <MapPreview
                  parcels={filteredRecords}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  selectedParcel={selectedParcel}
                  onSelectParcel={handleSelectParcel}
                  selectionTick={selectionTick}
                  onOpenFullMap={() => setActiveView('map-explorer')}
                />
              </section>
            </>
          )}

          {activeView === 'parcels' && (
            <LandRecordsTable
              title="All Land Parcels (1,000 Synthetic Demo Records)"
              records={filteredRecords}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              selectedParcelId={selectedParcel?.id}
              onSelectParcel={(parcel) => handleSelectParcel(parcel, true)}
              pageSize={15}
            />
          )}

          {activeView === 'map-explorer' && (
            <MapPreview
              parcels={filteredRecords}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              selectedParcel={selectedParcel}
              onSelectParcel={handleSelectParcel}
              selectionTick={selectionTick}
              expanded
            />
          )}

          {activeView === 'documents' && (
            <section className="panel-card" aria-labelledby="documents-heading">
              <div className="panel-header">
                <h2 id="documents-heading">Land Registry Documents</h2>
                <p>
                  Synthetic RoR, Khatiyan, and GIS survey attachment previews
                  for Khunti demo parcels.
                </p>
              </div>
              <div className="documents-list">
                {DEMO_DOCUMENTS.map((doc) => (
                  <article key={doc.id} className="document-item">
                    <div>
                      <span className="document-id">{doc.id}</span>
                      <h3 className="document-title">{doc.title}</h3>
                      <p className="document-meta">
                        Parcel: {doc.parcelId} • {doc.type} • {doc.verifiedBy}
                      </p>
                    </div>
                    <span className="document-date">{doc.date}</span>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeView === 'settings' && (
            <section className="panel-card" aria-labelledby="settings-heading">
              <div className="panel-header">
                <h2 id="settings-heading">Workspace Settings</h2>
                <p>
                  Frontend prototype configuration for BhuMap Jharkhand.
                </p>
              </div>
              <div className="settings-list">
                <label className="setting-row">
                  <div>
                    <strong>Show Synthetic Demo Data Banner</strong>
                    <p>
                      Displays a status banner confirming all records are
                      simulated until backend APIs are integrated.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showDemoNotice}
                    onChange={(event) => setShowDemoNotice(event.target.checked)}
                  />
                </label>

                <div className="setting-row">
                  <div>
                    <strong>Map Coordinate Reference System</strong>
                    <p>Default spatial projection for Leaflet &amp; GeoJSON.</p>
                  </div>
                  <span className="setting-chip">EPSG:4326 (WGS 84)</span>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
