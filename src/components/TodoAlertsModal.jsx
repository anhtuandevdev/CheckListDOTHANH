import { useState } from "react";

const DELIVERY_LABELS = {
  overdue: "Trễ hẹn giao",
  today: "Giao hôm nay",
  upcoming: "Sắp giao",
};

function TodoAlertsModal({
  isOpen,
  alerts,
  onClose,
  onSelectCustomer,
}) {
  const supportsNotification =
    typeof window !== "undefined" && "Notification" in window;
  const [permission, setPermission] = useState(() =>
    supportsNotification ? window.Notification.permission : "unsupported"
  );

  if (!isOpen) {
    return null;
  }

  const { urgentTasks, upcomingDeliveries } = alerts;
  const overdueCount = urgentTasks.filter((t) => t.state === "overdue").length;
  const todayCount = urgentTasks.filter((t) => t.state === "today").length;

  async function handleEnableNotification() {
    if (!supportsNotification) {
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        const totalUrgent = overdueCount + todayCount;
        new window.Notification("Checklist Xe Tải Đô Thành", {
          body:
            totalUrgent > 0
              ? `Bạn có ${overdueCount} việc quá hạn và ${todayCount} việc đến hạn hôm nay.`
              : "Đã bật thông báo nhắc việc cần làm thành công.",
        });
      }
    } catch {
      return;
    }
  }

  function handleOpenCustomer(customerId) {
    onSelectCustomer(customerId);
    onClose();
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>Thông báo việc cần làm</h2>
            <p className="modal-subtitle">
              {overdueCount} quá hạn · {todayCount} đến hạn hôm nay ·{" "}
              {upcomingDeliveries.length} lịch giao xe sắp tới
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>

        <div className="modal-form">
          {supportsNotification && (
            <div className="alert-permission-bar">
              <span>
                {permission === "granted"
                  ? "Thông báo trình duyệt: Đang bật (tự nhắc khi có việc đến hạn)."
                  : permission === "denied"
                  ? "Trình duyệt đang chặn thông báo. Hãy bật lại trong cài đặt trang web nếu muốn nhận nhắc việc."
                  : "Bật thông báo trình duyệt để tự nhắc việc quá hạn / đến hạn khi mở app."}
              </span>
              {permission === "default" && (
                <button
                  type="button"
                  className="btn-primary btn-auto btn-compact"
                  onClick={handleEnableNotification}
                >
                  Bật thông báo
                </button>
              )}
            </div>
          )}

          <div className="form-section account-section">
            <h3>Đầu việc quá hạn & đến hạn hôm nay ({urgentTasks.length})</h3>
            {urgentTasks.length === 0 ? (
              <p className="modal-subtitle">
                Tuyệt vời! Không có đầu việc nào quá hạn hoặc đến hạn hôm nay.
              </p>
            ) : (
              <ul className="alert-list">
                {urgentTasks.map((item) => (
                  <li key={`${item.customerId}-${item.taskId}`}>
                    <button
                      type="button"
                      className={`alert-item alert-item-${item.state}`}
                      onClick={() => handleOpenCustomer(item.customerId)}
                    >
                      <div className="alert-item-top">
                        <strong>
                          {item.customerName} · {item.model}
                        </strong>
                        <span
                          className={`deadline-tag ${
                            item.state === "overdue"
                              ? "deadline-overdue"
                              : "deadline-today"
                          }`}
                        >
                          {item.state === "overdue" ? "Quá hạn" : "Hôm nay"} ·{" "}
                          {item.deadline}
                        </span>
                      </div>
                      <div className="alert-item-title">{item.taskTitle}</div>
                      <div className="alert-item-meta">
                        {item.stageTitle}
                        {item.note ? ` · Ghi chú: ${item.note}` : ""}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-section account-section">
            <h3>
              Lịch dự kiến giao xe (trong 3 ngày tới / trễ hẹn) (
              {upcomingDeliveries.length})
            </h3>
            {upcomingDeliveries.length === 0 ? (
              <p className="modal-subtitle">
                Không có lịch giao xe nào sắp tới trong 3 ngày tới.
              </p>
            ) : (
              <ul className="alert-list">
                {upcomingDeliveries.map((item) => (
                  <li key={`delivery-${item.customerId}`}>
                    <button
                      type="button"
                      className={`alert-item alert-item-${
                        item.deliveryState === "overdue" ? "overdue" : "today"
                      }`}
                      onClick={() => handleOpenCustomer(item.customerId)}
                    >
                      <div className="alert-item-top">
                        <strong>
                          {item.customerName} · {item.model}
                        </strong>
                        <span
                          className={`deadline-tag ${
                            item.deliveryState === "overdue"
                              ? "deadline-overdue"
                              : "deadline-today"
                          }`}
                        >
                          {DELIVERY_LABELS[item.deliveryState]} ·{" "}
                          {item.expectedDeliveryDate}
                        </span>
                      </div>
                      <div className="alert-item-meta">
                        {item.phone || "Chưa có SĐT"} · Bấm để mở hồ sơ
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TodoAlertsModal;
