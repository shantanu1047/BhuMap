import rawSampleParcels from '../../../data/sample_parcels.geojson?raw';

/**
 * Single shared source of truth parsed once from `data/sample_parcels.geojson`.
 * All parcel records are illustrative synthetic demo data around Khunti, Jharkhand.
 */
export const PARCEL_GEOJSON = JSON.parse(rawSampleParcels);

export const KHUNTI_CENTER = PARCEL_GEOJSON.metadata?.center || [23.0715, 85.2785];
export const KHUNTI_DEFAULT_ZOOM = 14;

export const PARCEL_RECORDS = PARCEL_GEOJSON.features.map((feature) => {
  const props = feature.properties;
  return {
    id: props.parcelId,
    district: props.district,
    circle: props.anchal,
    mauza: props.mauza,
    khataNo: props.khataNo,
    plotNo: props.plotNo,
    ownerName: props.ownerName,
    landType: props.landUse,
    areaAcres: props.areaAcres,
    status: props.status,
    updatedAt: props.updatedAt,
    centroid: props.centroid,
    feature,
  };
});

const verifiedCount = PARCEL_RECORDS.filter(
  (parcel) => parcel.status === 'Verified',
).length;
const pendingCount = PARCEL_RECORDS.length - verifiedCount;
const totalAreaAcres = PARCEL_RECORDS.reduce(
  (sum, parcel) => sum + parcel.areaAcres,
  0,
);
const uniqueAnchals = new Set(PARCEL_RECORDS.map((parcel) => parcel.circle)).size;
const uniqueMauzas = new Set(PARCEL_RECORDS.map((parcel) => parcel.mauza)).size;

export const DASHBOARD_STATS = [
  {
    id: 'total-parcels',
    title: 'Total Parcels',
    value: PARCEL_RECORDS.length.toLocaleString('en-IN'),
    subtitle: 'Synthetic Khunti GeoJSON plots',
    trend: `${verifiedCount.toLocaleString('en-IN')} verified`,
    trendType: 'positive',
    iconName: 'parcels',
    accentTone: 'blue',
  },
  {
    id: 'total-area',
    title: 'Total Area',
    value: `${totalAreaAcres.toLocaleString('en-IN', { maximumFractionDigits: 1 })} Acres`,
    subtitle: 'Illustrative mapped area (Demo)',
    trend: `${uniqueMauzas} Mauzas covered`,
    trendType: 'neutral',
    iconName: 'area',
    accentTone: 'indigo',
  },
  {
    id: 'districts-covered',
    title: 'Districts Covered',
    value: '1 / 24 (Khunti)',
    subtitle: `${uniqueAnchals} Anchals active in pilot`,
    trend: 'Jharkhand Pilot Focus',
    trendType: 'positive',
    iconName: 'district',
    accentTone: 'teal',
  },
  {
    id: 'pending-verification',
    title: 'Pending Verification',
    value: pendingCount.toLocaleString('en-IN'),
    subtitle: 'Awaiting Circle Officer review',
    trend: `${Math.round((pendingCount / PARCEL_RECORDS.length) * 100)}% of demo dataset`,
    trendType: 'attention',
    iconName: 'pending',
    accentTone: 'amber',
  },
];
