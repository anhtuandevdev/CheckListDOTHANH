import { useEffect, useState } from "react";
import CustomerModal from "./components/CustomerModal";
import { getVisibleStagesForCustomer } from "./data/checklistTemplate";
import { PAYMENT_TYPES } from "./data/models";
import { loadCustomers, saveCustomers } from "./utils/storage";

function getPaymentLabel(value) {
  return PAYMENT_TYPES.find((item) => item.value === value)?.label || value;
}

function App() {
  const [customers, setCustomers] = useState(() => loadCustomers());
  const [selectedId, setSelectedId] = useState(() => customers[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  useEffect(() => {
    saveCustomers(customers);
  }, [customers]);

  const activeCustomer =
    customers.find((customer) => customer.id === selectedId) || null;
  const visibleStages = activeCustomer
    ? getVisibleStagesForCustomer(activeCustomer)
    : [];

  function openCreateModal() {
    setEditingCustomer(null);
    setModalOpen(true);
  }

  function openEditModal(customer) {
    setEditingCustomer(customer);
    setModalOpen(true);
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
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Checklist Sale Xe Tải Đô Thành</h1>
          <p>Quản lý khách hàng, hồ sơ vay & quy trình lăn bánh giao xe</p>
        </div>
      </header>

      <main className="app-main">
        <aside className="panel">
          <h2 className="panel-title">Danh sách khách hàng</h2>
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            + Thêm khách hàng
          </button>

          <ul className="customer-list">
            {customers.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  className={`customer-item ${
                    customer.id === selectedId ? "active" : ""
                  }`}
                  onClick={() => setSelectedId(customer.id)}
                >
                  <span className="customer-name">{customer.name}</span>
                  <span className="customer-meta">
                    {customer.model} · {getPaymentLabel(customer.paymentType)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              {activeCustomer
                ? `Checklist: ${activeCustomer.name} (${activeCustomer.model})`
                : "Chọn một khách hàng"}
            </h2>
            {activeCustomer && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => openEditModal(activeCustomer)}
              >
                Sửa thông tin
              </button>
            )}
          </div>

          <div className="stage-list">
            {visibleStages.map((stage) => (
              <div key={stage.id} className="stage-card">
                <h3>
                  {stage.title} ({stage.items.length} đầu việc)
                </h3>
                <p>{stage.description}</p>
              </div>
            ))}
          </div>
        </section>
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
