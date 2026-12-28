export const CHECKLIST_STAGES = [
  {
    id: "stage-1",
    title: "1. Tư vấn & Báo giá",
    description: "Khảo sát nhu cầu, tư vấn cấu hình xe - thùng và báo giá lăn bánh.",
    items: [
      {
        id: "s1-specs",
        title: "Gửi hình ảnh, brochure, thông số kỹ thuật & chính sách bảo hành",
      },
      {
        id: "s1-config",
        title: "Chốt cấu hình: dòng xe, loại thùng (TMB/TK/TL/cánh dơi), đời xe, màu sơn",
      },
      {
        id: "s1-residence",
        title: "Xác nhận tỉnh/thành đăng ký, thường trú/tạm trú & loại biển (trắng/vàng)",
      },
      {
        id: "s1-quote",
        title: "Gửi báo giá lăn bánh chi tiết (thuế 2%, biển số 350k/100k, đăng kiểm, bảo hiểm, quà tặng)",
      },
      {
        id: "s1-loan-calc",
        title: "Tính bảng dự toán trả góp & tiền đối ứng (VPBank 75% / TPBank 60% / Nam Á 80%)",
        when: { paymentTypes: ["installment", "undecided"] },
      },
      {
        id: "s1-visit",
        title: "Mời khách lên showroom xem xe thực tế & chăm sóc các lần tiếp theo",
      },
    ],
  },
  {
    id: "stage-2",
    title: "2. Hồ sơ vay ngân hàng",
    description: "Tự động bật khi khách chọn hình thức Vay trả góp.",
    when: { paymentTypes: ["installment"] },
    items: [
      {
        id: "s2-cic-single",
        title: "Check CIC (độc thân): CCCD/định danh mức 2 + Giấy xác nhận độc thân",
        when: { ownerTypes: ["individual_single"] },
      },
      {
        id: "s2-cic-married",
        title: "Check CIC (kết hôn): CCCD/định danh mức 2 cả 2 vợ chồng + Giấy ĐK kết hôn",
        when: { ownerTypes: ["individual_married"] },
      },
      {
        id: "s2-cic-company",
        title: "Check CIC (công ty >= 6 tháng): GPKD + CCCD/định danh mức 2 & tình trạng hôn nhân chủ DN",
        when: { ownerTypes: ["company"] },
      },
      {
        id: "s2-hull-insurance",
        title: "Xác nhận điều kiện bắt buộc: Bảo hiểm tự nguyện (thân vỏ) để ngân hàng duyệt vay",
      },
      {
        id: "s2-send-contract",
        title: "Gửi hợp đồng mua bán sang ngân hàng đúng tên người vay / người đại diện",
      },
      {
        id: "s2-loan-notice",
        title: "Nhận Thông báo cho vay (Noti): kiểm tra tên người vay, số tiền vay & loại xe",
      },
      {
        id: "s2-disbursement-docs",
        title: "Chuẩn bị đủ 7 món hồ sơ giải ngân (Cà vẹt, HĐMB, Hóa đơn, PXU, XN thanh toán, XN BH thân vỏ, XN số loại)",
      },
      {
        id: "s2-disbursement-sign",
        title: "Khách ký giải ngân tại ngân hàng & xác nhận tiền về tài khoản công ty",
      },
    ],
  },
  {
    id: "stage-3",
    title: "3. Hợp đồng, Đặt cọc & Đóng thùng",
    description: "Ký HĐMB, thu tiền theo đợt và kiểm tra xe/thùng hoàn thiện.",
    items: [
      {
        id: "s3-sign-contract",
        title: "Ký HĐMB (ghi rõ bên mua/bán, dòng xe, chiều dài thùng, màu sơn, điều khoản & quà tặng)",
      },
      {
        id: "s3-deposit-l1",
        title: "Lần 1: Thu tiền đặt cọc (10-20 triệu trở lên)",
      },
      {
        id: "s3-order-factory",
        title: "Đặt xe từ nhà máy / kho & gửi lệnh đóng thùng / đổi màu sơn (nếu có)",
        when: { paymentTypes: ["cash", "undecided"] },
      },
      {
        id: "s3-hold-wait-bank",
        title: "Giữ chân khách chờ Thông báo cho vay & chốt đặt xe/thùng",
        when: { paymentTypes: ["installment"] },
      },
      {
        id: "s3-inspect-body",
        title: "Kiểm tra xe & thùng hoàn thiện khi xe về (đúng màu, kích thước, số khung/số máy)",
      },
      {
        id: "s3-payment-l2-cash",
        title: "Lần 2 (Trả thẳng): Mời khách xem xe, thu đủ 70% giá trị xe + phí đăng ký",
        when: { paymentTypes: ["cash"] },
      },
      {
        id: "s3-payment-l2-loan",
        title: "Lần 2 (Trả góp): Thu tiền đối ứng (Tổng hóa đơn - Tiền bank cho vay) + phí đăng ký (chưa đủ báo sếp)",
        when: { paymentTypes: ["installment"] },
      },
    ],
  },
  {
    id: "stage-4",
    title: "4. Hóa đơn, Thuế, Đăng ký & Đăng kiểm",
    description: "Xuất hóa đơn VAT, đóng thuế trước bạ, bấm biển, đăng kiểm và thủ tục biển vàng.",
    items: [
      {
        id: "s4-vat-individual",
        title: "Xuất hóa đơn VAT (Cá nhân: Tên, địa chỉ)",
        when: { ownerTypes: ["individual_single", "individual_married"] },
      },
      {
        id: "s4-vat-company",
        title: "Xuất hóa đơn VAT (Công ty: Tên công ty, Mã số thuế, địa chỉ)",
        when: { ownerTypes: ["company"] },
      },
      {
        id: "s4-origin-docs",
        title: "Kiểm tra đủ Bộ hồ sơ gốc: Phiếu an toàn, Giấy an toàn dùng chung, PXU (cà SK/SM mặt sau), PXU Chasis",
      },
      {
        id: "s4-tax",
        title: "Đóng lệ phí trước bạ 2% (Tờ khai LPTB bản gốc, ĐD mức 2/GPKD, hóa đơn, PXU + Phiếu an toàn photo) & check kỹ giấy nộp tiền NSNN",
      },
      {
        id: "s4-yellow-pre",
        title: "Biển vàng (trước đăng ký): Gắn GPS/thẻ tài xế, ký HĐ với Hợp tác xã (~700k) & thẻ tập huấn nếu cần",
        when: { plateTypes: ["yellow"] },
      },
      {
        id: "s4-plate-online-ask",
        title: "Xác nhận với khách ai bấm biển & khai hồ sơ đăng ký online lấy mã trước khi ra Công an",
      },
      {
        id: "s4-plate-white",
        title: "Bấm biển trắng (Cá nhân: bấm online DVC Bộ Công an; Công ty/khác: ra CA xã/phường + GPKD/ủy quyền/tờ khai có mộc)",
        when: { plateTypes: ["white"] },
      },
      {
        id: "s4-plate-yellow",
        title: "Ra Công an bấm biển vàng trực tiếp (kèm HĐ & GPKD HTX nếu cá nhân; GPKD vận tải + 2 giấy ủy quyền có mộc nếu cty) - phí 350k/100k",
        when: { plateTypes: ["yellow"] },
      },
      {
        id: "s4-inspection",
        title: "Đăng kiểm: Lắp biển, chụp ảnh góc 45° trước/sau, nộp hồ sơ + phí tem (70k) + đường bộ (2.160k < 4 tấn) -> nhận tem (tra cứu gcndangkiem.vr.org.vn)",
      },
      {
        id: "s4-yellow-badge",
        title: "Biển vàng (sau đăng ký & đăng kiểm): Xin cấp Phù hiệu xe tải",
        when: { plateTypes: ["yellow"] },
      },
      {
        id: "s4-insurance-accessories",
        title: "Đóng Bảo hiểm TNDS bắt buộc, BH thân vỏ & chuẩn bị phát sinh/quà tặng (decal, mica biển số, bao da tay lái, lót sàn, 10L dầu)",
      },
    ],
  },
  {
    id: "stage-5",
    title: "5. Thanh toán cuối, Bàn giao & Sau bán",
    description: "Hoàn tất tiền còn lại, giao xe + hồ sơ và nhắc lịch bảo dưỡng.",
    items: [
      {
        id: "s5-payment-l3-cash",
        title: "Lần 3 (Trả thẳng): Thu số tiền còn lại -> Ký giấy xuất xe (khách giữ cà vẹt gốc)",
        when: { paymentTypes: ["cash"] },
      },
      {
        id: "s5-payment-l3-loan",
        title: "Lần 3 (Trả góp): Bank giải ngân trực tiếp vào TK công ty (Bank giữ cà vẹt, khách giữ giấy đi đường)",
        when: { paymentTypes: ["installment"] },
      },
      {
        id: "s5-handover-check",
        title: "Nghiệm thu xe cùng khách (xe, thùng, số khung/số máy, phụ tùng theo xe, chìa khóa)",
      },
      {
        id: "s5-handover-docs",
        title: "Bàn giao bộ hồ sơ đi đường + chìa khóa + phụ tùng + quà tặng & chụp ảnh bàn giao",
      },
      {
        id: "s5-after-sale",
        title: "Ghi nhận lịch nhắc bảo dưỡng mốc đầu tiên & lưu chăm sóc sau bán",
      },
    ],
  },
];

