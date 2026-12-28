import { useEffect, useState } from "react";
import { PARTNER_BANKS, TRUCK_MODELS } from "../data/models";
import {
  changePassword,
  regenerateRecoveryCode,
  updateProfile,
} from "../utils/authApi";
import { copyTextToClipboard } from "../utils/clipboard";
import { DEFAULT_USER_SETTINGS } from "../utils/settingsStorage";

const SETTINGS_TABS = [
  { id: "profile", label: "Thông tin cá nhân" },
  { id: "security", label: "Bảo mật & Mật khẩu" },
  { id: "data", label: "Dữ liệu & Đồng bộ" },
  { id: "preferences", label: "Giao diện & Tùy chỉnh" },
];

function SettingsPage({
  initialTab = "profile",
  user,
  settings,
  syncState,
  syncLabel,
  customersCount,
  onBack,
  onUserUpdated,
  onSettingsChange,
  onSyncDatabase,
  onExportJson,
  onImportJson,
  onResetSampleData,
  onLogout,
  onSessionExpired,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [branch, setBranch] = useState(user?.branch || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [generatingCode, setGeneratingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const supportsNotification =
    typeof window !== "undefined" && "Notification" in window;
  const [notificationPermission, setNotificationPermission] = useState(() =>
    supportsNotification ? window.Notification.permission : "unsupported"
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setName(user?.name || "");
    setPhone(user?.phone || "");
    setBranch(user?.branch || "");
  }, [user]);

  async function handleSaveProfile(event) {
    event.preventDefault();
    setProfileFeedback(null);

    if (!name.trim()) {
      setProfileFeedback({
        type: "error",
        text: "Vui lòng nhập họ và tên hiển thị.",
      });
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        branch: branch.trim(),
      });
      onUserUpdated(updated);
      setProfileFeedback({
        type: "success",
        text: "Đã cập nhật thông tin cá nhân lên MongoDB.",
      });
    } catch (error) {
      if (error?.status === 401) {
        onSessionExpired(error.message);
        return;
      }
      setProfileFeedback({
        type: "error",
        text: error?.message || "Không thể cập nhật thông tin cá nhân.",
      });
    } finally {
      setSavingProfile(false);
    }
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
    setCopiedCode(false);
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
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  }

  async function handleEnableBrowserNotify() {
    if (!supportsNotification) {
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setNotificationPermission(result);
    } catch {
      return;
    }
  }

  function updatePreference(field, value) {
    onSettingsChange({
      ...settings,
      [field]: value,
    });
  }

  return (
    <div className="settings-shell">
      <div className="settings-topbar">
        <div>
          <h2>Cài đặt chung</h2>
          <p className="panel-subtitle">
            Quản lý tài khoản, bảo mật, sao lưu dữ liệu và tùy chỉnh làm việc
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={onBack}>
          ← Quay lại Checklist
        </button>
      </div>

      <div className="settings-grid">
        <nav className="panel settings-nav" aria-label="Danh mục cài đặt">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`settings-nav-item ${
                activeTab === tab.id ? "active" : ""
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <section className="panel settings-content">
          {activeTab === "profile" && (
            <form className="settings-section" onSubmit={handleSaveProfile}>
              <h3>Thông tin cá nhân</h3>
              <p className="panel-subtitle">
                Thông tin này hiển thị trên tài khoản của bạn và các hồ sơ bạn
                chia sẻ trong team.
              </p>

              {profileFeedback && (
                <div
                  className={
                    profileFeedback.type === "error"
                      ? "form-error"
                      : "form-success"
                  }
                >
                  {profileFeedback.text}
                </div>
              )}

              <div className="form-grid">
                <label className="field">
                  <span>Họ và tên *</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Nguyễn Anh Tuấn"
                  />
                </label>

                <label className="field">
                  <span>Email đăng nhập</span>
                  <input type="email" value={user?.email || ""} disabled />
                </label>

                <label className="field">
                  <span>Số điện thoại sale</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="VD: 0909 123 456"
                  />
                </label>

                <label className="field">
                  <span>Showroom / Chi nhánh</span>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="VD: Đô Thành Thủ Đức / Bình Dương"
                  />
                </label>
              </div>

              <div className="settings-actions">
                <button
                  type="submit"
                  className="btn-primary btn-auto"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Đang lưu..." : "Lưu thông tin cá nhân"}
                </button>
              </div>
            </form>
          )}

          {activeTab === "security" && (
            <div className="settings-stack">
              <form className="settings-section" onSubmit={handleChangePassword}>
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

                <div className="form-grid">
                  <label className="field field-full">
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
                </div>

                <div className="settings-actions">
                  <button
                    type="submit"
                    className="btn-primary btn-auto"
                    disabled={savingPassword}
                  >
                    {savingPassword ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                  </button>
                </div>
              </form>

              <div className="settings-section settings-divider-top">
                <h3>Mã khôi phục khi quên mật khẩu</h3>
                <p className="panel-subtitle">
                  Tạo mã mới và lưu vào nơi an toàn để dùng khi quên mật khẩu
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
                      {copiedCode ? "Đã copy!" : "Copy mã"}
                    </button>
                  </div>
                )}

                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleRegenerateCode}
                    disabled={generatingCode}
                  >
                    {generatingCode ? "Đang tạo..." : "Tạo mã khôi phục mới"}
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={onLogout}
                  >
                    Đăng xuất tài khoản
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "data" && (
            <div className="settings-stack">
              <div className="settings-section">
                <h3>Đồng bộ MongoDB Atlas</h3>
                <div className="settings-card-row">
                  <div>
                    <strong>Trạng thái hiện tại: {syncLabel}</strong>
                    <p className="panel-subtitle">
                      Đang quản lý {customersCount} hồ sơ khách hàng (gồm hồ sơ
                      của bạn và hồ sơ được chia sẻ).
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`btn-secondary ${
                      syncState === "loading" ? "is-busy" : ""
                    }`}
                    onClick={onSyncDatabase}
                  >
                    Đồng bộ lại ngay
                  </button>
                </div>
              </div>

              <div className="settings-section settings-divider-top">
                <h3>Sao lưu & Khôi phục file JSON</h3>
                <p className="panel-subtitle">
                  Tải về file `.json` để lưu trữ dự phòng trên máy hoặc nhập lại
                  danh sách từ bản sao lưu trước đó.
                </p>
                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn-primary btn-auto"
                    onClick={onExportJson}
                  >
                    Xuất sao lưu JSON
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onImportJson}
                  >
                    Nhập file sao lưu JSON
                  </button>
                </div>
              </div>

              <div className="settings-section settings-divider-top">
                <h3>Khôi phục dữ liệu mẫu</h3>
                <p className="panel-subtitle">
                  Thêm lại 2 hồ sơ khách hàng mẫu (Trả góp biển vàng & Trả thẳng
                  biển trắng) nếu bạn muốn xem lại quy trình chuẩn.
                </p>
                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onResetSampleData}
                  >
                    Thêm lại khách hàng mẫu
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "preferences" && (
            <div className="settings-stack">
              <div className="settings-section">
                <h3>Giao diện & Hiển thị checklist</h3>

                <div className="form-grid">
                  <label className="field">
                    <span>Chế độ màu giao diện</span>
                    <select
                      value={settings.theme}
                      onChange={(e) =>
                        updatePreference("theme", e.target.value)
                      }
                    >
                      <option value="light">Giao diện Sáng (Mặc định)</option>
                      <option value="dark">Giao diện Tối (Dịu mắt)</option>
                    </select>
                  </label>

                  <div className="field">
                    <span>Thông báo nhắc việc trình duyệt</span>
                    <div className="inline-actions">
                      <span className="panel-subtitle">
                        {!supportsNotification
                          ? "Trình duyệt không hỗ trợ"
                          : notificationPermission === "granted"
                          ? "Đã cấp quyền"
                          : notificationPermission === "denied"
                          ? "Đang bị chặn"
                          : "Chưa bật"}
                      </span>
                      {supportsNotification &&
                        notificationPermission === "default" && (
                          <button
                            type="button"
                            className="btn-secondary btn-compact"
                            onClick={handleEnableBrowserNotify}
                          >
                            Bật quyền thông báo
                          </button>
                        )}
                    </div>
                  </div>
                </div>

                <div className="settings-toggles">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.defaultHideCompleted)}
                      onChange={(e) =>
                        updatePreference(
                          "defaultHideCompleted",
                          e.target.checked
                        )
                      }
                    />
                    <span>
                      Mặc định chỉ hiện các đầu việc chưa hoàn thành khi xem
                      khách hàng
                    </span>
                  </label>

                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.defaultCollapseLogs)}
                      onChange={(e) =>
                        updatePreference(
                          "defaultCollapseLogs",
                          e.target.checked
                        )
                      }
                    />
                    <span>Mặc định thu gọn khung nhật ký tư vấn Lần 1 - 4</span>
                  </label>

                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.autoBrowserNotify)}
                      onChange={(e) =>
                        updatePreference("autoBrowserNotify", e.target.checked)
                      }
                    />
                    <span>
                      Tự động gửi thông báo trình duyệt khi mở app nếu có việc
                      quá hạn / hôm nay
                    </span>
                  </label>
                </div>
              </div>

              <div className="settings-section settings-divider-top">
                <h3>Giá trị mặc định khi tạo khách hàng mới</h3>
                <div className="form-grid">
                  <label className="field">
                    <span>Tỉnh / Thành mặc định</span>
                    <input
                      type="text"
                      value={settings.defaultProvince}
                      onChange={(e) =>
                        updatePreference("defaultProvince", e.target.value)
                      }
                      placeholder="VD: TP.HCM"
                    />
                  </label>

                  <label className="field">
                    <span>Dòng xe mặc định</span>
                    <input
                      type="text"
                      list="settings-truck-models"
                      value={settings.defaultModel}
                      onChange={(e) =>
                        updatePreference("defaultModel", e.target.value)
                      }
                    />
                  </label>

                  <label className="field">
                    <span>Ngân hàng mặc định</span>
                    <input
                      type="text"
                      list="settings-banks"
                      value={settings.defaultBank}
                      onChange={(e) =>
                        updatePreference("defaultBank", e.target.value)
                      }
                    />
                  </label>
                </div>

                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onSettingsChange({ ...DEFAULT_USER_SETTINGS })}
                  >
                    Khôi phục tùy chỉnh mặc định
                  </button>
                </div>
              </div>

              <datalist id="settings-truck-models">
                {TRUCK_MODELS.map((model) => (
                  <option key={model} value={model} />
                ))}
              </datalist>
              <datalist id="settings-banks">
                {PARTNER_BANKS.map((bank) => (
                  <option key={bank} value={bank} />
                ))}
              </datalist>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default SettingsPage;
