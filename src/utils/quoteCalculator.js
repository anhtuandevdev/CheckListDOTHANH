export function formatVnd(amount) {
  const num = Math.round(Number(amount) || 0);
  return `${num.toLocaleString("vi-VN")} đ`;
}

export function formatShortMillions(amount) {
  const num = Number(amount) || 0;
  if (num <= 0) {
    return "";
  }
  const millions = num / 1000000;
  const rounded = Number.isInteger(millions)
    ? String(millions)
    : millions.toFixed(1).replace(/\.0$/, "");
  return `${rounded}tr`;
}

function inferBankPercent(bankName = "") {
  const match = String(bankName).match(/(\d+)\s*%/);
  if (match) {
    return Number(match[1]);
  }
  if (bankName.toLowerCase().includes("tp")) {
    return 60;
  }
  if (bankName.toLowerCase().includes("vp")) {
    return 75;
  }
  return 80;
}

function inferRegion(province = "") {
  const lower = String(province).toLowerCase();
  if (
    lower.includes("hcm") ||
    lower.includes("hồ chí minh") ||
    lower.includes("sài gòn") ||
    lower.includes("hà nội") ||
    lower.includes("hn")
  ) {
    return "major_city";
  }
  return "province";
}

export function createDefaultQuoteConfig(customer = {}) {
  const saved = customer.quoteConfig || {};
  const region = saved.region || inferRegion(customer.province);
  const defaultPlateFee = region === "major_city" ? 350000 : 100000;

  return {
    vehiclePrice: Number(saved.vehiclePrice) || 340000000,
    discount: Number(saved.discount) || 0,
    taxBasePrice: Number(saved.taxBasePrice) || 0,
    taxRatePercent:
      saved.taxRatePercent !== undefined ? Number(saved.taxRatePercent) : 2,
    region,
    plateFee:
      saved.plateFee !== undefined ? Number(saved.plateFee) : defaultPlateFee,
    policeServiceFee:
      saved.policeServiceFee !== undefined
        ? Number(saved.policeServiceFee)
        : 1000000,
    inspectionFee:
      saved.inspectionFee !== undefined ? Number(saved.inspectionFee) : 70000,
    roadFee:
      saved.roadFee !== undefined ? Number(saved.roadFee) : 2160000,
    tndsInsurance:
      saved.tndsInsurance !== undefined ? Number(saved.tndsInsurance) : 1000000,
    accessoriesFee:
      saved.accessoriesFee !== undefined
        ? Number(saved.accessoriesFee)
        : 500000,
    driverTrainingFee:
      saved.driverTrainingFee !== undefined
        ? Number(saved.driverTrainingFee)
        : 0,
    yellowPlateCoopFee:
      saved.yellowPlateCoopFee !== undefined
        ? Number(saved.yellowPlateCoopFee)
        : 700000,
    yellowPlateGpsFee:
      saved.yellowPlateGpsFee !== undefined
        ? Number(saved.yellowPlateGpsFee)
        : 1500000,
    hullInsuranceFee:
      saved.hullInsuranceFee !== undefined
        ? Number(saved.hullInsuranceFee)
        : 5000000,
    hullInsuranceGifted: Boolean(saved.hullInsuranceGifted),
    paymentType:
      saved.paymentType ||
      (customer.paymentType === "cash" ? "cash" : "installment"),
    plateType: saved.plateType || customer.plateType || "white",
    bankName: saved.bankName || customer.bankName || "Nam Á Bank (80%)",
    loanPercent:
      saved.loanPercent !== undefined
        ? Number(saved.loanPercent)
        : inferBankPercent(saved.bankName || customer.bankName),
    annualInterestRate:
      saved.annualInterestRate !== undefined
        ? Number(saved.annualInterestRate)
        : 9.5,
    loanMonths:
      saved.loanMonths !== undefined ? Number(saved.loanMonths) : 60,
    depositAmount:
      saved.depositAmount !== undefined
        ? Number(saved.depositAmount)
        : 15000000,
  };
}

