import { useCallback, useEffect, useRef, useState } from "react";
import CustomerDetailPanel from "./components/CustomerDetailPanel";
import CustomerModal from "./components/CustomerModal";
import CustomerSidebar from "./components/CustomerSidebar";
import {
  deleteCustomerInDb,
  fetchCustomersFromDb,
  importCustomersToDb,
  upsertCustomerInDb,
} from "./utils/customerApi";
import {
  exportCustomersToJson,
  loadCustomers,
  parseCustomersFromJsonFile,
  saveCustomers,
} from "./utils/storage";

const SYNC_LABELS = {
  loading: "MongoDB: Đang tải...",
  saving: "MongoDB: Đang lưu...",
  connected: "MongoDB: Đã đồng bộ",
  offline: "MongoDB: Chưa kết nối (đang lưu tạm)",
};

function App() {
  const [customers, setCustomers] = useState(() => loadCustomers());
  const [selectedId, setSelectedId] = useState(() => customers[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [notice, setNotice] = useState(null);
  const [syncState, setSyncState] = useState("loading");
  const fileInputRef = useRef(null);
  const syncTimersRef = useRef(new Map());

  useEffect(() => {
    saveCustomers(customers);
  }, [customers]);

  const syncFromDatabase = useCallback(async () => {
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
        const localCustomers = loadCustomers();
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
        }
      }
      setSyncState("connected");
    } catch {
      setSyncState("offline");
    }
  }, []);

  useEffect(() => {
    syncFromDatabase();
    return () => {
      for (const timer of syncTimersRef.current.values()) {
        clearTimeout(timer);
      }
      syncTimersRef.current.clear();
    };
  }, [syncFromDatabase]);

  const activeCustomer =
    customers.find((customer) => customer.id === selectedId) || null;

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
      } catch {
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
    } catch {
      setSyncState("offline");
    }

    setNotice({ type: "success", text: `Đã xóa hồ sơ: ${customer.name}` });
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
        `Tìm thấy ${imported.length} khách hàng trong file. Nhập dữ liệu sẽ thay thế danh sách hiện tại trên trình duyệt và MongoDB. Tiếp tục?`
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
      } catch {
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

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Checklist Sale Xe Tải Đô Thành</h1>
          <p>Quản lý khách hàng, hồ sơ vay & quy trình lăn bánh giao xe</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`sync-pill sync-${syncState}`}
            onClick={syncFromDatabase}
            title="Bấm để đồng bộ lại với MongoDB"
          >
            {SYNC_LABELS[syncState]}
          </button>
          <button
            type="button"
            className="btn-header"
            onClick={handleExportJson}
          >
            Xuất sao lưu JSON
          </button>
          <button
            type="button"
            className="btn-header"
            onClick={() => fileInputRef.current?.click()}
          >
            Nhập file JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={handleImportJson}
          />
        </div>
      </header>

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
          onEditCustomer={() => openEditModal(activeCustomer)}
          onDeleteCustomer={() => handleDeleteCustomer(activeCustomer)}
          onStatusChange={handleStatusChange}
          onFollowUpChange={handleFollowUpChange}
          onTaskChange={handleTaskChange}
          onNotify={setNotice}
        />
      </main>

      <CustomerModal
        isOpen={modalOpen}
        initialCustomer={editingCustomer}
        onClose={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
      />
    </div>
  );
}

export default App;
