import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthPage from "./components/AuthPage";
import CustomerDetailPanel from "./components/CustomerDetailPanel";
import CustomerModal from "./components/CustomerModal";
import CustomerSidebar from "./components/CustomerSidebar";
import HeaderUserMenu from "./components/HeaderUserMenu";
import QuoteCalculatorModal from "./components/QuoteCalculatorModal";
import SettingsPage from "./components/SettingsPage";
import ShareCustomerModal from "./components/ShareCustomerModal";
import TodoAlertsModal from "./components/TodoAlertsModal";
import { collectActionableAlerts } from "./data/checklistTemplate";
import { SAMPLE_CUSTOMERS } from "./data/sampleCustomers";
import { getStoredToken } from "./utils/apiClient";
import { fetchCurrentUser, logoutUser } from "./utils/authApi";
import {
  deleteCustomerInDb,
  fetchCustomersFromDb,
  importCustomersToDb,
  shareCustomerInDb,
  unshareCustomerInDb,
  upsertCustomerInDb,
} from "./utils/customerApi";
import { formatShortMillions } from "./utils/quoteCalculator";
import {
  DEFAULT_USER_SETTINGS,
  loadUserSettings,
  saveUserSettings,
} from "./utils/settingsStorage";
import {
  exportCustomersToJson,
  loadCustomers,
  parseCustomersFromJsonFile,
  saveCustomers,
} from "./utils/storage";

