import { buildInitialTaskState } from "./checklistTemplate";

export function createEmptyCustomer(overrides = {}) {
  const now = new Date().toISOString();
  const base = {
    id: `kh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    channel: "Facebook",
    phone: "",
    model: "DOTHANH IZ50S",
    bodyType: "TMB (Thùng mui bạt)",
    year: "2026",
    color: "Trắng",
    province: "TP.HCM",
    residenceNote: "",
    plateType: "white",
    ownerType: "individual_married",
    paymentType: "installment",
    bankName: "Nam Á Bank (80%)",
    loanAmount: "",
    quotedPrice: "",
    gifts: "Bảo hiểm thân vỏ, bao da tay lái, decal mica biển số, 10 lít dầu",
    depositDate: "",
    expectedDeliveryDate: "",
    status: "consulting",
    followUpLogs: {
      step1: "",
      step2: "",
      step3: "",
      step4: "",
    },
    notes: "",
    ownerName: "",
    ownerEmail: "",
    sharedWith: [],
    accessRole: "owner",
    quoteConfig: null,
    createdAt: now,
    updatedAt: now,
  };

  const merged = {
    ...base,
    ...overrides,
    sharedWith: Array.isArray(overrides.sharedWith) ? overrides.sharedWith : [],
    quoteConfig:
      overrides.quoteConfig && typeof overrides.quoteConfig === "object"
        ? overrides.quoteConfig
        : null,
    followUpLogs: {
      ...base.followUpLogs,
      ...(overrides.followUpLogs || {}),
    },
  };

  return {
    ...merged,
    tasks: buildInitialTaskState(overrides.tasks),
  };
}

export function normalizeCustomer(raw) {
  if (!raw || typeof raw !== "object") {
    return createEmptyCustomer();
  }
  return createEmptyCustomer({
    ...raw,
    id: raw.id ? String(raw.id) : undefined,
    name: typeof raw.name === "string" ? raw.name : "",
    phone: typeof raw.phone === "string" ? raw.phone : "",
  });
}

export const SAMPLE_CUSTOMERS = [
  createEmptyCustomer({
    id: "kh-sample-1",
    name: "Anh B (Mẫu Trả góp - Biển vàng)",
    channel: "Facebook",
    phone: "0900 000 001",
    model: "DOTHANH IZ50S",
    bodyType: "TMB (Thùng mui bạt)",
    year: "2026",
    color: "Xanh",
    province: "TP.HCM",
    residenceNote: "Thường trú TP.HCM (Q12)",
    plateType: "yellow",
    ownerType: "individual_married",
    paymentType: "installment",
    bankName: "Nam Á Bank (80%)",
    loanAmount: "280tr",
    quotedPrice: "358tr",
    gifts: "Bảo hiểm thân vỏ, bao da tay lái, decal mica biển số, 10 lít dầu",
    depositDate: "2026-12-20",
    expectedDeliveryDate: "2026-12-30",
    status: "waiting_bank",
    followUpLogs: {
      step1: "Tư vấn thông số + gửi hình ảnh IZ50S TMB xanh",
      step2: "Báo giá lăn bánh 358tr, tính vay Nam Á 80%",
      step3: "Xin CCCD 2 vợ chồng + ĐKKH check CIC",
      step4: "Đã cọc, chờ thông báo cho vay",
    },
    notes: "Cần gắn GPS + ký hợp đồng HTX trước khi ra công an bấm biển vàng.",
    tasks: {
      "s1-specs": { done: true, deadline: "", note: "Đã gửi qua Zalo" },
      "s1-config": { done: true, deadline: "", note: "IZ50S TMB Xanh 2026" },
      "s1-residence": { done: true, deadline: "", note: "Biển vàng TP.HCM" },
      "s1-quote": { done: true, deadline: "", note: "358tr" },
      "s1-loan-calc": { done: true, deadline: "", note: "Nam Á 80%" },
      "s2-cic-married": { done: true, deadline: "", note: "CIC sạch" },
      "s3-sign-contract": { done: true, deadline: "", note: "" },
      "s3-deposit-l1": { done: true, deadline: "2026-12-20", note: "Cọc 15tr" },
    },
  }),
  createEmptyCustomer({
    id: "kh-sample-2",
    name: "Chị M (Mẫu Trả thẳng - Biển trắng)",
    channel: "Sếp gửi",
    phone: "0900 000 002",
    model: "DOTHANH IZ45S",
    bodyType: "TK (Thùng kín)",
    year: "2026",
    color: "Trắng",
    province: "Đồng Nai",
    residenceNote: "Long Thành, Đồng Nai",
    plateType: "white",
    ownerType: "company",
    paymentType: "cash",
    bankName: "",
    loanAmount: "",
    quotedPrice: "355tr",
    gifts: "Bao da tay lái, decal mica biển số, 10 lít dầu",
    depositDate: "2026-12-22",
    expectedDeliveryDate: "2026-12-28",
    status: "processing",
    followUpLogs: {
      step1: "Tư vấn xe IZ45S thùng kín, gửi hình",
      step2: "Chốt giá 355tr + quà tặng, gửi vị trí showroom",
      step3: "Đã thu cọc và ký HĐMB công ty",
      step4: "",
    },
    notes: "Khách công ty, nhớ lấy GPKD + 2 giấy ủy quyền có mộc khi đi bấm biển.",
    tasks: {
      "s1-specs": { done: true, deadline: "", note: "" },
      "s1-config": { done: true, deadline: "", note: "" },
      "s1-residence": { done: true, deadline: "", note: "Biển trắng Đồng Nai" },
      "s1-quote": { done: true, deadline: "", note: "355tr" },
      "s3-sign-contract": { done: true, deadline: "", note: "Đã đóng mộc công ty" },
      "s3-deposit-l1": { done: true, deadline: "2026-12-22", note: "Cọc 20tr" },
    },
  }),
];
