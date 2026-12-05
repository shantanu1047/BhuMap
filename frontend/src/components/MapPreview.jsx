import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GeoJSON,
  MapContainer,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { KHUNTI_CENTER, KHUNTI_DEFAULT_ZOOM } from '../data/parcelDataset';
import { Icon } from './Icons';
import './MapPreview.css';

const BASEMAPS = {
  satellite: {
    id: 'satellite',
    label: 'Satellite View',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    badge: 'Esri Satellite • Demo',
  },
  street: {
    id: 'street',
    label: 'Street Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    badge: 'OpenStreetMap • Demo',
  },
};

const MAP_FILTERS = ['All', 'Verified', 'Pending'];

function getPolygonStyle(feature, selectedParcelId) {
  const { parcelId, status } = feature.properties;
  const isVerified = status === 'Verified';
  const isSelected = parcelId === selectedParcelId;

  return {
    color: isSelected ? '#fef08a' : isVerified ? '#22c55e' : '#f97316',
    fillColor: isVerified ? '#22c55e' : '#f97316',
    weight: isSelected ? 3.5 : 1.4,
    opacity: 0.96,
    fillOpacity: isSelected ? 0.38 : 0.18,
  };
}

function createPopupElement(props) {
  const container = document.createElement('div');
  container.className = 'parcel-popup';

  const tag = document.createElement('span');
  tag.className = 'parcel-popup-demo-tag';
  tag.textContent = 'Synthetic Demo Parcel • Not Official';
  container.appendChild(tag);

  const title = document.createElement('div');
  title.className = 'parcel-popup-title';
  title.textContent = props.parcelId;
  container.appendChild(title);

  const details = document.createElement('dl');
  details.className = 'parcel-popup-details';

  const rows = [
    ['Owner (Synthetic)', props.ownerName],
    ['Area', `${Number(props.areaAcres).toFixed(2)} Acres`],
    ['Land Use', props.landUse],
    [
      'Location',
      `${props.mauza}, ${props.anchal} (Khata ${props.khataNo}, Plot ${props.plotNo})`,
    ],
  ];

  rows.forEach(([label, value]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    row.appendChild(dt);
    row.appendChild(dd);
    details.appendChild(row);
  });

  const statusRow = document.createElement('div');
  const statusDt = document.createElement('dt');
  statusDt.textContent = 'Status';
  const statusDd = document.createElement('dd');
  const badge = document.createElement('span');
  badge.className = `parcel-popup-status ${
    props.status === 'Verified'
      ? 'parcel-popup-status--verified'
      : 'parcel-popup-status--pending'
  }`;
  badge.textContent = props.status;
  statusDd.appendChild(badge);
  statusRow.appendChild(statusDt);
  statusRow.appendChild(statusDd);
  details.appendChild(statusRow);

  container.appendChild(details);
  return container;
}

function MapViewportController({
  expanded,
  resetToken,
  selectedParcel,
  selectionTick,
}) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [expanded, map]);

  useEffect(() => {
    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [map]);

  useEffect(() => {
    if (resetToken > 0) {
      map.setView(KHUNTI_CENTER, KHUNTI_DEFAULT_ZOOM, { animate: true });
    }
  }, [resetToken, map]);

  // Fly to parcel when explicitly triggered from the table/selection
  useEffect(() => {
    if (selectionTick > 0 && selectedParcel?.centroid) {
      map.setView(selectedParcel.centroid, Math.max(map.getZoom(), 16), {
        animate: true,
      });
    }
  }, [selectionTick, selectedParcel, map]);

  return null;
}

