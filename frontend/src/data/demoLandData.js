/**
 * UI Navigation & Placeholder Document Metadata (Synthetic Demo Only)
 * -------------------------------------------------------------------
 * Parcel records and dashboard statistics are loaded from `data/sample_parcels.geojson`
 * via `src/data/parcelDataset.js` so there is no duplication of parcel data.
 */

export const DEMO_BANNER_INFO = {
  label: 'Synthetic Demo Data',
  scope: 'Khunti District Pilot (1,000 Illustrative Parcels — Not Official Records)',
  lastSynced: '05 Dec 2026, 20:40 IST (Simulated)',
};

export const NAVIGATION_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', iconName: 'dashboard' },
  { id: 'parcels', label: 'Land Parcels', iconName: 'parcels' },
  { id: 'map-explorer', label: 'Map Explorer', iconName: 'map' },
  { id: 'documents', label: 'Documents', iconName: 'documents' },
  { id: 'settings', label: 'Settings', iconName: 'settings' },
];

export const DEMO_DOCUMENTS = [
  {
    id: 'DOC-KHU-901',
    title: 'Khatiyan Sample — Khunti Khas (Synthetic Demo)',
    parcelId: 'JH-KHU-DEMO-0001',
    type: 'RoR / Khatiyan PDF (Demo)',
    verifiedBy: 'Circle Office, Khunti (Demo)',
    date: '05 Dec 2026',
  },
  {
    id: 'DOC-KHU-902',
    title: 'Illustrative GeoJSON Survey Sheet — Torpa Cluster',
    parcelId: 'JH-KHU-DEMO-0002',
    type: 'GIS Survey Sheet (Demo)',
    verifiedBy: 'Pending Verification (Demo)',
    date: '05 Dec 2026',
  },
  {
    id: 'DOC-KHU-903',
    title: 'Mutation Reference Preview — Karra Anchal',
    parcelId: 'JH-KHU-DEMO-0003',
    type: 'Mutation Order (Demo)',
    verifiedBy: 'Circle Office, Karra (Demo)',
    date: '04 Dec 2026',
  },
];
