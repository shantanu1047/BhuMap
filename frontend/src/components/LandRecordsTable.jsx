import './LandRecordsTable.css';

const STATUS_CLASS_MAP = {
  Verified: 'status-badge--verified',
  'Pending Verification': 'status-badge--pending',
  'Discrepancy Flagged': 'status-badge--flagged',
  'Under Review': 'status-badge--review',
};

const FILTER_OPTIONS = [
  'All',
  'Verified',
  'Pending Verification',
  'Discrepancy Flagged',
];

export function LandRecordsTable({
  records,
  statusFilter,
  onStatusFilterChange,
  selectedParcelId,
  onSelectParcel,
  title = 'Recent Land Records',
}) {
  return (
    <section className="records-card" aria-labelledby="records-table-heading">
      <div className="records-header">
        <div>
          <h2 id="records-table-heading" className="records-title">
            {title}
          </h2>
          <p className="records-subtitle">
            Click any parcel row to inspect its location in the Map Preview
            (Synthetic Demo Data)
          </p>
        </div>

        <div className="records-filters" role="group" aria-label="Filter by verification status">
          {FILTER_OPTIONS.map((status) => {
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                className={`filter-pill ${isActive ? 'filter-pill--active' : ''}`}
                onClick={() => onStatusFilterChange(status)}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      <div className="records-table-wrapper">
        <table className="records-table">
          <thead>
            <tr>
              <th>Parcel ID</th>
              <th>District / Anchal</th>
              <th>Mauza &amp; Khata / Plot</th>
              <th>Owner (Rayat)</th>
              <th>Area (Acres)</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan="7" className="records-empty">
                  No matching synthetic land records found. Try clearing your
                  search or changing the status filter.
                </td>
              </tr>
            ) : (
              records.map((record) => {
                const isSelected = record.id === selectedParcelId;
                const badgeClass =
                  STATUS_CLASS_MAP[record.status] || 'status-badge--review';

                return (
                  <tr
                    key={record.id}
                    className={`records-row ${isSelected ? 'records-row--selected' : ''}`}
                    onClick={() => onSelectParcel(record)}
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelectParcel(record);
                      }
                    }}
                    aria-selected={isSelected}
                  >
                    <td className="records-id-cell">
                      <span className="parcel-id-code">{record.id}</span>
                      <span className="parcel-type-text">{record.landType}</span>
                    </td>
                    <td>
                      <div className="cell-primary">{record.district}</div>
                      <div className="cell-secondary">Anchal: {record.circle}</div>
                    </td>
                    <td>
                      <div className="cell-primary">{record.mauza}</div>
                      <div className="cell-secondary">
                        Khata {record.khataNo} • Plot {record.plotNo}
                      </div>
                    </td>
                    <td>
                      <div className="cell-primary">{record.ownerName}</div>
                    </td>
                    <td className="records-area-cell">
                      {record.areaAcres.toFixed(2)} ac
                    </td>
                    <td>
                      <span className={`status-badge ${badgeClass}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="cell-secondary">{record.updatedAt}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
