import { SAMPLE_CUSTOMERS, normalizeCustomer } from "../data/sampleCustomers";

const STORAGE_KEY = "dothanh_sales_checklist_v1";

function getStorageKey(userId) {
  return userId ? `${STORAGE_KEY}_${userId}` : STORAGE_KEY;
}

export function loadCustomers(userId = null) {
  const key = getStorageKey(userId);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      saveCustomers(SAMPLE_CUSTOMERS, userId);
      return SAMPLE_CUSTOMERS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SAMPLE_CUSTOMERS;
    }
    return parsed.map(normalizeCustomer);
  } catch {
    return SAMPLE_CUSTOMERS;
  }
}

export function saveCustomers(customers, userId = null) {
  const key = getStorageKey(userId);
  try {
    window.localStorage.setItem(key, JSON.stringify(customers));
    return true;
  } catch {
    return false;
  }
}

export function exportCustomersToJson(customers) {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    customers,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const datePart = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `checklist-dothanh-${datePart}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCustomersFromJsonFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("Chưa chọn file sao lưu."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const list = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.customers)
          ? parsed.customers
          : null;

        if (!list) {
          reject(new Error("File JSON không đúng định dạng danh sách khách hàng."));
          return;
        }
        resolve(list.map(normalizeCustomer));
      } catch {
        reject(new Error("Không thể đọc nội dung file JSON. Vui lòng kiểm tra lại."));
      }
    };
    reader.onerror = () => {
      reject(new Error("Lỗi khi đọc file từ thiết bị."));
    };
    reader.readAsText(file, "utf-8");
  });
}