const SYNC_LABELS = {
  loading: "Đang tải...",
  saving: "Đang lưu...",
  connected: "Đã đồng bộ",
  offline: "Offline",
};

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() =>
    Boolean(getStoredToken())
  );
  const [authNotice, setAuthNotice] = useState("");
  const [activeView, setActiveView] = useState("checklist");
  const [settingsTab, setSettingsTab] = useState("profile");
  const [userSettings, setUserSettings] = useState(() => ({
    ...DEFAULT_USER_SETTINGS,
  }));
  const [customers, setCustomers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [todoModalOpen, setTodoModalOpen] = useState(false);
  const [alertBannerDismissed, setAlertBannerDismissed] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [notice, setNotice] = useState(null);
  const [syncState, setSyncState] = useState("loading");
  const fileInputRef = useRef(null);
  const syncTimersRef = useRef(new Map());
  const notifiedOnceRef = useRef(false);

  const alerts = useMemo(() => collectActionableAlerts(customers), [customers]);
  const totalAlerts =
    alerts.urgentTasks.length + alerts.upcomingDeliveries.length;

  useEffect(() => {
    document.documentElement.dataset.theme = userSettings.theme || "light";
  }, [userSettings.theme]);

  const clearPendingSyncTimers = useCallback(() => {
    for (const timer of syncTimersRef.current.values()) {
      clearTimeout(timer);
    }
    syncTimersRef.current.clear();
  }, []);

  const handleSessionExpired = useCallback(
    (message = "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.") => {
      clearPendingSyncTimers();
      logoutUser();
      notifiedOnceRef.current = false;
      setAlertBannerDismissed(false);
      setActiveView("checklist");
      setCurrentUser(null);
      setCustomers([]);
      setSelectedId(null);
      setNotice(null);
      setAuthNotice(message);
    },
    [clearPendingSyncTimers]
  );

  const verifySession = useCallback(async () => {
    if (!getStoredToken()) {
      setAuthChecking(false);
      return;
    }
    setAuthChecking(true);
    try {
      const user = await fetchCurrentUser();
      if (user) {
        setCurrentUser(user);
        setAuthNotice("");
      } else {
        logoutUser();
        setCurrentUser(null);
      }
    } catch (error) {
      if (error?.status === 401) {
        handleSessionExpired(error.message);
      } else {
        setAuthNotice(
          "Không thể kết nối máy chủ API. Hãy kiểm tra lệnh npm run dev:all rồi thử lại."
        );
      }
    } finally {
      setAuthChecking(false);
    }
  }, [handleSessionExpired]);

  useEffect(() => {
    verifySession();
    return () => {
      clearPendingSyncTimers();
    };
  }, [verifySession, clearPendingSyncTimers]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    saveCustomers(customers, currentUser.id);
  }, [customers, currentUser]);

  const syncFromDatabase = useCallback(
    async (userId) => {
      if (!userId) {
        return;
      }
      setSyncState("loading");
      try {
        const remoteCustomers = await fetchCustomersFromDb();
        if (remoteCustomers.length > 0) {
          setCustomers(remoteCustomers);
          setSelectedId((prev) =>
            remoteCustomers.some((item) => item.id === prev)
              ? prev
              : remoteCustomers[0]?.id || null
          );
        } else {
          const localCustomers = loadCustomers(userId);
          if (localCustomers.length > 0) {
            const seeded = await importCustomersToDb(localCustomers);
            setCustomers(seeded);
            setSelectedId((prev) =>
              seeded.some((item) => item.id === prev)
                ? prev
                : seeded[0]?.id || null
            );
            setNotice({
              type: "success",
              text: `Đã đồng bộ ${seeded.length} hồ sơ ban đầu lên MongoDB.`,
            });
          } else {
            setCustomers([]);
            setSelectedId(null);
          }
        }
        setSyncState("connected");
      } catch (error) {
        if (error?.status === 401) {
          handleSessionExpired(error.message);
          return;
        }
        setSyncState("offline");
      }
    },
    [handleSessionExpired]
  );

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    setUserSettings(loadUserSettings(currentUser.id));
    const cached = loadCustomers(currentUser.id);
    setCustomers(cached);
    setSelectedId(cached[0]?.id || null);
    syncFromDatabase(currentUser.id);
  }, [currentUser, syncFromDatabase]);

  useEffect(() => {
    if (
      !currentUser ||
      !userSettings.autoBrowserNotify ||
      syncState === "loading" ||
      totalAlerts === 0 ||
      notifiedOnceRef.current
    ) {
      return;
    }
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      window.Notification.permission !== "granted"
    ) {
      return;
    }

    notifiedOnceRef.current = true;
    const overdueCount = alerts.urgentTasks.filter(
      (item) => item.state === "overdue"
    ).length;
    const todayCount = alerts.urgentTasks.filter(
      (item) => item.state === "today"
    ).length;
    const deliveryCount = alerts.upcomingDeliveries.length;

    try {
      new window.Notification("Checklist Xe Tải Đô Thành", {
        body: `Có ${overdueCount} việc quá hạn, ${todayCount} việc hôm nay và ${deliveryCount} lịch giao xe sắp tới.`,
      });
    } catch {
      return;
    }
  }, [
    currentUser,
    userSettings.autoBrowserNotify,
    syncState,
    totalAlerts,
    alerts,
  ]);

  if (authChecking) {
    return (
      <div className="auth-shell">
        <div className="auth-card auth-loading">
          <h2>Đang kiểm tra phiên đăng nhập...</h2>
          <p>Vui lòng chờ trong giây lát.</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthPage
        initialNotice={authNotice}
        hasPendingToken={Boolean(getStoredToken())}
        onRetrySession={verifySession}
        onAuthSuccess={(user) => {
          setAuthNotice("");
          setNotice(null);
          setActiveView("checklist");
          setCurrentUser(user);
        }}
      />
    );
  }

  const activeCustomer =
    customers.find((customer) => customer.id === selectedId) || null;

  const newCustomerDefaults = {
    province: userSettings.defaultProvince,
    model: userSettings.defaultModel,
    bankName: userSettings.defaultBank,
  };

  function handleSettingsChange(nextSettings) {
    setUserSettings(nextSettings);
    saveUserSettings(nextSettings, currentUser.id);
  }

  function handleOpenSettings(tab = "profile") {
    setSettingsTab(tab);
    setActiveView("settings");
  }

  function handleGoHome() {
    setActiveView("checklist");
    setModalOpen(false);
    setShareModalOpen(false);
    setQuoteModalOpen(false);
    setTodoModalOpen(false);
    setSearchQuery("");
    setStatusFilter("all");
    setPaymentFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function scheduleDbUpsert(customer, immediate = false) {
    const existingTimer = syncTimersRef.current.get(customer.id);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const execute = async () => {
      syncTimersRef.current.delete(customer.id);
      setSyncState("saving");
      try {
        await upsertCustomerInDb(customer);
        setSyncState("connected");
      } catch (error) {
        if (error?.status === 401) {
          handleSessionExpired(error.message);
          return;
        }
        setSyncState("offline");
      }
    };

    if (immediate) {
      execute();
      return;
    }

    const timer = setTimeout(execute, 350);
    syncTimersRef.current.set(customer.id, timer);
  }

  function handleLogout() {
    clearPendingSyncTimers();
    logoutUser();
    notifiedOnceRef.current = false;
    setAlertBannerDismissed(false);
    setActiveView("checklist");
    setCurrentUser(null);
    setCustomers([]);
    setSelectedId(null);
    setNotice(null);
    setAuthNotice("Bạn đã đăng xuất tài khoản.");
  }

  function openCreateModal() {
    setEditingCustomer(null);
    setModalOpen(true);
  }

  function openEditModal(customer) {
    setEditingCustomer(customer);
    setModalOpen(true);
  }

  function updateCustomerById(customerId, updater, immediate = false) {
    const now = new Date().toISOString();
    let updatedRecord = null;
    setCustomers((prev) =>
      prev.map((customer) => {
        if (customer.id !== customerId) {
          return customer;
        }
        updatedRecord = { ...updater(customer), updatedAt: now };
        return updatedRecord;
      })
    );
    if (updatedRecord) {
      scheduleDbUpsert(updatedRecord, immediate);
    }
  }

  function handleSaveCustomer(savedCustomer) {
    setCustomers((prev) => {
      const exists = prev.some((item) => item.id === savedCustomer.id);
      if (exists) {
        return prev.map((item) =>
          item.id === savedCustomer.id ? savedCustomer : item
        );
      }
      return [savedCustomer, ...prev];
    });
    setSelectedId(savedCustomer.id);
    setModalOpen(false);
    setEditingCustomer(null);
    scheduleDbUpsert(savedCustomer, true);
    setNotice({ type: "success", text: `Đã lưu hồ sơ: ${savedCustomer.name}` });
  }

  async function handleDeleteCustomer(customer) {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa hồ sơ khách hàng "${customer.name}" không?`
    );
    if (!confirmed) {
      return;
    }

    const pendingTimer = syncTimersRef.current.get(customer.id);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      syncTimersRef.current.delete(customer.id);
    }

    setCustomers((prev) => {
      const next = prev.filter((item) => item.id !== customer.id);
      if (selectedId === customer.id) {
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });

    setSyncState("saving");
    try {
      await deleteCustomerInDb(customer.id);
      setSyncState("connected");
    } catch (error) {
      if (error?.status === 401) {
        handleSessionExpired(error.message);
        return;
      }
      setSyncState("offline");
    }

    setNotice({ type: "success", text: `Đã xóa hồ sơ: ${customer.name}` });
  }

  async function handleShareCustomer(customerId, payload) {
    try {
      const updated = await shareCustomerInDb(customerId, payload);
      setCustomers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setNotice({
        type: "success",
        text: `Đã cập nhật chia sẻ hồ sơ "${updated.name}".`,
      });
    } catch (error) {
      if (error?.status === 401) {
        setShareModalOpen(false);
        handleSessionExpired(error.message);
        return;
      }
      throw error;
    }
  }

  async function handleUnshareCustomer(customerId, memberUserId) {
    try {
      const updated = await unshareCustomerInDb(customerId, memberUserId);
      setCustomers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setNotice({
        type: "success",
        text: `Đã gỡ quyền chia sẻ khỏi hồ sơ "${updated.name}".`,
      });
    } catch (error) {
      if (error?.status === 401) {
        setShareModalOpen(false);
        handleSessionExpired(error.message);
        return;
      }
      throw error;
    }
  }

  function handleApplyQuote(customerId, { config, summary }) {
    updateCustomerById(
      customerId,
      (customer) => {
        const nextGifts =
          config.hullInsuranceGifted &&
          !String(customer.gifts || "").toLowerCase().includes("thân vỏ")
            ? ["Bảo hiểm thân vỏ", customer.gifts].filter(Boolean).join(", ")
            : customer.gifts;

        return {
          ...customer,
          paymentType: config.paymentType,
          plateType: config.plateType,
          bankName:
            config.paymentType === "installment"
              ? config.bankName
              : customer.bankName,
          loanAmount:
            config.paymentType === "installment"
              ? formatShortMillions(summary.loanAmount)
              : "",
          quotedPrice: formatShortMillions(summary.totalOnRoad),
          gifts: nextGifts,
          quoteConfig: config,
        };
      },
      true
    );
    setQuoteModalOpen(false);
    setNotice({
      type: "success",
      text: `Đã lưu bảng tính và cập nhật giá lăn bánh (${formatShortMillions(
        summary.totalOnRoad
      )}) vào hồ sơ.`,
    });
  }

  function handleStatusChange(nextStatus) {
    if (!activeCustomer) {
      return;
    }
    updateCustomerById(
      activeCustomer.id,
      (customer) => ({
        ...customer,
        status: nextStatus,
      }),
      true
    );
  }

  function handleFollowUpChange(stepKey, value) {
    if (!activeCustomer) {
      return;
    }
    updateCustomerById(activeCustomer.id, (customer) => ({
      ...customer,
      followUpLogs: {
        ...customer.followUpLogs,
        [stepKey]: value,
      },
    }));
  }

  function handleTaskChange(taskId, field, value) {
    if (!activeCustomer) {
      return;
    }
    const immediate = field === "done" || field === "deadline";
    updateCustomerById(
      activeCustomer.id,
      (customer) => ({
        ...customer,
        tasks: {
          ...customer.tasks,
          [taskId]: {
            ...(customer.tasks?.[taskId] || {
              done: false,
              deadline: "",
              note: "",
            }),
            [field]: value,
          },
        },
      }),
      immediate
    );
  }

  function handleExportJson() {
    exportCustomersToJson(customers);
    setNotice({
      type: "success",
      text: `Đã xuất ${customers.length} hồ sơ khách hàng ra file JSON.`,
    });
  }

  async function handleImportJson(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      const imported = await parseCustomersFromJsonFile(file);
      const confirmed = window.confirm(
        `Tìm thấy ${imported.length} khách hàng trong file. Nhập dữ liệu sẽ thay thế danh sách hiện tại của tài khoản này. Tiếp tục?`
      );
      if (!confirmed) {
        return;
      }

      setCustomers(imported);
      setSelectedId(imported[0]?.id || null);
      setSyncState("saving");
      try {
        const synced = await importCustomersToDb(imported);
        setCustomers(synced);
        setSelectedId(synced[0]?.id || null);
        setSyncState("connected");
      } catch (error) {
        if (error?.status === 401) {
          handleSessionExpired(error.message);
          return;
        }
        setSyncState("offline");
      }

      setNotice({
        type: "success",
        text: `Đã khôi phục ${imported.length} khách hàng từ file sao lưu.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Không thể nhập file JSON.",
      });
    }
  }

  async function handleResetSampleData() {
    const existingIds = new Set(customers.map((item) => item.id));
    const missingSamples = SAMPLE_CUSTOMERS.filter(
      (sample) => !existingIds.has(sample.id)
    );
    if (missingSamples.length === 0) {
      setNotice({
        type: "success",
        text: "Các hồ sơ khách hàng mẫu đã có sẵn trong danh sách.",
      });
      return;
    }

    const nextCustomers = [...missingSamples, ...customers];
    setCustomers(nextCustomers);
    setSelectedId(missingSamples[0].id);

    setSyncState("saving");
    try {
      for (const sample of missingSamples) {
        await upsertCustomerInDb(sample);
      }
      setSyncState("connected");
    } catch (error) {
      if (error?.status === 401) {
        handleSessionExpired(error.message);
        return;
      }
      setSyncState("offline");
    }

    setNotice({
      type: "success",
      text: `Đã thêm ${missingSamples.length} hồ sơ khách hàng mẫu.`,
    });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          className="brand-home-btn"
          onClick={handleGoHome}
          title="Trở về trang chủ"
        >
          <img
            src="/logo.webp"
            alt="Logo Đô Thành Sales Checklist"
            className="brand-logo"
          />
          <div className="brand-text">
            <h1>Checklist Sale Xe Tải Đô Thành</h1>
            <p>Quản lý khách hàng, hồ sơ vay & quy trình lăn bánh giao xe</p>
          </div>
        </button>

        <div className="header-actions">
          <button
            type="button"
            className={`sync-indicator sync-indicator-${syncState}`}
            onClick={() => syncFromDatabase(currentUser.id)}
            title="Trạng thái MongoDB — bấm để đồng bộ lại"
          >
            <span className="sync-dot" aria-hidden="true" />
            <span>{SYNC_LABELS[syncState]}</span>
          </button>

          <button
            type="button"
            className={`btn-header ${
              totalAlerts > 0 ? "btn-alerts-urgent" : ""
            }`}
            onClick={() => setTodoModalOpen(true)}
          >
            Việc cần làm ({totalAlerts})
          </button>

          <HeaderUserMenu
            user={currentUser}
            syncLabel={SYNC_LABELS[syncState]}
            syncState={syncState}
            onOpenSettings={handleOpenSettings}
            onLogout={handleLogout}
          />

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={handleImportJson}
          />
        </div>
      </header>

      {activeView === "checklist" && totalAlerts > 0 && !alertBannerDismissed && (
        <div className="alert-banner">
          <span>
            Nhắc việc: có{" "}
            <strong>
              {
                alerts.urgentTasks.filter((item) => item.state === "overdue")
                  .length
              }
            </strong>{" "}
            việc quá hạn,{" "}
            <strong>
              {
                alerts.urgentTasks.filter((item) => item.state === "today")
                  .length
              }
            </strong>{" "}
            việc đến hạn hôm nay và{" "}
            <strong>{alerts.upcomingDeliveries.length}</strong> lịch giao xe sắp
            tới.
          </span>
          <div className="inline-actions">
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => setTodoModalOpen(true)}
            >
              Xem danh sách
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setAlertBannerDismissed(true)}
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className={`notice-bar notice-${notice.type}`}>
          <span>{notice.text}</span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setNotice(null)}
          >
            Đóng
          </button>
        </div>
      )}

      {activeView === "settings" ? (
        <SettingsPage
          initialTab={settingsTab}
          user={currentUser}
          settings={userSettings}
          syncState={syncState}
          syncLabel={SYNC_LABELS[syncState]}
          customersCount={customers.length}
          onBack={() => setActiveView("checklist")}
          onUserUpdated={setCurrentUser}
          onSettingsChange={handleSettingsChange}
          onSyncDatabase={() => syncFromDatabase(currentUser.id)}
          onExportJson={handleExportJson}
          onImportJson={() => fileInputRef.current?.click()}
          onResetSampleData={handleResetSampleData}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
        />
      ) : (
        <main className="app-main">
          <CustomerSidebar
            customers={customers}
            selectedId={selectedId}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            paymentFilter={paymentFilter}
            onSelect={setSelectedId}
            onSearchChange={setSearchQuery}
            onStatusFilterChange={setStatusFilter}
            onPaymentFilterChange={setPaymentFilter}
            onCreateNew={openCreateModal}
          />

          <CustomerDetailPanel
            customer={activeCustomer}
            defaultHideCompleted={userSettings.defaultHideCompleted}
            defaultCollapseLogs={userSettings.defaultCollapseLogs}
            onEditCustomer={() => openEditModal(activeCustomer)}
            onDeleteCustomer={() => handleDeleteCustomer(activeCustomer)}
            onShareCustomer={() => setShareModalOpen(true)}
            onOpenQuoteCalculator={() => setQuoteModalOpen(true)}
            onStatusChange={handleStatusChange}
            onFollowUpChange={handleFollowUpChange}
            onTaskChange={handleTaskChange}
            onNotify={setNotice}
          />
        </main>
      )}

      <CustomerModal
        isOpen={modalOpen}
        initialCustomer={editingCustomer}
        defaultValues={newCustomerDefaults}
        onClose={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
      />

      <ShareCustomerModal
        isOpen={shareModalOpen}
        customer={activeCustomer}
        onClose={() => setShareModalOpen(false)}
        onShare={handleShareCustomer}
        onUnshare={handleUnshareCustomer}
      />

      <QuoteCalculatorModal
        isOpen={quoteModalOpen}
        customer={activeCustomer}
        canEdit={
          !activeCustomer?.accessRole ||
          activeCustomer.accessRole === "owner" ||
          activeCustomer.accessRole === "edit"
        }
        onClose={() => setQuoteModalOpen(false)}
        onApply={handleApplyQuote}
        onNotify={setNotice}
      />

      <TodoAlertsModal
        isOpen={todoModalOpen}
        alerts={alerts}
        onClose={() => setTodoModalOpen(false)}
        onSelectCustomer={(customerId) => {
          setSelectedId(customerId);
          setActiveView("checklist");
        }}
      />
    </div>
  );
}

export default App;
