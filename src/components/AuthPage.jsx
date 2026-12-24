import { useState } from "react";
import { loginUser, registerUser } from "../utils/authApi";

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
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setConfirmPassword("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isRegister && !trimmedName) {
      setError("Vui lòng nhập họ và tên.");
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (isRegister && password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSubmitting(true);
    try {
      const user = isRegister
        ? await registerUser({ name: trimmedName, email: trimmedEmail, password })
        : await loginUser({ email: trimmedEmail, password });
      onAuthSuccess(user);
    } catch (err) {
      setError(err?.message || "Đăng nhập thất bại, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-badge">ĐÔ THÀNH SALE CHECKLIST</span>
          <h1>{isRegister ? "Tạo tài khoản mới" : "Đăng nhập hệ thống"}</h1>
          <p>
            Quản lý khách hàng, hồ sơ vay & quy trình lăn bánh giao xe đồng bộ
            trên MongoDB.
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? "active" : ""}`}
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

          <label className="field">
            <span>Mật khẩu {isRegister ? "(tối thiểu 6 ký tự)" : ""}</span>
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                autoComplete={isRegister ? "new-password" : "current-password"}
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

          {isRegister && (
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
              ? "Đăng ký & Bắt đầu sử dụng"
              : "Đăng nhập"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;
