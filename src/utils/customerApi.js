import { normalizeCustomer } from "../data/sampleCustomers";

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Lỗi máy chủ (${response.status})`);
  }
  return data;
}

export async function fetchCustomersFromDb() {
  const data = await requestJson("/api/customers");
  const list = Array.isArray(data.customers) ? data.customers : [];
  return list.map(normalizeCustomer);
}

export async function upsertCustomerInDb(customer) {
  const data = await requestJson(
    `/api/customers/${encodeURIComponent(customer.id)}`,
    {
      method: "PUT",
      body: JSON.stringify(customer),
    }
  );
  return normalizeCustomer(data.customer || customer);
}

export async function deleteCustomerInDb(customerId) {
  await requestJson(`/api/customers/${encodeURIComponent(customerId)}`, {
    method: "DELETE",
  });
}

export async function importCustomersToDb(customers) {
  const data = await requestJson("/api/customers/import", {
    method: "POST",
    body: JSON.stringify({ customers }),
  });
  const list = Array.isArray(data.customers) ? data.customers : [];
  return list.map(normalizeCustomer);
}
