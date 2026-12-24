import { useEffect, useState } from "react";

function ShareCustomerModal({
  isOpen,
  customer,
  onClose,
  onShare,
  onUnshare,
}) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState("view");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setEmail("");
    setPermission("view");
    setError("");
  }, [isOpen, customer?.id]);

  if (!isOpen || !customer) {
    return null;
  }

  const sharedWith = Array.isArray(customer.sharedWith)
    ? customer.sharedWith
    : [];

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Vui lòng nhập email đồng nghiệp hợp lệ.");
      return;
    }

    setSubmitting(true);
    try {
      await onShare(customer.id, { email: trimmedEmail, permission });
      setEmail("");
    } catch (err) {
      setError(err?.message || "Không thể chia sẻ hồ sơ.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePermissionChange(memberEmail, nextPermission) {
    setError("");
    try {
      await onShare(customer.id, {
        email: memberEmail,
        permission: nextPermission,
      });
    } catch (err) {
      setError(err?.message || "Không thể cập nhật quyền.");
    }
  }

  async function handleRemove(memberUserId) {
    setError("");
    try {
      await onUnshare(customer.id, memberUserId);
    } catch (err) {
      setError(err?.message || "Không thể gỡ chia sẻ.");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-compact">
        <div className="modal-header">
          <div>
            <h2>Chia sẻ khách hàng trong team</h2>
            <p className="modal-subtitle">
              {customer.name} · {customer.model}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>

        <div className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <form className="form-section account-section" onSubmit={handleSubmit}>
            <h3>Thêm đồng nghiệp hoặc sếp</h3>
            <div className="share-form-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email tài khoản đồng nghiệp..."
                className="share-email-input"
                autoFocus
              />
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value)}
                className="share-perm-select"
                aria-label="Quyền chia sẻ"
              >
                <option value="view">Chỉ xem</option>
                <option value="edit">Được chỉnh sửa</option>
              </select>
              <button
                type="submit"
                className="btn-primary btn-auto"
                disabled={submitting}
              >
                {submitting ? "Đang gửi..." : "Chia sẻ"}
              </button>
            </div>
          </form>

          <div className="form-section account-section">
            <h3>Đang chia sẻ ({sharedWith.length})</h3>
            {sharedWith.length === 0 ? (
              <p className="modal-subtitle">
                Hồ sơ này chưa được chia sẻ cho ai.
              </p>
            ) : (
              <ul className="share-member-list">
                {sharedWith.map((member) => (
                  <li key={member.userId} className="share-member-row">
                    <div>
                      <div className="share-member-name">{member.name}</div>
                      <div className="share-member-email">{member.email}</div>
                    </div>
                    <div className="inline-actions">
                      <select
                        value={member.permission === "edit" ? "edit" : "view"}
                        onChange={(e) =>
                          handlePermissionChange(member.email, e.target.value)
                        }
                        className="share-perm-select"
                        aria-label={`Quyền của ${member.name}`}
                      >
                        <option value="view">Chỉ xem</option>
                        <option value="edit">Được chỉnh sửa</option>
                      </select>
                      <button
                        type="button"
                        className="btn-danger btn-compact"
                        onClick={() => handleRemove(member.userId)}
                      >
                        Gỡ
                      </button>
                    </div>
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

export default ShareCustomerModal;