export function MapPreview({
  parcels,
  statusFilter,
  onStatusFilterChange,
  selectedParcel,
  onSelectParcel,
  selectionTick = 0,
  expanded = false,
  onOpenFullMap,
}) {
  const [basemapMode, setBasemapMode] = useState('satellite');
  const [resetToken, setResetToken] = useState(0);

  const geoJsonLayerRef = useRef(null);
  const selectedIdRef = useRef(selectedParcel?.id || null);
  const onSelectParcelRef = useRef(onSelectParcel);

  useEffect(() => {
    selectedIdRef.current = selectedParcel?.id || null;
  }, [selectedParcel]);

  useEffect(() => {
    onSelectParcelRef.current = onSelectParcel;
  }, [onSelectParcel]);

  // Re-style Canvas GeoJSON features smoothly when selection changes without remounting 1,000 polygons
  useEffect(() => {
    if (geoJsonLayerRef.current) {
      geoJsonLayerRef.current.setStyle((feature) =>
        getPolygonStyle(feature, selectedParcel?.id),
      );
      geoJsonLayerRef.current.eachLayer((layer) => {
        if (layer.feature?.properties?.parcelId === selectedParcel?.id) {
          layer.bringToFront();
        }
      });
    }
  }, [selectedParcel]);

  const filteredGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection',
      features: parcels.map((parcel) => parcel.feature),
    };
  }, [parcels]);

  const geoJsonKey = useMemo(() => {
    const firstId = parcels[0]?.id ?? 'none';
    const lastId = parcels[parcels.length - 1]?.id ?? 'none';
    return `${statusFilter}:${parcels.length}:${firstId}:${lastId}`;
  }, [statusFilter, parcels]);

  const activeBasemap = BASEMAPS[basemapMode];

  return (
    <section
      className={`map-card ${expanded ? 'map-card--expanded' : ''}`}
      aria-labelledby="map-preview-heading"
    >
      <div className="map-header">
        <div className="map-header-top">
          <div>
            <div className="map-title-row">
              <h2 id="map-preview-heading" className="map-title">
                {expanded
                  ? 'Interactive GIS Map — Khunti, Jharkhand'
                  : 'GIS Map Preview — Khunti'}
              </h2>
              <span className="map-ready-badge">{activeBasemap.badge}</span>
            </div>
            <p className="map-subtitle">
              Displaying {parcels.length.toLocaleString('en-IN')} illustrative
              synthetic parcels over Khunti (not official cadastral boundaries).
            </p>
          </div>

          <div className="map-header-actions">
            <button
              type="button"
              className="map-reset-btn"
              onClick={() => setResetToken((token) => token + 1)}
              title="Re-center map on Khunti, Jharkhand"
            >
              <Icon name="compass" size={14} />
              <span>Reset View</span>
            </button>

            {!expanded && onOpenFullMap && (
              <button
                type="button"
                className="map-full-btn"
                onClick={onOpenFullMap}
              >
                <Icon name="expand" size={14} />
                <span>View Full Map</span>
              </button>
            )}
          </div>
        </div>

        <div className="map-toolbar">
          <div className="map-controls-row">
            <div
              className="map-basemap-switch"
              role="group"
              aria-label="Basemap layer switcher"
            >
              {Object.values(BASEMAPS).map((layer) => (
                <button
                  key={layer.id}
                  type="button"
                  className={`map-layer-btn ${
                    basemapMode === layer.id ? 'map-layer-btn--active' : ''
                  }`}
                  onClick={() => setBasemapMode(layer.id)}
                >
                  {layer.label}
                </button>
              ))}
            </div>

            <div
              className="map-layer-controls"
              role="group"
              aria-label="Filter map parcels by status"
            >
              <Icon name="layers" size={15} className="map-layer-icon" />
              {MAP_FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  className={`map-layer-btn ${
                    statusFilter === filter ? 'map-layer-btn--active' : ''
                  }`}
                  onClick={() => onStatusFilterChange(filter)}
                >
                  {filter === 'All' ? 'All Parcels' : filter}
                </button>
              ))}
            </div>
          </div>

          <div className="map-legend" aria-label="Parcel status color legend">
            <span className="map-legend-item">
              <span className="map-legend-swatch map-legend-swatch--verified" />
              Verified
            </span>
            <span className="map-legend-item">
              <span className="map-legend-swatch map-legend-swatch--pending" />
              Pending
            </span>
          </div>
        </div>
      </div>

      <div className="map-canvas">
        <MapContainer
          center={KHUNTI_CENTER}
          zoom={KHUNTI_DEFAULT_ZOOM}
          zoomControl={false}
          preferCanvas
          scrollWheelZoom
          className="leaflet-map-instance"
        >
          <TileLayer
            key={activeBasemap.id}
            attribution={activeBasemap.attribution}
            url={activeBasemap.url}
            maxZoom={19}
          />
          <ZoomControl position="topright" />
          <MapViewportController
            expanded={expanded}
            resetToken={resetToken}
            selectedParcel={selectedParcel}
            selectionTick={selectionTick}
          />

          <GeoJSON
            key={geoJsonKey}
            ref={geoJsonLayerRef}
            data={filteredGeoJson}
            style={(feature) => getPolygonStyle(feature, selectedIdRef.current)}
            onEachFeature={(feature, layer) => {
              layer.bindPopup(() => createPopupElement(feature.properties), {
                maxWidth: 290,
              });
              layer.on('click', () => {
                onSelectParcelRef.current?.(feature.properties.parcelId, false);
              });
            }}
          />
        </MapContainer>
      </div>

      <div className="map-parcel-summary">
        {selectedParcel ? (
          <>
            <div className="map-summary-main">
              <span className="map-summary-kicker">
                Selected Parcel (Synthetic Demo Data — Not Official)
              </span>
              <strong className="map-summary-title">
                {selectedParcel.id} — {selectedParcel.mauza},{' '}
                {selectedParcel.circle}
              </strong>
              <span className="map-summary-meta">
                {selectedParcel.ownerName} •{' '}
                {selectedParcel.areaAcres.toFixed(2)} Acres •{' '}
                {selectedParcel.landType} • {selectedParcel.status}
              </span>
            </div>
            <div className="map-summary-coords">
              <span>Lat: {selectedParcel.centroid[0].toFixed(4)}° N</span>
              <span>Lng: {selectedParcel.centroid[1].toFixed(4)}° E</span>
            </div>
          </>
        ) : (
          <span className="map-summary-meta">
            No synthetic parcels match the active search or status filter.
          </span>
        )}
      </div>
    </section>
  );
}
