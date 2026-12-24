import {
  getChecklistProgress,
  getVisibleStagesForCustomer,
} from "../data/checklistTemplate";
import {
  CUSTOMER_STATUSES,
  PAYMENT_TYPES,
  PLATE_TYPES,
} from "../data/models";

const STATUS_LABEL_MAP = Object.fromEntries(
  CUSTOMER_STATUSES.map((item) => [item.value, item.label])
);
const PAYMENT_LABEL_MAP = Object.fromEntries(
  PAYMENT_TYPES.map((item) => [item.value, item.label])
);
const PLATE_LABEL_MAP = Object.fromEntries(
  PLATE_TYPES.map((item) => [item.value, item.label])
);

export function formatQuoteSummary(customer) {
  const address = customer.residenceNote
    ? `${customer.province || ""} (${customer.residenceNote})`.trim()
    : customer.province || "Chưa cập nhật";
  const paymentText =
    customer.paymentType === "installment" && customer.bankName
      ? `${PAYMENT_LABEL_MAP[customer.paymentType]} - ${customer.bankName}${
          customer.loanAmount ? ` (${customer.loanAmount})` : ""
        }`
      : PAYMENT_LABEL_MAP[customer.paymentType] || "Chưa chốt";
  const vehicleLine = [
    customer.model,
    customer.bodyType,
    customer.color,
    customer.year ? `đời ${customer.year}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const lines = [
    `Khách hàng: ${customer.name}`,
    `Địa chỉ: ${address}`,
    `Mua xe: ${paymentText}`,
    `Loại xe: ${vehicleLine}`,
    `Biển số dự kiến: ${PLATE_LABEL_MAP[customer.plateType] || "-"}`,
    `Giá lăn bánh: ${customer.quotedPrice || "Chưa báo giá"}`,
    `Quà tặng: ${customer.gifts || "Theo chương trình hiện hành"}`,
  ];

  return lines.join("\n");
}

export function formatProgressSummary(customer) {
  const progress = getChecklistProgress(customer);
  const visibleStages = getVisibleStagesForCustomer(customer);
  const tasks = customer.tasks || {};
  const pendingItems = [];

  for (const stage of visibleStages) {
    for (const item of stage.items) {
      if (!tasks[item.id]?.done) {
        pendingItems.push(`- ${item.title}`);
      }
    }
  }

  const followUps = [
    customer.followUpLogs?.step1 && `  + Lần 1: ${customer.followUpLogs.step1}`,
    customer.followUpLogs?.step2 && `  + Lần 2: ${customer.followUpLogs.step2}`,
    customer.followUpLogs?.step3 && `  + Lần 3: ${customer.followUpLogs.step3}`,
    customer.followUpLogs?.step4 && `  + Lần 4: ${customer.followUpLogs.step4}`,
  ].filter(Boolean);

  const lines = [
    `HỒ SƠ KHÁCH HÀNG: ${customer.name}`,
    `SĐT/Kênh: ${customer.phone || "Chưa có SĐT"} (${customer.channel || "-"})`,
    `Xe: ${customer.model} · ${customer.bodyType || "-"} · ${customer.color || "-"}`,
    `Thanh toán: ${PAYMENT_LABEL_MAP[customer.paymentType] || "-"} · ${
      PLATE_LABEL_MAP[customer.plateType] || "-"
    }`,
    `Tình trạng: ${STATUS_LABEL_MAP[customer.status] || customer.status}`,
    `Tiến độ checklist: ${progress.completed}/${progress.total} (${progress.percent}%)`,
  ];

  if (customer.depositDate || customer.expectedDeliveryDate) {
    lines.push(
      `Mốc thời gian: Cọc ${customer.depositDate || "-"} | Giao dự kiến ${
        customer.expectedDeliveryDate || "-"
      }`
    );
  }

  if (followUps.length > 0) {
    lines.push("Nhật ký tư vấn:");
    lines.push(...followUps);
  }

  if (pendingItems.length > 0) {
    lines.push("Đầu việc còn lại (tối đa 5 mục tiếp theo):");
    lines.push(...pendingItems.slice(0, 5));
  } else {
    lines.push("Đã hoàn thành toàn bộ đầu việc.");
  }

  return lines.join("\n");
}

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}
