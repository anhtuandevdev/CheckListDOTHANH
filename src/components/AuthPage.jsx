import { useState } from "react";
import {
  loginUser,
  registerUser,
  resetPasswordWithCode,
} from "../utils/authApi";
import { copyTextToClipboard } from "../utils/clipboard";

function AuthPage({
  initialNotice,
  hasPendingToken,
  onRetrySession,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryCodeInput, setRecoveryCodeInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pendingSession, setPendingSession] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const isRegister = mode === "register";
  const isReset = mode === "reset";

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setConfirmPassword("");
    setPassword("");
  }

  async function handleCopyRecoveryCode() {
    if (!pendingSession?.recoveryCode) {
      return;
    }
    try {
      await copyTextToClipboard(pendingSession.recoveryCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const trimmedRecovery = recoveryCodeInput.trim();

    if (isRegister && !trimmedName) {
      setError("Vui lòng nhập họ và tên.");
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    if (isReset && !trimmedRecovery) {
      setError("Vui lòng nhập mã khôi phục tài khoản.");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if ((isRegister || isReset) && password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        const result = await registerUser({
          name: trimmedName,
          email: trimmedEmail,
          password,
        });
        if (result.recoveryCode) {
          setPendingSession(result);
        } else {
          onAuthSuccess(result.user);
        }
        return;
      }

      if (isReset) {
        const result = await resetPasswordWithCode({
          email: trimmedEmail,
          recoveryCode: trimmedRecovery,
          newPassword: password,
        });
        if (result.recoveryCode) {
          setPendingSession(result);
        } else {
          onAuthSuccess(result.user);
        }
        return;
      }

      const user = await loginUser({ email: trimmedEmail, password });
      onAuthSuccess(user);
    } catch (err) {
      setError(err?.message || "Thao tác thất bại, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (pendingSession) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="auth-brand">
            <span className="auth-badge">LƯU MÃ KHÔI PHỤC</span>
            <h1>Lưu lại mã khôi phục mật khẩu</h1>
            <p>
              Mã này dùng để đặt lại mật khẩu khi bạn quên. Hãy sao chép và lưu
              vào nơi an toàn (chỉ hiển thị một lần).
            </p>
          </div>

          <div className="recovery-box">
            <code className="recovery-code">{pendingSession.recoveryCode}</code>
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={handleCopyRecoveryCode}
            >
              {copiedCode ? "Đã copy!" : "Copy mã"}
            </button>
          </div>

          <button
            type="button"
            className="btn-primary auth-submit"
            onClick={() => onAuthSuccess(pendingSession.user)}
          >
            Tôi đã lưu mã, vào ứng dụng
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-top">
            <img
              src="/logo.webp"
              alt="Logo Đô Thành Sales Checklist"
              className="auth-logo"
            />
            <span className="auth-badge">ĐÔ THÀNH SALE CHECKLIST</span>
          </div>
          <h1>
            {isRegister
              ? "Tạo tài khoản mới"
              : isReset
              ? "Đặt lại mật khẩu"
              : "Đăng nhập hệ thống"}
          </h1>
          <p>
            Quản lý khách hàng, hồ sơ vay & quy trình lăn bánh giao xe đồng bộ
            trên MongoDB.
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Đăng ký
          </button>
        </div>

        {initialNotice && !error && (
          <div className="auth-notice">
            <span>{initialNotice}</span>
            {hasPendingToken && onRetrySession && (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={onRetrySession}
              >
                Thử kết nối lại
              </button>
            )}
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="field">
              <span>Họ và tên</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Nguyễn Văn Tuấn"
                autoComplete="name"
                autoFocus
              />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              autoFocus={!isRegister}
            />
          </label>

          {isReset && (
            <label className="field">
              <span>Mã khôi phục tài khoản</span>
              <input
                type="text"
                value={recoveryCodeInput}
                onChange={(e) => setRecoveryCodeInput(e.target.value)}
                placeholder="VD: DT-XXXX-XXXX-XXXX"
              />
            </label>
          )}

          <label className="field">
            <span>
              {isReset ? "Mật khẩu mới" : "Mật khẩu"}{" "}
              {isRegister || isReset ? "(tối thiểu 6 ký tự)" : ""}
            </span>
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isReset ? "Nhập mật khẩu mới" : "Nhập mật khẩu"}
                autoComplete={
                  isRegister || isReset ? "new-password" : "current-password"
                }
              />
              <button
                type="button"
                className="btn-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </label>

          {(isRegister || isReset) && (
            <label className="field">
              <span>Xác nhận mật khẩu</span>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
              />
            </label>
          )}

          <button
            type="submit"
            className="btn-primary auth-submit"
            disabled={submitting}
          >
            {submitting
              ? "Đang xử lý..."
              : isRegister
              ? "Đăng ký & Lấy mã khôi phục"
              : isReset
              ? "Đặt lại mật khẩu & Đăng nhập"
              : "Đăng nhập"}
          </button>

          <div className="auth-links">
            {mode === "login" ? (
              <button
                type="button"
                className="link-button"
                onClick={() => switchMode("reset")}
              >
                Quên mật khẩu? Dùng mã khôi phục
              </button>
            ) : (
              isReset && (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => switchMode("login")}
                >
                  Quay lại đăng nhập
                </button>
              )
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;
