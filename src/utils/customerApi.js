import { normalizeCustomer } from "../data/sampleCustomers";
import { requestJson } from "./apiClient";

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

export async function shareCustomerInDb(customerId, { email, permission }) {
  const data = await requestJson(
    `/api/customers/${encodeURIComponent(customerId)}/share`,
    {
      method: "POST",
      body: JSON.stringify({ email, permission }),
    }
  );
  return normalizeCustomer(data.customer);
}

export async function unshareCustomerInDb(customerId, memberUserId) {
  const data = await requestJson(
    `/api/customers/${encodeURIComponent(
      customerId
    )}/share/${encodeURIComponent(memberUserId)}`,
    {
      method: "DELETE",
    }
  );
  return normalizeCustomer(data.customer);
}
