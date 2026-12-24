import { useEffect, useState } from "react";
import { changePassword, regenerateRecoveryCode } from "../utils/authApi";
import { copyTextToClipboard } from "../utils/clipboard";

function AccountModal({ isOpen, user, onClose, onSessionExpired }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [generatingCode, setGeneratingCode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordFeedback(null);
    setRecoveryCode("");
    setCopied(false);
  }, [isOpen]);

  if (!isOpen || !user) {
    return null;
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setPasswordFeedback(null);

    if (!currentPassword || !newPassword) {
      setPasswordFeedback({
        type: "error",
        text: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.",
      });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        text: "Mật khẩu mới phải có ít nhất 6 ký tự.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "Mật khẩu xác nhận không khớp.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: "Đã đổi mật khẩu thành công.",
      });
    } catch (error) {
      if (error?.status === 401) {
        onSessionExpired(error.message);
        return;
      }
      setPasswordFeedback({
        type: "error",
        text: error?.message || "Không thể đổi mật khẩu.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleRegenerateCode() {
    setGeneratingCode(true);
    setCopied(false);
    try {
      const code = await regenerateRecoveryCode();
      setRecoveryCode(code);
    } catch (error) {
      if (error?.status === 401) {
        onSessionExpired(error.message);
        return;
      }
      setPasswordFeedback({
        type: "error",
        text: error?.message || "Không thể tạo mã khôi phục.",
      });
    } finally {
      setGeneratingCode(false);
    }
  }

  async function handleCopyCode() {
    if (!recoveryCode) {
      return;
    }
    try {
      await copyTextToClipboard(recoveryCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-compact">
        <div className="modal-header">
          <div>
            <h2>Tài khoản & Bảo mật</h2>
            <p className="modal-subtitle">
              {user.name} · {user.email}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>

        <div className="modal-form">
          <form className="form-section account-section" onSubmit={handleChangePassword}>
            <h3>Đổi mật khẩu</h3>

            {passwordFeedback && (
              <div
                className={
                  passwordFeedback.type === "error"
                    ? "form-error"
                    : "form-success"
                }
              >
                {passwordFeedback.text}
              </div>
            )}

            <label className="field">
              <span>Mật khẩu hiện tại</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>

            <label className="field">
              <span>Mật khẩu mới (tối thiểu 6 ký tự)</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </label>

            <label className="field">
              <span>Xác nhận mật khẩu mới</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </label>

            <div className="modal-actions">
              <button
                type="submit"
                className="btn-primary btn-auto"
                disabled={savingPassword}
              >
                {savingPassword ? "Đang lưu..." : "Cập nhật mật khẩu"}
              </button>
            </div>
          </form>

          <div className="form-section account-section">
            <h3>Mã khôi phục khi quên mật khẩu</h3>
            <p className="modal-subtitle">
              Nếu bạn làm mất mã cũ hoặc chưa có mã, hãy tạo mã mới và lưu lại
              (mã cũ sẽ hết hiệu lực).
            </p>

            {recoveryCode && (
              <div className="recovery-box">
                <code className="recovery-code">{recoveryCode}</code>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={handleCopyCode}
                >
                  {copied ? "Đã copy!" : "Copy mã"}
                </button>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleRegenerateCode}
                disabled={generatingCode}
              >
                {generatingCode ? "Đang tạo..." : "Tạo mã khôi phục mới"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountModal;
