import { useMemo, useState } from 'react';
import './LandRecordsTable.css';

const STATUS_CLASS_MAP = {
  Verified: 'status-badge--verified',
  Pending: 'status-badge--pending',
};

const FILTER_OPTIONS = ['All', 'Verified', 'Pending'];

export function LandRecordsTable({
  records,
  statusFilter,
  onStatusFilterChange,
  selectedParcelId,
  onSelectParcel,
  title = 'Recent Land Records',
  pageSize = 8,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRecords = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return records.slice(startIndex, startIndex + pageSize);
  }, [records, safePage, pageSize]);

  const startItem = records.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, records.length);

  return (
    <section className="records-card" aria-labelledby="records-table-heading">
      <div className="records-header">
        <div>
          <h2 id="records-table-heading" className="records-title">
            {title}
          </h2>
          <p className="records-subtitle">
            Click any parcel row to highlight and focus it on the GIS map
            (Synthetic Demo Data — Not Official)
          </p>
        </div>

        <div
          className="records-filters"
          role="group"
          aria-label="Filter by verification status"
        >
          {FILTER_OPTIONS.map((status) => {
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                className={`filter-pill ${isActive ? 'filter-pill--active' : ''}`}
                onClick={() => {
                  setCurrentPage(1);
                  onStatusFilterChange(status);
                }}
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
              <th>Owner (Synthetic)</th>
              <th>Area (Acres)</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan="7" className="records-empty">
                  No matching synthetic land records found. Try clearing your
                  search or changing the status filter.
                </td>
              </tr>
            ) : (
              paginatedRecords.map((record) => {
                const isSelected = record.id === selectedParcelId;
                const badgeClass =
                  STATUS_CLASS_MAP[record.status] || 'status-badge--pending';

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

      <div className="records-pagination">
        <span className="records-pagination-info">
          Showing {startItem}–{endItem} of{' '}
          {records.length.toLocaleString('en-IN')} synthetic parcels
        </span>

        <div className="records-pagination-controls">
          <button
            type="button"
            className="pagination-btn"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span className="pagination-page-label">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            className="pagination-btn"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