export function matchesCondition(when, customer) {
  if (!when) {
    return true;
  }
  if (when.paymentTypes && !when.paymentTypes.includes(customer.paymentType)) {
    return false;
  }
  if (when.plateTypes && !when.plateTypes.includes(customer.plateType)) {
    return false;
  }
  if (when.ownerTypes && !when.ownerTypes.includes(customer.ownerType)) {
    return false;
  }
  return true;
}

export function getVisibleStagesForCustomer(customer) {
  return CHECKLIST_STAGES.filter((stage) => matchesCondition(stage.when, customer)).map(
    (stage) => ({
      ...stage,
      items: stage.items.filter((item) => matchesCondition(item.when, customer)),
    })
  );
}

export function buildInitialTaskState(existingTasks = {}) {
  const nextTasks = {};
  for (const stage of CHECKLIST_STAGES) {
    for (const item of stage.items) {
      const current = existingTasks[item.id];
      nextTasks[item.id] = {
        done: Boolean(current?.done),
        deadline: current?.deadline || "",
        note: current?.note || "",
      };
    }
  }
  return nextTasks;
}

export function getChecklistProgress(customer) {
  const visibleStages = getVisibleStagesForCustomer(customer);
  let total = 0;
  let completed = 0;
  const tasks = customer.tasks || {};

  for (const stage of visibleStages) {
    for (const item of stage.items) {
      total += 1;
      if (tasks[item.id]?.done) {
        completed += 1;
      }
    }
  }

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDeadlineState(deadline, isDone, today = getTodayDateString()) {
  if (!deadline || isDone) {
    return null;
  }
  if (deadline < today) {
    return "overdue";
  }
  if (deadline === today) {
    return "today";
  }
  return null;
}

export function getCustomerDeadlineCounts(customer) {
  const visibleStages = getVisibleStagesForCustomer(customer);
  const tasks = customer.tasks || {};
  const today = getTodayDateString();
  let overdue = 0;
  let dueToday = 0;

  for (const stage of visibleStages) {
    for (const item of stage.items) {
      const task = tasks[item.id];
      const state = getDeadlineState(task?.deadline, Boolean(task?.done), today);
      if (state === "overdue") {
        overdue += 1;
      } else if (state === "today") {
        dueToday += 1;
      }
    }
  }

  return { overdue, dueToday };
}

function addDaysToToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function collectActionableAlerts(customers) {
  const today = getTodayDateString();
  const threeDaysLater = addDaysToToday(3);
  const urgentTasks = [];
  const upcomingDeliveries = [];

  for (const customer of customers) {
    const isClosed = customer.status === "done" || customer.status === "dropped";
    const visibleStages = getVisibleStagesForCustomer(customer);
    const tasks = customer.tasks || {};

    for (const stage of visibleStages) {
      for (const item of stage.items) {
        const task = tasks[item.id];
        const state = getDeadlineState(
          task?.deadline,
          Boolean(task?.done),
          today
        );
        if (state) {
          urgentTasks.push({
            customerId: customer.id,
            customerName: customer.name,
            model: customer.model,
            phone: customer.phone,
            stageTitle: stage.title,
            taskId: item.id,
            taskTitle: item.title,
            deadline: task.deadline,
            note: task.note || "",
            state,
          });
        }
      }
    }

    if (
      !isClosed &&
      customer.expectedDeliveryDate &&
      customer.expectedDeliveryDate <= threeDaysLater
    ) {
      const deliveryState =
        customer.expectedDeliveryDate < today
          ? "overdue"
          : customer.expectedDeliveryDate === today
          ? "today"
          : "upcoming";
      upcomingDeliveries.push({
        customerId: customer.id,
        customerName: customer.name,
        model: customer.model,
        phone: customer.phone,
        expectedDeliveryDate: customer.expectedDeliveryDate,
        deliveryState,
      });
    }
  }

  urgentTasks.sort((a, b) => {
    if (a.state !== b.state) {
      return a.state === "overdue" ? -1 : 1;
    }
    return a.deadline.localeCompare(b.deadline);
  });

  upcomingDeliveries.sort((a, b) =>
    a.expectedDeliveryDate.localeCompare(b.expectedDeliveryDate)
  );

  return { urgentTasks, upcomingDeliveries };
}
