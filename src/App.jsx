import { useState } from "react";

const SAMPLE_CUSTOMERS = [
  {
    id: "kh-1",
    name: "Khách hàng mẫu A",
    phone: "0900 000 001",
    model: "Đô Thành IZ65",
    paymentType: "Trả góp ngân hàng",
  },
];

const SKELETON_STAGES = [
  {
    id: "stage-1",
    title: "1. Tiếp nhận & Tư vấn dòng xe",
    description: "Khung chờ các đầu việc khảo sát nhu cầu, chọn tải trọng và loại thùng.",
  },
  {
    id: "stage-2",
    title: "2. Báo giá & Phương án tài chính",
    description: "Khung chờ các đầu việc báo giá lăn bánh, tư vấn trả thẳng hoặc vay ngân hàng.",
  },
  {
    id: "stage-3",
    title: "3. Ký hợp đồng & Đặt cọc",
    description: "Khung chờ các đầu việc hợp đồng mua bán, thu cọc, đặt xe/đặt đóng thùng.",
  },
  {
    id: "stage-4",
    title: "4. Hồ sơ, Đăng ký & Đăng kiểm",
    description: "Khung chờ các đầu việc xuất hóa đơn, thuế trước bạ, bấm biển số, đăng kiểm.",
  },
  {
    id: "stage-5",
    title: "5. Bàn giao xe & Chăm sóc sau bán",
    description: "Khung chờ các đầu việc nghiệm thu, giao xe, hướng dẫn bảo dưỡng.",
  },
];

function App() {
  const [selectedId, setSelectedId] = useState(SAMPLE_CUSTOMERS[0].id);
  const activeCustomer =
    SAMPLE_CUSTOMERS.find((customer) => customer.id === selectedId) || null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Checklist Sale Xe Tải Đô Thành</h1>
          <p>Khung sườn quản lý đầu việc theo từng khách hàng</p>
        </div>
      </header>

      <main className="app-main">
        <aside className="panel">
          <h2 className="panel-title">Danh sách khách hàng</h2>
          <button type="button" className="btn-primary" disabled>
            + Thêm khách hàng (Bước tiếp theo)
          </button>

          <ul className="customer-list">
            {SAMPLE_CUSTOMERS.map((customer) => (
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
                    {customer.model} · {customer.paymentType}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="panel">
          <h2 className="panel-title">
            {activeCustomer
              ? `Checklist: ${activeCustomer.name} (${activeCustomer.model})`
              : "Chọn một khách hàng"}
          </h2>

          <div className="stage-list">
            {SKELETON_STAGES.map((stage) => (
              <div key={stage.id} className="stage-card">
                <h3>{stage.title}</h3>
                <p>{stage.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
