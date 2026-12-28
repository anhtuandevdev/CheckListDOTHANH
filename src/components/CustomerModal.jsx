import { useEffect, useState } from "react";
import {
  BODY_TYPES,
  CUSTOMER_STATUSES,
  LEAD_CHANNELS,
  OWNER_TYPES,
  PARTNER_BANKS,
  PAYMENT_TYPES,
  PLATE_TYPES,
  TRUCK_MODELS,
  VEHICLE_COLORS,
  VEHICLE_YEARS,
} from "../data/models";
import { createEmptyCustomer } from "../data/sampleCustomers";

function DatalistOptions({ id, options }) {
  return (
    <datalist id={id}>
      {options.map((option) => (
        <option key={option} value={option} />
      ))}
    </datalist>
  );
}

function CustomerModal({
  isOpen,
  initialCustomer,
  defaultValues,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() =>
    initialCustomer
      ? { ...initialCustomer }
      : createEmptyCustomer(defaultValues || {})
  );
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setForm(
      initialCustomer
        ? { ...initialCustomer }
        : createEmptyCustomer(defaultValues || {})
    );
    setError("");
  }, [isOpen, initialCustomer, defaultValues]);

  if (!isOpen) {
    return null;
  }

  const isEditing = Boolean(initialCustomer);
  const showLoanFields = form.paymentType === "installment";

  function handleChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập Họ tên khách hàng hoặc Tên công ty.");
      return;
    }

    const now = new Date().toISOString();
    const normalized = createEmptyCustomer({
      ...form,
      name: trimmedName,
      phone: form.phone.trim(),
      model: form.model.trim() || "DOTHANH IZ50S",
      bankName: showLoanFields ? form.bankName.trim() : "",
      loanAmount: showLoanFields ? form.loanAmount.trim() : "",
      updatedAt: now,
    });

    onSave(normalized);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>{isEditing ? "Cập nhật khách hàng" : "Thêm khách hàng mới"}</h2>
            <p className="modal-subtitle">
              Nhập nhanh thông tin tiếp nhận, có thể tự gõ thêm nếu ngoài danh sách gợi ý.
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <fieldset className="form-section">
            <legend>Thông tin tiếp nhận & Dòng xe</legend>
            <div className="form-grid">
              <label className="field">
                <span>Họ tên / Tên công ty *</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="VD: Anh Long Hiếu / Công ty ABC"
                  autoFocus
                />
              </label>

              <label className="field">
                <span>Số điện thoại / Zalo</span>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="VD: 0909 123 456 hoặc Đang chăm Zalo"
                />
              </label>

              <label className="field">
                <span>Kênh tiếp nhận</span>
                <input
                  type="text"
                  list="lead-channels-list"
                  value={form.channel}
                  onChange={(e) => handleChange("channel", e.target.value)}
                  placeholder="Facebook, Sếp gửi, Zalo..."
                />
              </label>

              <label className="field">
                <span>Tình trạng hiện tại</span>
                <select
                  value={form.status}
                  onChange={(e) => handleChange("status", e.target.value)}
                >
                  {CUSTOMER_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Dòng xe quan tâm</span>
                <input
                  type="text"
                  list="truck-models-list"
                  value={form.model}
                  onChange={(e) => handleChange("model", e.target.value)}
                  placeholder="Chọn hoặc tự gõ dòng xe"
                />
              </label>

              <label className="field">
                <span>Loại thùng</span>
                <input
                  type="text"
                  list="body-types-list"
                  value={form.bodyType}
                  onChange={(e) => handleChange("bodyType", e.target.value)}
                  placeholder="TMB, TK, TL, cánh dơi..."
                />
              </label>

              <label className="field">
                <span>Đời xe</span>
                <input
                  type="text"
                  list="vehicle-years-list"
                  value={form.year}
                  onChange={(e) => handleChange("year", e.target.value)}
                  placeholder="2026, 2024..."
                />
              </label>

              <label className="field">
                <span>Màu xe</span>
                <input
                  type="text"
                  list="vehicle-colors-list"
                  value={form.color}
                  onChange={(e) => handleChange("color", e.target.value)}
                  placeholder="Trắng, Xanh, Đổi màu..."
                />
              </label>
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>Pháp lý, Đăng ký & Thanh toán</legend>
            <div className="form-grid">
              <label className="field">
                <span>Hình thức đứng tên</span>
                <select
                  value={form.ownerType}
                  onChange={(e) => handleChange("ownerType", e.target.value)}
                >
                  {OWNER_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Biển số dự kiến</span>
                <select
                  value={form.plateType}
                  onChange={(e) => handleChange("plateType", e.target.value)}
                >
                  {PLATE_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Tỉnh / Thành đăng ký</span>
                <input
                  type="text"
                  value={form.province}
                  onChange={(e) => handleChange("province", e.target.value)}
                  placeholder="VD: TP.HCM, Đồng Nai, Bình Dương..."
                />
              </label>

              <label className="field">
                <span>Thường trú / Tạm trú</span>
                <input
                  type="text"
                  value={form.residenceNote}
                  onChange={(e) => handleChange("residenceNote", e.target.value)}
                  placeholder="VD: Thường trú Thanh Hóa, tạm trú HCM"
                />
              </label>

              <label className="field">
                <span>Hình thức thanh toán</span>
                <select
                  value={form.paymentType}
                  onChange={(e) => handleChange("paymentType", e.target.value)}
                >
                  {PAYMENT_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              {showLoanFields && (
                <>
                  <label className="field">
                    <span>Ngân hàng vay</span>
                    <input
                      type="text"
                      list="partner-banks-list"
                      value={form.bankName}
                      onChange={(e) => handleChange("bankName", e.target.value)}
                      placeholder="VPBank, TPBank, Nam Á..."
                    />
                  </label>

                  <label className="field">
                    <span>Số tiền dự kiến vay</span>
                    <input
                      type="text"
                      value={form.loanAmount}
                      onChange={(e) => handleChange("loanAmount", e.target.value)}
                      placeholder="VD: 280tr"
                    />
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>Báo giá, Thời gian & Ghi chú</legend>
            <div className="form-grid">
              <label className="field">
                <span>Giá lăn bánh báo khách</span>
                <input
                  type="text"
                  value={form.quotedPrice}
                  onChange={(e) => handleChange("quotedPrice", e.target.value)}
                  placeholder="VD: 358tr"
                />
              </label>

              <label className="field">
                <span>Quà tặng kèm</span>
                <input
                  type="text"
                  value={form.gifts}
                  onChange={(e) => handleChange("gifts", e.target.value)}
                  placeholder="BH thân vỏ, bao da tay lái, 10L dầu..."
                />
              </label>

              <label className="field">
                <span>Ngày đặt cọc</span>
                <input
                  type="date"
                  value={form.depositDate}
                  onChange={(e) => handleChange("depositDate", e.target.value)}
                />
              </label>

              <label className="field">
                <span>Ngày dự kiến giao xe</span>
                <input
                  type="date"
                  value={form.expectedDeliveryDate}
                  onChange={(e) =>
                    handleChange("expectedDeliveryDate", e.target.value)
                  }
                />
              </label>

              <label className="field field-full">
                <span>Ghi chú chung</span>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  placeholder="Lưu ý riêng về hồ sơ, đóng thùng, người đứng tên..."
                />
              </label>
            </div>
          </fieldset>

          <DatalistOptions id="lead-channels-list" options={LEAD_CHANNELS} />
          <DatalistOptions id="truck-models-list" options={TRUCK_MODELS} />
          <DatalistOptions id="body-types-list" options={BODY_TYPES} />
          <DatalistOptions id="vehicle-years-list" options={VEHICLE_YEARS} />
          <DatalistOptions id="vehicle-colors-list" options={VEHICLE_COLORS} />
          <DatalistOptions id="partner-banks-list" options={PARTNER_BANKS} />

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn-primary btn-auto">
              {isEditing ? "Lưu thay đổi" : "Tạo hồ sơ khách hàng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CustomerModal;
