import { useRef, useState } from 'react';
import { Icon } from './Icons';
import './MapPreview.css';

const LAYER_MODES = ['Cadastral Grid', 'Boundary Overlay', 'Revenue Zones'];

export function MapPreview({
  parcels,
  selectedParcel,
  onSelectParcel,
  expanded = false,
}) {
  // Dedicated container ref reserved for future Leaflet map initialization:
  // e.g. const map = L.map(leafletContainerRef.current).setView([23.61, 85.27], 7)
  const leafletContainerRef = useRef(null);
  const [activeLayer, setActiveLayer] = useState(LAYER_MODES[0]);
  const [zoomLevel, setZoomLevel] = useState(7);

  const activeParcel = selectedParcel || parcels[0] || null;

  return (
    <section
      className={`map-card ${expanded ? 'map-card--expanded' : ''}`}
      aria-labelledby="map-preview-heading"
    >
      <div className="map-header">
        <div>
          <div className="map-title-row">
            <h2 id="map-preview-heading" className="map-title">
              GIS Map Preview
            </h2>
            <span className="map-ready-badge">Leaflet Ready</span>
          </div>
          <p className="map-subtitle">
            Jharkhand Spatial Viewport (Placeholder for future Leaflet tile &amp;
            GeoJSON layers)
          </p>
        </div>

        <div className="map-layer-controls" role="group" aria-label="Map layer mode">
          <Icon name="layers" size={15} className="map-layer-icon" />
          {LAYER_MODES.map((layer) => (
            <button
              key={layer}
              type="button"
              className={`map-layer-btn ${activeLayer === layer ? 'map-layer-btn--active' : ''}`}
              onClick={() => setActiveLayer(layer)}
            >
              {layer}
            </button>
          ))}
        </div>
      </div>

      {/* Reserved mount node for future Leaflet instance */}
      <div
        ref={leafletContainerRef}
        id="bhumap-leaflet-placeholder"
        data-leaflet-target="true"
        className="map-canvas"
      >
        <div className="map-grid-overlay" aria-hidden="true" />

        {/* Stylized Jharkhand Boundary Polygon Placeholder */}
        <svg
          className="map-state-outline"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon
            points="16,28 38,16 66,12 88,22 86,44 76,62 72,86 52,82 32,72 18,56"
            className="map-state-polygon"
          />
          <polygon
            points="43,48 55,46 57,58 45,60"
            className="map-parcel-highlight"
          />
        </svg>

        {/* Interactive Synthetic Parcel Pins */}
        {parcels.map((parcel) => {
          const isSelected = activeParcel && activeParcel.id === parcel.id;
          return (
            <button
              key={parcel.id}
              type="button"
              className={`map-pin ${isSelected ? 'map-pin--selected' : ''}`}
              style={{
                left: `${parcel.mapPosition.x}%`,
                top: `${parcel.mapPosition.y}%`,
              }}
              onClick={() => onSelectParcel(parcel)}
              title={`${parcel.district} • ${parcel.mauza} (Plot ${parcel.plotNo})`}
              aria-label={`Select parcel ${parcel.id} in ${parcel.district}`}
            >
              <span className="map-pin-dot" />
              <span className="map-pin-label">{parcel.district}</span>
            </button>
          );
        })}

        {/* Mock Leaflet Zoom & Compass Controls */}
        <div className="map-controls-stack">
          <div className="map-zoom-group" aria-label="Map zoom preview controls">
            <button
              type="button"
              className="map-zoom-btn"
              onClick={() => setZoomLevel((z) => Math.min(18, z + 1))}
              aria-label="Zoom in preview"
            >
              +
            </button>
            <button
              type="button"
              className="map-zoom-btn"
              onClick={() => setZoomLevel((z) => Math.max(5, z - 1))}
              aria-label="Zoom out preview"
            >
              −
            </button>
          </div>
          <div className="map-compass-chip" title="North Orientation">
            <Icon name="compass" size={15} />
            <span>N</span>
          </div>
        </div>

        {/* Bottom Telemetry Overlay */}
        <div className="map-telemetry-bar">
          <span>Layer: {activeLayer}</span>
          <span>Zoom: {zoomLevel}x</span>
          <span>CRS: EPSG:4326</span>
        </div>
      </div>

      {/* Selected Parcel Spatial Readout */}
      {activeParcel ? (
        <div className="map-parcel-summary">
          <div className="map-summary-main">
            <span className="map-summary-kicker">Selected Parcel (Demo)</span>
            <strong className="map-summary-title">
              {activeParcel.id} — {activeParcel.mauza}, {activeParcel.district}
            </strong>
            <span className="map-summary-meta">
              Khata {activeParcel.khataNo} • Plot {activeParcel.plotNo} •{' '}
              {activeParcel.areaAcres.toFixed(2)} Acres
            </span>
          </div>
          <div className="map-summary-coords">
            <span>Lat: {activeParcel.coordinates.lat.toFixed(4)}° N</span>
            <span>Lng: {activeParcel.coordinates.lng.toFixed(4)}° E</span>
          </div>
        </div>
      ) : (
        <div className="map-parcel-summary">
          <span className="map-summary-meta">
            No parcels match the current filter.
          </span>
        </div>
      )}
    </section>
  );
}
