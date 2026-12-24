import { useEffect, useMemo, useState } from "react";
import { PARTNER_BANKS } from "../data/models";
import { copyTextToClipboard } from "../utils/clipboard";
import {
  calculateQuoteSummary,
  createDefaultQuoteConfig,
  formatDetailedQuoteForZalo,
  formatShortMillions,
  formatVnd,
} from "../utils/quoteCalculator";

function NumberField({ label, value, onChange, step = 100000, min = 0, hint }) {
  return (
    <label className="field">
      <div className="field-label-row">
        <span>{label}</span>
        <span className="field-value-preview">{formatVnd(value)}</span>
      </div>
      <input
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function QuoteCalculatorModal({
  isOpen,
  customer,
  canEdit,
  onClose,
  onApply,
  onNotify,
}) {
  const [config, setConfig] = useState(() =>
    createDefaultQuoteConfig(customer || {})
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || !customer) {
      return;
    }
    setConfig(createDefaultQuoteConfig(customer));
    setCopied(false);
  }, [isOpen, customer]);

  const summary = useMemo(() => calculateQuoteSummary(config), [config]);

  if (!isOpen || !customer) {
    return null;
  }

  function updateField(field, value) {
    setConfig((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function handleRegionChange(nextRegion) {
    setConfig((prev) => ({
      ...prev,
      region: nextRegion,
      plateFee: nextRegion === "major_city" ? 350000 : 100000,
    }));
  }

  function handleBankChange(nextBank) {
    const match = nextBank.match(/(\d+)\s*%/);
    setConfig((prev) => ({
      ...prev,
      bankName: nextBank,
      loanPercent: match ? Number(match[1]) : prev.loanPercent,
    }));
  }

  function handleResetDefaults() {
    setConfig(
      createDefaultQuoteConfig({
        ...customer,
        quoteConfig: null,
      })
    );
  }

  async function handleCopyZalo() {
    const text = formatDetailedQuoteForZalo(customer, config, summary);
    try {
      await copyTextToClipboard(text);
      setCopied(true);
      onNotify?.({
        type: "success",
        text: "Đã copy bảng tính lăn bánh chi tiết vào bộ nhớ tạm.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.({
        type: "error",
        text: "Không thể copy tự động trên trình duyệt này.",
      });
    }
  }

  function handleApplyToCustomer() {
    onApply(customer.id, { config, summary });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <div>
            <h2>Máy tính Giá lăn bánh & Dự toán Trả góp</h2>
            <p className="modal-subtitle">
              {customer.name} · {customer.model}
              {customer.bodyType ? ` · ${customer.bodyType}` : ""}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>

        <div className="calc-layout">
          <div className="calc-inputs">
            <div className="form-section">
              <div className="calc-section-title">1. Giá xe & Thuế trước bạ</div>
              <div className="form-grid">
                <NumberField
                  label="Giá xe + thùng (xuất hóa đơn)"
                  value={config.vehiclePrice}
                  step={1000000}
                  onChange={(val) => updateField("vehiclePrice", val)}
                />
                <NumberField
                  label="Giảm giá / Khuyến mãi"
                  value={config.discount}
                  step={500000}
                  onChange={(val) => updateField("discount", val)}
                />
                <NumberField
                  label="Giá tính thuế BTC (nếu khác HĐ)"
                  value={config.taxBasePrice}
                  step={1000000}
                  hint="Để 0 nếu tính thuế theo đúng giá hóa đơn"
                  onChange={(val) => updateField("taxBasePrice", val)}
                />
                <label className="field">
                  <span>Thuế trước bạ (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={config.taxRatePercent}
                    onChange={(e) =>
                      updateField(
                        "taxRatePercent",
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                  />
                </label>
              </div>
            </div>

            <div className="form-section">
              <div className="calc-section-title">
                2. Phí đăng ký, đăng kiểm & Biển số
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Khu vực ra biển</span>
                  <select
                    value={config.region}
                    onChange={(e) => handleRegionChange(e.target.value)}
                  >
                    <option value="major_city">Hà Nội / TP.HCM (350k)</option>
                    <option value="province">Tỉnh thành khác (100k)</option>
                  </select>
                </label>

                <label className="field">
                  <span>Loại biển số</span>
                  <select
                    value={config.plateType}
                    onChange={(e) => updateField("plateType", e.target.value)}
                  >
                    <option value="white">Biển trắng (Không KDVT)</option>
                    <option value="yellow">Biển vàng (KDVT)</option>
                  </select>
                </label>

                <NumberField
                  label="Lệ phí biển số"
                  value={config.plateFee}
                  step={50000}
                  onChange={(val) => updateField("plateFee", val)}
                />
                <NumberField
                  label="Phí dịch vụ công an"
                  value={config.policeServiceFee}
                  step={100000}
                  onChange={(val) => updateField("policeServiceFee", val)}
                />
                <NumberField
                  label="Đăng kiểm (tem / hồ sơ)"
                  value={config.inspectionFee}
                  step={10000}
                  onChange={(val) => updateField("inspectionFee", val)}
                />
                <NumberField
                  label="Phí sử dụng đường bộ"
                  value={config.roadFee}
                  step={100000}
                  onChange={(val) => updateField("roadFee", val)}
                />
                <NumberField
                  label="Bảo hiểm TNDS bắt buộc"
                  value={config.tndsInsurance}
                  step={50000}
                  onChange={(val) => updateField("tndsInsurance", val)}
                />
                <NumberField
                  label="Phát sinh (decal, mica, bao da, lót sàn)"
                  value={config.accessoriesFee}
                  step={50000}
                  onChange={(val) => updateField("accessoriesFee", val)}
                />
                <NumberField
                  label="Thẻ tập huấn nghiệp vụ tài xế"
                  value={config.driverTrainingFee}
                  step={100000}
                  onChange={(val) => updateField("driverTrainingFee", val)}
                />

                {config.plateType === "yellow" && (
                  <>
                    <NumberField
                      label="Hợp đồng Hợp tác xã (HTX)"
                      value={config.yellowPlateCoopFee}
                      step={50000}
                      onChange={(val) => updateField("yellowPlateCoopFee", val)}
                    />
                    <NumberField
                      label="Gắn GPS, thẻ tài xế & phù hiệu"
                      value={config.yellowPlateGpsFee}
                      step={100000}
                      onChange={(val) => updateField("yellowPlateGpsFee", val)}
                    />
                  </>
                )}
              </div>
            </div>

            <div className="form-section">
              <div className="calc-section-title">
                3. Bảo hiểm thân vỏ & Phương án thanh toán
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Hình thức thanh toán</span>
                  <select
                    value={config.paymentType}
                    onChange={(e) => updateField("paymentType", e.target.value)}
                  >
                    <option value="installment">Vay trả góp ngân hàng</option>
                    <option value="cash">Trả thẳng (Tiền mặt)</option>
                  </select>
                </label>

                <NumberField
                  label="Tiền đặt cọc (Đợt 1)"
                  value={config.depositAmount}
                  step={1000000}
                  onChange={(val) => updateField("depositAmount", val)}
                />

                <NumberField
                  label="Bảo hiểm tự nguyện (thân vỏ)"
                  value={config.hullInsuranceFee}
                  step={500000}
                  hint={
                    config.paymentType === "installment"
                      ? "Bắt buộc có bảo hiểm thân vỏ khi vay ngân hàng"
                      : ""
                  }
                  onChange={(val) => updateField("hullInsuranceFee", val)}
                />

                <label className="field calc-checkbox-field">
                  <span>Tùy chọn bảo hiểm thân vỏ</span>
                  <div className="toggle-label">
                    <input
                      type="checkbox"
                      checked={config.hullInsuranceGifted}
                      onChange={(e) =>
                        updateField("hullInsuranceGifted", e.target.checked)
                      }
                    />
                    <span>Tặng khách (không cộng vào tiền khách trả)</span>
                  </div>
                </label>

                {config.paymentType === "installment" && (
                  <>
                    <label className="field">
                      <span>Ngân hàng vay</span>
                      <input
                        type="text"
                        list="calc-partner-banks"
                        value={config.bankName}
                        onChange={(e) => handleBankChange(e.target.value)}
                      />
                    </label>

                    <label className="field">
                      <span>Tỷ lệ vay (%)</span>
                      <input
                        type="number"
                        min={10}
                        max={90}
                        step={5}
                        value={config.loanPercent}
                        onChange={(e) =>
                          updateField(
                            "loanPercent",
                            Math.min(90, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                      />
                    </label>

                    <label className="field">
                      <span>Lãi suất dự kiến (%/năm)</span>
                      <input
                        type="number"
                        min={0}
                        max={30}
                        step={0.1}
                        value={config.annualInterestRate}
                        onChange={(e) =>
                          updateField(
                            "annualInterestRate",
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                      />
                    </label>

                    <label className="field">
                      <span>Thời hạn vay (tháng)</span>
                      <input
                        type="number"
                        min={6}
                        max={96}
                        step={6}
                        value={config.loanMonths}
                        onChange={(e) =>
                          updateField(
                            "loanMonths",
                            Math.max(1, Number(e.target.value) || 1)
                          )
                        }
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>

          <aside className="calc-summary">
            <div className="calc-total-box">
              <span className="calc-total-label">TỔNG GIÁ LĂN BÁNH</span>
              <strong className="calc-total-value">
                {formatVnd(summary.totalOnRoad)}
              </strong>
              <span className="calc-total-short">
                (~{formatShortMillions(summary.totalOnRoad)})
              </span>
            </div>

            <div className="calc-breakdown">
              <div className="calc-row">
                <span>Giá xe sau giảm</span>
                <strong>{formatVnd(summary.netVehiclePrice)}</strong>
              </div>
              <div className="calc-row">
                <span>Thuế trước bạ ({config.taxRatePercent}%)</span>
                <span>{formatVnd(summary.registrationTax)}</span>
              </div>
              <div className="calc-row">
                <span>Biển số + Dịch vụ CA</span>
                <span>
                  {formatVnd(
                    (Number(config.plateFee) || 0) +
                      (Number(config.policeServiceFee) || 0)
                  )}
                </span>
              </div>
              <div className="calc-row">
                <span>Đăng kiểm + Đường bộ</span>
                <span>
                  {formatVnd(
                    (Number(config.inspectionFee) || 0) +
                      (Number(config.roadFee) || 0)
                  )}
                </span>
              </div>
              <div className="calc-row">
                <span>TNDS + Phát sinh + Tập huấn</span>
                <span>
                  {formatVnd(
                    (Number(config.tndsInsurance) || 0) +
                      (Number(config.accessoriesFee) || 0) +
                      (Number(config.driverTrainingFee) || 0)
                  )}
                </span>
              </div>
              {config.plateType === "yellow" && (
                <div className="calc-row">
                  <span>HTX + GPS / Phù hiệu (Biển vàng)</span>
                  <span>{formatVnd(summary.yellowPlateFees)}</span>
                </div>
              )}
              <div className="calc-row">
                <span>Bảo hiểm thân vỏ</span>
                <span>
                  {config.hullInsuranceGifted
                    ? "Tặng khách (0 đ)"
                    : formatVnd(summary.hullInsuranceCharged)}
                </span>
              </div>
            </div>

            {config.paymentType === "installment" ? (
              <div className="calc-plan-box">
                <h4>Dự toán Trả góp ({config.loanPercent}%)</h4>
                <div className="calc-row">
                  <span>Ngân hàng cho vay</span>
                  <strong>
                    {formatVnd(summary.loanAmount)} (
                    {formatShortMillions(summary.loanAmount)})
                  </strong>
                </div>
                <div className="calc-row">
                  <span>Tổng tiền mặt đối ứng cần có</span>
                  <strong>{formatVnd(summary.totalCashNeeded)}</strong>
                </div>
                <div className="calc-row">
                  <span>Đợt 1: Đặt cọc</span>
                  <span>{formatVnd(summary.depositAmount)}</span>
                </div>
                <div className="calc-row">
                  <span>Đợt 2: Đối ứng + Phí ĐK (trước HĐ)</span>
                  <strong>{formatVnd(summary.stage2Payment)}</strong>
                </div>
                <div className="calc-row">
                  <span>Đợt 3: Bank giải ngân</span>
                  <span>{formatVnd(summary.stage3BankDisbursement)}</span>
                </div>
                <div className="calc-row calc-row-highlight">
                  <span>Góp tháng đầu ({summary.months} tháng)</span>
                  <strong>~{formatVnd(summary.firstMonthPayment)}</strong>
                </div>
                <div className="calc-row">
                  <span>Góp trung bình / tháng</span>
                  <span>~{formatVnd(summary.averageMonthlyPayment)}</span>
                </div>
              </div>
            ) : (
              <div className="calc-plan-box">
                <h4>Thanh toán Trả thẳng (3 đợt)</h4>
                <div className="calc-row">
                  <span>Đợt 1: Đặt cọc</span>
                  <span>{formatVnd(summary.depositAmount)}</span>
                </div>
                <div className="calc-row">
                  <span>Đợt 2: 70% xe + Phí ĐK (trừ cọc)</span>
                  <strong>{formatVnd(summary.stage2Payment)}</strong>
                </div>
                <div className="calc-row">
                  <span>Đợt 3: 30% còn lại (trước xuất xe)</span>
                  <strong>{formatVnd(summary.stage3CashPayment)}</strong>
                </div>
              </div>
            )}

            <div className="calc-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetDefaults}
              >
                Khôi phục mặc định
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCopyZalo}
              >
                {copied ? "Đã copy bảng tính!" : "Copy bảng tính Zalo"}
              </button>
              {canEdit && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleApplyToCustomer}
                >
                  Lưu & Áp dụng vào hồ sơ
                </button>
              )}
            </div>
          </aside>
        </div>

        <datalist id="calc-partner-banks">
          {PARTNER_BANKS.map((bank) => (
            <option key={bank} value={bank} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

export default QuoteCalculatorModal;
