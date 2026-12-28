import { useEffect, useState } from "react";
import {
  getChecklistProgress,
  getDeadlineState,
  getTodayDateString,
  getVisibleStagesForCustomer,
} from "../data/checklistTemplate";
import {
  CUSTOMER_STATUSES,
  OWNER_TYPES,
  PAYMENT_TYPES,
  PLATE_TYPES,
} from "../data/models";
import {
  copyTextToClipboard,
  formatProgressSummary,
  formatQuoteSummary,
} from "../utils/clipboard";

const OWNER_MAP = Object.fromEntries(
  OWNER_TYPES.map((item) => [item.value, item.label])
);
const PAYMENT_MAP = Object.fromEntries(
  PAYMENT_TYPES.map((item) => [item.value, item.label])
);
const PLATE_MAP = Object.fromEntries(
  PLATE_TYPES.map((item) => [item.value, item.label])
);

const FOLLOW_UP_STEPS = [
  { key: "step1", label: "Lần 1" },
  { key: "step2", label: "Lần 2" },
  { key: "step3", label: "Lần 3" },
  { key: "step4", label: "Lần 4" },
];

function CustomerDetailPanel({
  customer,
  defaultHideCompleted = false,
  defaultCollapseLogs = false,
  onEditCustomer,
  onDeleteCustomer,
  onShareCustomer,
  onOpenQuoteCalculator,
  onStatusChange,
  onFollowUpChange,
  onTaskChange,
  onNotify,
}) {
  const [hideCompleted, setHideCompleted] = useState(defaultHideCompleted);
  const [collapsedStages, setCollapsedStages] = useState({});
  const [logsExpanded, setLogsExpanded] = useState(!defaultCollapseLogs);
  const [copiedType, setCopiedType] = useState(null);

  useEffect(() => {
    setHideCompleted(defaultHideCompleted);
  }, [defaultHideCompleted]);

  useEffect(() => {
    setLogsExpanded(!defaultCollapseLogs);
  }, [defaultCollapseLogs]);

  if (!customer) {
    return (
      <section className="panel">
        <div className="empty-state">
          Chưa có khách hàng nào được chọn. Hãy bấm "+ Thêm khách hàng" hoặc
          nhập dữ liệu từ file JSON.
        </div>
      </section>
    );
  }

  const visibleStages = getVisibleStagesForCustomer(customer);
  const progress = getChecklistProgress(customer);
  const today = getTodayDateString();
  const tasks = customer.tasks || {};
  const isOwner = !customer.accessRole || customer.accessRole === "owner";
  const canEdit = isOwner || customer.accessRole === "edit";
  const sharedCount = customer.sharedWith?.length || 0;

  function toggleStageCollapse(stageId) {
    setCollapsedStages((prev) => ({
      ...prev,
      [stageId]: !prev[stageId],
    }));
  }

  async function handleCopy(type) {
    const content =
      type === "quote"
        ? formatQuoteSummary(customer)
        : formatProgressSummary(customer);
    try {
      await copyTextToClipboard(content);
      setCopiedType(type);
      onNotify?.({
        type: "success",
        text:
          type === "quote"
            ? "Đã copy mẫu báo giá Zalo vào bộ nhớ tạm."
            : "Đã copy tóm tắt tiến độ hồ sơ vào bộ nhớ tạm.",
      });
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      onNotify?.({
        type: "error",
        text: "Trình duyệt không cho phép copy tự động.",
      });
    }
  }

  return (
    <section className="panel detail-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            {customer.name} · {customer.model}
          </h2>
          <p className="panel-subtitle">
            Tiến độ hồ sơ: {progress.completed}/{progress.total} đầu việc (
            {progress.percent}%)
          </p>
        </div>

        <div className="inline-actions">
          <select
            className="status-select"
            value={customer.status}
            onChange={(e) => onStatusChange(e.target.value)}
            disabled={!canEdit}
            aria-label="Cập nhật tình trạng khách hàng"
          >
            {CUSTOMER_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          {isOwner && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onShareCustomer}
            >
              {sharedCount > 0 ? `Chia sẻ (${sharedCount})` : "Chia sẻ"}
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onEditCustomer}
            >
              Sửa thông tin
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              className="btn-danger"
              onClick={onDeleteCustomer}
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      {!isOwner && (
        <div className="share-banner">
          Hồ sơ do{" "}
          <strong>
            {customer.ownerName || customer.ownerEmail || "đồng nghiệp"}
          </strong>{" "}
          chia sẻ ·{" "}
          {canEdit ? "Bạn có quyền chỉnh sửa" : "Bạn chỉ có quyền xem"}
        </div>
      )}

      <div className="summary-grid">
        <div className="summary-item">
          <span className="summary-label">Liên hệ & Kênh</span>
          <span className="summary-value">
            {customer.phone || "Chưa có SĐT"} · {customer.channel || "-"}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Cấu hình xe</span>
          <span className="summary-value">
            {customer.bodyType || "-"} · Đời {customer.year || "-"} · Màu{" "}
            {customer.color || "-"}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Đứng tên & Biển số</span>
          <span className="summary-value">
            {OWNER_MAP[customer.ownerType] || "-"} ·{" "}
            {PLATE_MAP[customer.plateType] || "-"}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Đăng ký & Cư trú</span>
          <span className="summary-value">
            {customer.province || "-"}
            {customer.residenceNote ? ` (${customer.residenceNote})` : ""}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Thanh toán</span>
          <span className="summary-value">
            {PAYMENT_MAP[customer.paymentType] || "-"}
            {customer.paymentType === "installment" && customer.bankName
              ? ` · ${customer.bankName}`
              : ""}
            {customer.paymentType === "installment" && customer.loanAmount
              ? ` (${customer.loanAmount})`
              : ""}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Giá & Thời gian</span>
          <span className="summary-value">
            {customer.quotedPrice ? `Báo giá ${customer.quotedPrice}` : "Chưa báo giá"}
            {customer.depositDate ? ` · Cọc ${customer.depositDate}` : ""}
            {customer.expectedDeliveryDate
              ? ` · Giao ${customer.expectedDeliveryDate}`
              : ""}
          </span>
        </div>
      </div>

      {(customer.gifts || customer.notes) && (
        <div className="summary-notes">
          {customer.gifts && (
            <div>
              <strong>Quà tặng:</strong> {customer.gifts}
            </div>
          )}
          {customer.notes && (
            <div>
              <strong>Ghi chú:</strong> {customer.notes}
            </div>
          )}
        </div>
      )}

      <div className="followup-card">
        <div className="followup-header">
          <h3>Nhật ký tư vấn (Lần 1 - Lần 4)</h3>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setLogsExpanded((prev) => !prev)}
          >
            {logsExpanded ? "Thu gọn" : "Mở rộng"}
          </button>
        </div>

        {logsExpanded && (
          <div className="followup-grid">
            {FOLLOW_UP_STEPS.map((step) => (
              <label key={step.key} className="field">
                <span>{step.label}</span>
                <input
                  type="text"
                  value={customer.followUpLogs?.[step.key] || ""}
                  onChange={(e) => onFollowUpChange(step.key, e.target.value)}
                  disabled={!canEdit}
                  placeholder={`Nội dung tư vấn ${step.label.toLowerCase()}...`}
                />
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="checklist-toolbar">
        <h3>Quy trình đầu việc chi tiết</h3>
        <div className="toolbar-actions">
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={onOpenQuoteCalculator}
          >
            Tính giá lăn bánh
          </button>
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={() => handleCopy("quote")}
          >
            {copiedType === "quote" ? "Đã copy báo giá!" : "Copy báo giá Zalo"}
          </button>
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={() => handleCopy("progress")}
          >
            {copiedType === "progress" ? "Đã copy tiến độ!" : "Copy tiến độ"}
          </button>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={hideCompleted}
              onChange={(e) => setHideCompleted(e.target.checked)}
            />
            <span>Chỉ hiện việc chưa xong</span>
          </label>
        </div>
      </div>

      <div className="stage-list">
        {visibleStages.map((stage) => {
          const totalInStage = stage.items.length;
          const doneInStage = stage.items.filter(
            (item) => tasks[item.id]?.done
          ).length;
          const isStageDone = totalInStage > 0 && doneInStage === totalInStage;
          const isCollapsed = Boolean(collapsedStages[stage.id]);
          const itemsToRender = hideCompleted
            ? stage.items.filter((item) => !tasks[item.id]?.done)
            : stage.items;

          return (
            <div key={stage.id} className="stage-card">
              <div className="stage-card-header">
                <div>
                  <h3>{stage.title}</h3>
                  <p>{stage.description}</p>
                </div>

                <div className="stage-card-meta">
                  <span
                    className={`stage-badge ${
                      isStageDone ? "stage-badge-done" : ""
                    }`}
                  >
                    {doneInStage}/{totalInStage}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => toggleStageCollapse(stage.id)}
                  >
                    {isCollapsed ? "Mở" : "Thu"}
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="task-list">
                  {itemsToRender.length === 0 ? (
                    <div className="task-empty">
                      Tất cả đầu việc trong giai đoạn này đã hoàn thành.
                    </div>
                  ) : (
                    itemsToRender.map((item) => {
                      const taskState = tasks[item.id] || {
                        done: false,
                        deadline: "",
                        note: "",
                      };
                      const deadlineState = getDeadlineState(
                        taskState.deadline,
                        taskState.done,
                        today
                      );

                      return (
                        <div
                          key={item.id}
                          className={`task-row ${
                            taskState.done ? "task-done" : ""
                          } ${
                            deadlineState ? `task-${deadlineState}` : ""
                          }`}
                        >
                          <label className="task-check-label">
                            <input
                              type="checkbox"
                              checked={Boolean(taskState.done)}
                              disabled={!canEdit}
                              onChange={(e) =>
                                onTaskChange(item.id, "done", e.target.checked)
                              }
                            />
                            <span className="task-title">{item.title}</span>
                          </label>

                          <div className="task-controls">
                            <div className="task-deadline-wrap">
                              <input
                                type="date"
                                className="task-date-input"
                                value={taskState.deadline || ""}
                                disabled={!canEdit}
                                onChange={(e) =>
                                  onTaskChange(
                                    item.id,
                                    "deadline",
                                    e.target.value
                                  )
                                }
                                aria-label={`Hạn xử lý: ${item.title}`}
                              />
                              {deadlineState === "overdue" && (
                                <span className="deadline-tag deadline-overdue">
                                  Quá hạn
                                </span>
                              )}
                              {deadlineState === "today" && (
                                <span className="deadline-tag deadline-today">
                                  Hôm nay
                                </span>
                              )}
                            </div>

                            <input
                              type="text"
                              className="task-note-input"
                              value={taskState.note || ""}
                              disabled={!canEdit}
                              onChange={(e) =>
                                onTaskChange(item.id, "note", e.target.value)
                              }
                              placeholder="Ghi chú đầu việc..."
                              aria-label={`Ghi chú: ${item.title}`}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default CustomerDetailPanel;