export function calculateQuoteSummary(config) {
  const netVehiclePrice = Math.max(
    0,
    (Number(config.vehiclePrice) || 0) - (Number(config.discount) || 0)
  );
  const taxBasis =
    Number(config.taxBasePrice) > 0
      ? Number(config.taxBasePrice)
      : netVehiclePrice;
  const registrationTax = Math.round(
    taxBasis * ((Number(config.taxRatePercent) || 0) / 100)
  );

  const isYellowPlate = config.plateType === "yellow";
  const yellowPlateFees = isYellowPlate
    ? (Number(config.yellowPlateCoopFee) || 0) +
      (Number(config.yellowPlateGpsFee) || 0)
    : 0;

  const hullInsuranceCharged = config.hullInsuranceGifted
    ? 0
    : Number(config.hullInsuranceFee) || 0;

  const registrationAndOtherFees =
    registrationTax +
    (Number(config.plateFee) || 0) +
    (Number(config.policeServiceFee) || 0) +
    (Number(config.inspectionFee) || 0) +
    (Number(config.roadFee) || 0) +
    (Number(config.tndsInsurance) || 0) +
    (Number(config.accessoriesFee) || 0) +
    (Number(config.driverTrainingFee) || 0) +
    yellowPlateFees +
    hullInsuranceCharged;

  const totalOnRoad = netVehiclePrice + registrationAndOtherFees;
  const depositAmount = Math.max(0, Number(config.depositAmount) || 0);

  if (config.paymentType === "installment") {
    const clampedPercent = Math.min(
      90,
      Math.max(0, Number(config.loanPercent) || 0)
    );
    const loanAmount = Math.round(netVehiclePrice * (clampedPercent / 100));
    const vehicleCounterpart = Math.max(0, netVehiclePrice - loanAmount);
    const totalCashNeeded = vehicleCounterpart + registrationAndOtherFees;
    const stage2Payment = Math.max(0, totalCashNeeded - depositAmount);

    const months = Math.max(1, Math.round(Number(config.loanMonths) || 60));
    const monthlyRate =
      Math.max(0, Number(config.annualInterestRate) || 0) / 100 / 12;
    const monthlyPrincipal = loanAmount / months;
    const firstMonthInterest = loanAmount * monthlyRate;
    const firstMonthPayment = Math.round(monthlyPrincipal + firstMonthInterest);
    const lastMonthPayment = Math.round(
      monthlyPrincipal + monthlyPrincipal * monthlyRate
    );
    const averageMonthlyPayment = Math.round(
      (firstMonthPayment + lastMonthPayment) / 2
    );

    return {
      netVehiclePrice,
      registrationTax,
      yellowPlateFees,
      hullInsuranceCharged,
      registrationAndOtherFees,
      totalOnRoad,
      depositAmount,
      loanAmount,
      vehicleCounterpart,
      totalCashNeeded,
      stage2Payment,
      stage3BankDisbursement: loanAmount,
      firstMonthPayment,
      averageMonthlyPayment,
      months,
    };
  }

  const seventyPercentVehicle = Math.round(netVehiclePrice * 0.7);
  const stage2Payment = Math.max(
    0,
    seventyPercentVehicle + registrationAndOtherFees - depositAmount
  );
  const stage3CashPayment = Math.max(
    0,
    netVehiclePrice - seventyPercentVehicle
  );

  return {
    netVehiclePrice,
    registrationTax,
    yellowPlateFees,
    hullInsuranceCharged,
    registrationAndOtherFees,
    totalOnRoad,
    depositAmount,
    loanAmount: 0,
    vehicleCounterpart: netVehiclePrice,
    totalCashNeeded: totalOnRoad,
    stage2Payment,
    stage3CashPayment,
    firstMonthPayment: 0,
    averageMonthlyPayment: 0,
    months: 0,
  };
}

export function formatDetailedQuoteForZalo(customer, config, summary) {
  const plateText =
    config.plateType === "yellow"
      ? "Biển vàng (KDVT)"
      : "Biển trắng (Không KDVT)";
  const lines = [
    `BÁO GIÁ LĂN BÁNH XE TẢI ĐÔ THÀNH`,
    `Khách hàng: ${customer.name || "Quý khách"}`,
    `Dòng xe: ${customer.model || "-"}${
      customer.bodyType ? ` · ${customer.bodyType}` : ""
    }${customer.color ? ` · Màu ${customer.color}` : ""}`,
    `Khu vực & Biển số: ${customer.province || "-"} · ${plateText}`,
    `1. Giá xe & thùng (sau giảm): ${formatVnd(summary.netVehiclePrice)}`,
    `2. Thuế trước bạ (${config.taxRatePercent}%): ${formatVnd(
      summary.registrationTax
    )}`,
    `3. Đăng ký, đăng kiểm, bảo hiểm & chi phí khác: ${formatVnd(
      summary.registrationAndOtherFees - summary.registrationTax
    )}`,
    `=> TỔNG LĂN BÁNH: ${formatVnd(summary.totalOnRoad)} (${formatShortMillions(
      summary.totalOnRoad
    )})`,
  ];

  if (config.paymentType === "installment") {
    lines.push(
      `Phương án vay (${config.bankName} - ${config.loanPercent}%):`,
      `- Ngân hàng cho vay: ${formatVnd(summary.loanAmount)} (${formatShortMillions(
        summary.loanAmount
      )})`,
      `- Tổng tiền mặt đối ứng cần chuẩn bị: ${formatVnd(
        summary.totalCashNeeded
      )}`,
      `  + Đợt 1 đặt cọc: ${formatVnd(summary.depositAmount)}`,
      `  + Đợt 2 đối ứng & phí ĐK trước khi xuất hóa đơn: ${formatVnd(
        summary.stage2Payment
      )}`,
      `- Dự kiến góp (${summary.months} tháng, ~${config.annualInterestRate}%/năm): tháng đầu ~${formatVnd(
        summary.firstMonthPayment
      )} (trung bình ~${formatVnd(summary.averageMonthlyPayment)}/tháng)`
    );
  } else {
    lines.push(
      `Phương án Trả thẳng (3 đợt):`,
      `- Đợt 1 đặt cọc: ${formatVnd(summary.depositAmount)}`,
      `- Đợt 2 (70% xe + phí ĐK trước xuất hóa đơn): ${formatVnd(
        summary.stage2Payment
      )}`,
      `- Đợt 3 còn lại trước khi xuất xe: ${formatVnd(
        summary.stage3CashPayment
      )}`
    );
  }

  if (customer.gifts || config.hullInsuranceGifted) {
    const giftParts = [
      config.hullInsuranceGifted ? "Tặng bảo hiểm thân vỏ" : "",
      customer.gifts || "",
    ]
      .filter(Boolean)
      .join(", ");
    lines.push(`Quà tặng kèm: ${giftParts}`);
  }

  return lines.join("\n");
}
