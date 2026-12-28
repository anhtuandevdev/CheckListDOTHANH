import { useEffect, useRef, useState } from "react";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "U";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function HeaderUserMenu({
  user,
  syncLabel,
  syncState,
  onOpenAccount,
  onSyncDatabase,
  onExportJson,
  onImportJson,
  onLogout,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function runAndClose(action) {
    setOpen(false);
    action?.();
  }

  const initials = getInitials(user?.name);

  return (
    <div className="user-menu-wrap" ref={menuRef}>
      <button
        type="button"
        className="avatar-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`${user?.name || "Tài khoản"} (${user?.email || ""})`}
      >
        <span className="avatar-circle">{initials}</span>
        <span className="avatar-caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="user-dropdown" role="menu">
          <div className="user-dropdown-info">
            <div className="avatar-circle avatar-circle-lg">{initials}</div>
            <div className="user-dropdown-identity">
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
              <span className={`dropdown-sync dropdown-sync-${syncState}`}>
                {syncLabel}
              </span>
            </div>
          </div>

          <div className="user-dropdown-divider" />

          <button
            type="button"
            className="user-dropdown-item"
            role="menuitem"
            onClick={() => runAndClose(onOpenAccount)}
          >
            Thông tin & Đổi mật khẩu
          </button>

          <button
            type="button"
            className="user-dropdown-item"
            role="menuitem"
            onClick={() => runAndClose(onSyncDatabase)}
          >
            Cài đặt đồng bộ MongoDB
          </button>

          <button
            type="button"
            className="user-dropdown-item"
            role="menuitem"
            onClick={() => runAndClose(onExportJson)}
          >
            Xuất sao lưu JSON
          </button>

          <button
            type="button"
            className="user-dropdown-item"
            role="menuitem"
            onClick={() => runAndClose(onImportJson)}
          >
            Nhập file sao lưu JSON
          </button>

          <div className="user-dropdown-divider" />

          <button
            type="button"
            className="user-dropdown-item user-dropdown-logout"
            role="menuitem"
            onClick={() => runAndClose(onLogout)}
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

export default HeaderUserMenu;
