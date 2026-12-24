export const TRUCK_MODELS = [
  "DOTHANH MISSU T26",
  "DOTHANH MISSU T33L",
  "DOTHANH MISSU V56 2S",
  "DOTHANH MISSU V65 2S",
  "DOTHANH IZ45S",
  "DOTHANH IZ50S",
  "DOTHANH IZ65",
  "DOTHANH IZ150",
  "DOTHANH IZ200",
  "DOTHANH IZ250",
  "DOTHANH IZ350",
  "DOTHANH IZ500",
  "DOTHANH IZ650",
  "Daewoo",
  "JP",
];

export const BODY_TYPES = [
  "TMB (Thùng mui bạt)",
  "TMB - Cánh dơi",
  "TK (Thùng kín)",
  "TL (Thùng lửng)",
  "VAN (Xe tải Van)",
  "Đông lạnh",
  "Ben",
  "Cẩu",
];

export const VEHICLE_YEARS = ["2026", "2025", "2024"];

export const VEHICLE_COLORS = ["Trắng", "Xanh", "Đổi màu sơn"];

export const LEAD_CHANNELS = [
  "Sếp gửi",
  "Facebook",
  "Zalo",
  "Showroom",
  "Giới thiệu",
];

export const OWNER_TYPES = [
  { value: "individual_single", label: "Cá nhân (Độc thân)" },
  { value: "individual_married", label: "Cá nhân (Kết hôn)" },
  { value: "company", label: "Doanh nghiệp / Công ty" },
];

export const PAYMENT_TYPES = [
  { value: "cash", label: "Trả thẳng (Tiền mặt)" },
  { value: "installment", label: "Vay trả góp" },
  { value: "undecided", label: "Chưa chốt" },
];

export const PLATE_TYPES = [
  { value: "white", label: "Biển trắng (Không KDVT)" },
  { value: "yellow", label: "Biển vàng (KDVT)" },
];

export const PARTNER_BANKS = [
  "VPBank (75%)",
  "TPBank (60%)",
  "Nam Á Bank (80%)",
  "Công ty tài chính",
];

export const CUSTOMER_STATUSES = [
  { value: "consulting", label: "Đang tư vấn", group: "active" },
  { value: "thinking", label: "Đang suy nghĩ", group: "active" },
  { value: "follow_up", label: "Chăm lại sau / Tạm chưa đầu tư", group: "paused" },
  { value: "waiting_bank", label: "Đang chờ ngân hàng", group: "bank" },
  { value: "processing", label: "Đang làm hồ sơ / Đóng thùng", group: "active" },
  { value: "ready_delivery", label: "Chờ giao xe", group: "active" },
  { value: "done", label: "Đã giao xe (DONE)", group: "done" },
  { value: "dropped", label: "RỚT", group: "dropped" },
];

export const STATUS_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang xử lý" },
  { value: "bank", label: "Chờ ngân hàng" },
  { value: "done", label: "Đã giao xe" },
  { value: "shared", label: "Được chia sẻ" },
  { value: "paused_dropped", label: "Chăm lại / Rớt" },
];
