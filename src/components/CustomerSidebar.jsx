import { useMemo } from "react";
import {
  getChecklistProgress,
  getCustomerDeadlineCounts,
} from "../data/checklistTemplate";
import {
  CUSTOMER_STATUSES,
  PAYMENT_TYPES,
  PLATE_TYPES,
  STATUS_FILTERS,
} from "../data/models";

const STATUS_MAP = Object.fromEntries(
  CUSTOMER_STATUSES.map((item) => [item.value, item])
);

const PAYMENT_MAP = Object.fromEntries(
  PAYMENT_TYPES.map((item) => [item.value, item.label])
);

const PLATE_MAP = Object.fromEntries(
  PLATE_TYPES.map((item) => [item.value, item.value === "yellow" ? "Biển vàng" : "Biển trắng"])
);

function matchesStatusFilter(customer, filterValue) {
  if (filterValue === "all") {
    return true;
  }
  if (filterValue === "shared") {
    return Boolean(customer.accessRole && customer.accessRole !== "owner");
  }
  const group = STATUS_MAP[customer.status]?.group || "active";
  if (filterValue === "paused_dropped") {
    return group === "paused" || group === "dropped";
  }
  return group === filterValue;
}

function getStatusBadgeClass(statusValue) {
  const group = STATUS_MAP[statusValue]?.group || "active";
  return `badge badge-${group}`;
}

function CustomerSidebar({
  customers,
  selectedId,
  searchQuery,
  statusFilter,
  paymentFilter,
  onSelect,
  onSearchChange,
  onStatusFilterChange,
  onPaymentFilterChange,
  onCreateNew,
}) {
  const filterCounts = useMemo(() => {
    const counts = {};
    for (const filter of STATUS_FILTERS) {
      counts[filter.value] = customers.filter((customer) =>
        matchesStatusFilter(customer, filter.value)
      ).length;
    }
    return counts;
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return customers.filter((customer) => {
      if (!matchesStatusFilter(customer, statusFilter)) {
        return false;
      }
      if (paymentFilter !== "all" && customer.paymentType !== paymentFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = [
        customer.name,
        customer.phone,
        customer.model,
        customer.province,
        customer.bodyType,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [customers, searchQuery, statusFilter, paymentFilter]);

  return (
    <aside className="panel sidebar-panel">
      <div className="panel-header">
        <h2 className="panel-title">Khách hàng ({customers.length})</h2>
      </div>

      <button type="button" className="btn-primary" onClick={onCreateNew}>
        + Thêm khách hàng
      </button>

      <div className="sidebar-controls">
        <input
          type="search"
          className="search-input"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm tên, SĐT, dòng xe, tỉnh..."
        />

        <select
          className="filter-select"
          value={paymentFilter}
          onChange={(e) => onPaymentFilterChange(e.target.value)}
          aria-label="Lọc theo hình thức thanh toán"
        >
          <option value="all">Tất cả hình thức thanh toán</option>
          {PAYMENT_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <div className="filter-pills">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`filter-pill ${
                statusFilter === filter.value ? "active" : ""
              }`}
              onClick={() => onStatusFilterChange(filter.value)}
            >
              {filter.label} ({filterCounts[filter.value] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {filteredCustomers.length === 0 ? (
        <div className="empty-state">
          Không có khách hàng phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <ul className="customer-list">
          {filteredCustomers.map((customer) => {
            const progress = getChecklistProgress(customer);
            const deadlineCounts = getCustomerDeadlineCounts(customer);
            const statusLabel =
              STATUS_MAP[customer.status]?.label || customer.status;
            const paymentLabel =
              PAYMENT_MAP[customer.paymentType] || customer.paymentType;
            const plateLabel = PLATE_MAP[customer.plateType] || "";

            return (
              <li key={customer.id}>
                <button
                  type="button"
                  className={`customer-item ${
                    customer.id === selectedId ? "active" : ""
                  }`}
                  onClick={() => onSelect(customer.id)}
                >
                  <div className="customer-item-top">
                    <span className="customer-name">{customer.name}</span>
                    <span className={getStatusBadgeClass(customer.status)}>
                      {statusLabel}
                    </span>
                  </div>

                  <span className="customer-meta">
                    {customer.model}
                    {customer.bodyType ? ` · ${customer.bodyType}` : ""}
                  </span>
                  <span className="customer-meta">
                    {paymentLabel}
                    {plateLabel ? ` · ${plateLabel}` : ""}
                    {customer.phone ? ` · ${customer.phone}` : ""}
                  </span>

                  {(deadlineCounts.overdue > 0 ||
                    deadlineCounts.dueToday > 0 ||
                    (customer.accessRole && customer.accessRole !== "owner") ||
                    (customer.sharedWith?.length || 0) > 0) && (
                    <div className="sidebar-deadlines">
                      {customer.accessRole &&
                        customer.accessRole !== "owner" && (
                          <span className="share-tag share-tag-incoming">
                            Chia sẻ ·{" "}
                            {customer.accessRole === "edit"
                              ? "Được sửa"
                              : "Chỉ xem"}
                          </span>
                        )}
                      {(!customer.accessRole ||
                        customer.accessRole === "owner") &&
                        (customer.sharedWith?.length || 0) > 0 && (
                          <span className="share-tag share-tag-outgoing">
                            Đang chia sẻ ({customer.sharedWith.length})
                          </span>
                        )}
                      {deadlineCounts.overdue > 0 && (
                        <span className="deadline-tag deadline-overdue">
                          {deadlineCounts.overdue} quá hạn
                        </span>
                      )}
                      {deadlineCounts.dueToday > 0 && (
                        <span className="deadline-tag deadline-today">
                          {deadlineCounts.dueToday} hôm nay
                        </span>
                      )}
                    </div>
                  )}

                  <div className="progress-row">
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <span className="progress-text">
                      {progress.completed}/{progress.total} ({progress.percent}%)
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}

export default CustomerSidebar;
