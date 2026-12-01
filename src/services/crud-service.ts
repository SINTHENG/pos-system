import {
  API_URL,
  apiClient,
  isEndpointUnavailable,
  localApiClient,
  toApiError,
  USE_MOCK,
} from "@/lib/api-client";
import { uid } from "@/lib/utils";

export interface CrudService<T extends { id: string }> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  create(input: Omit<T, "id">): Promise<T>;
  update(id: string, input: Partial<Omit<T, "id">>): Promise<T>;
  remove(id: string): Promise<void>;
}

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

const isExternalApi = API_URL.startsWith("http://") || API_URL.startsWith("https://");

function unwrapList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.content)) return obj.content as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

function normalizeRecord<T extends { id: string }>(resource: string, raw: unknown): T {
  const unwrapped =
    raw && typeof raw === "object" && "data" in raw && (raw as { data: unknown }).data && typeof (raw as { data: unknown }).data === "object" && !Array.isArray((raw as { data: unknown }).data)
      ? (raw as { data: Record<string, unknown> }).data
      : (raw as Record<string, unknown>);
  const item = { ...unwrapped };
  const rawId = item.id ?? item.orderId;
  if (rawId !== undefined && rawId !== null) {
    item.id = String(rawId);
  }

  if (resource === "products") {
    const rawStock = item.stock ?? item.stockQuantity ?? item.quantity ?? item.qty;
    item.sku = item.sku ?? "";
    item.barcode = item.barcode ?? "";
    item.categoryId = item.categoryId != null ? String(item.categoryId) : "";
    item.purchasePrice = Number(item.purchasePrice ?? item.cost ?? item.costPrice ?? 0);
    item.sellingPrice = Number(item.sellingPrice ?? item.price ?? item.unitPrice ?? 0);
    item.stock = rawStock !== undefined && rawStock !== null ? Number(rawStock) : 999;
    item.minStock = Number(item.minStock ?? 0);
  } else if (resource === "orders") {
    const total = Number(item.totalAmount ?? item.total ?? 0);
    item.total = total;
    item.subtotal = Number(item.subtotal ?? total);
    item.discount = Number(item.discount ?? 0);
    item.tax = Number(item.tax ?? 0);
    item.items = Array.isArray(item.items) ? item.items : [];
    item.createdAt = (item.createdAt ?? item.orderDate ?? new Date().toISOString()) as string;
    item.paymentMethod = item.paymentMethod ?? "CASH";
    item.status = item.status ?? (item.paid === false ? "PENDING" : "COMPLETED");
    item.paymentStatus = item.paymentStatus ?? (item.paid === false ? "UNPAID" : "PAID");
    item.cashierId = item.cashierId != null ? String(item.cashierId) : "staff_1";
  }

  return item as T;
}

/**
 * Builds a CRUD service. With NEXT_PUBLIC_USE_MOCK=true it operates on an in-memory
 * copy of the seed data; otherwise it calls the configured API (e.g. Spring Boot)
 * and falls back cleanly to the built-in Next.js /api/{resource} (Supabase) or seed data
 * for endpoints not yet implemented on the external backend.
 */
export function createCrudService<T extends { id: string }>(
  resource: string,
  seed: T[],
  idPrefix: string,
): CrudService<T> {
  let db = [...seed];

  return {
    async list() {
      if (USE_MOCK) {
        await delay();
        return [...db];
      }
      try {
        const res = await apiClient.get(`/${resource}`);
        return unwrapList<unknown>(res.data).map((r) => normalizeRecord<T>(resource, r));
      } catch (e) {
        if (isExternalApi && isEndpointUnavailable(e)) {
          try {
            const localRes = await localApiClient.get(`/${resource}`);
            return unwrapList<unknown>(localRes.data).map((r) => normalizeRecord<T>(resource, r));
          } catch {
            return [...db];
          }
        }
        throw toApiError(e);
      }
    },
    async get(id) {
      if (USE_MOCK) {
        await delay(100);
        return db.find((x) => String(x.id) === String(id));
      }
      try {
        const res = await apiClient.get(`/${resource}/${id}`);
        return normalizeRecord<T>(resource, res.data);
      } catch (e) {
        if (isExternalApi && isEndpointUnavailable(e)) {
          try {
            const localRes = await localApiClient.get(`/${resource}/${id}`);
            return normalizeRecord<T>(resource, localRes.data);
          } catch {
            return db.find((x) => String(x.id) === String(id));
          }
        }
        throw toApiError(e);
      }
    },
    async create(input) {
      if (USE_MOCK) {
        await delay();
        const item = { ...input, id: (input as { id?: string }).id || uid(idPrefix) } as T;
        db = [item, ...db];
        return item;
      }
      try {
        const res = await apiClient.post(`/${resource}`, input);
        return normalizeRecord<T>(resource, res.data);
      } catch (e) {
        if (resource !== "orders" && isExternalApi && isEndpointUnavailable(e)) {
          try {
            const localRes = await localApiClient.post(`/${resource}`, input);
            return normalizeRecord<T>(resource, localRes.data);
          } catch {
            const item = { ...input, id: (input as { id?: string }).id || uid(idPrefix) } as T;
            db = [item, ...db];
            return item;
          }
        }
        throw toApiError(e);
      }
    },
    async update(id, input) {
      if (USE_MOCK) {
        await delay();
        const current = db.find((x) => String(x.id) === String(id));
        if (!current) throw { message: "Not found", status: 404 };
        const next = { ...current, ...input } as T;
        db = db.map((x) => (String(x.id) === String(id) ? next : x));
        return next;
      }
      try {
        const res = await apiClient.put(`/${resource}/${id}`, input);
        return normalizeRecord<T>(resource, res.data);
      } catch (e) {
        if (isExternalApi && isEndpointUnavailable(e)) {
          try {
            const localRes = await localApiClient.put(`/${resource}/${id}`, input);
            return normalizeRecord<T>(resource, localRes.data);
          } catch {
            const current = db.find((x) => String(x.id) === String(id));
            if (!current) throw toApiError(e);
            const next = { ...current, ...input } as T;
            db = db.map((x) => (String(x.id) === String(id) ? next : x));
            return next;
          }
        }
        throw toApiError(e);
      }
    },
    async remove(id) {
      if (USE_MOCK) {
        await delay();
        db = db.filter((x) => String(x.id) !== String(id));
        return;
      }
      try {
        await apiClient.delete(`/${resource}/${id}`);
      } catch (e) {
        if (isExternalApi && isEndpointUnavailable(e)) {
          try {
            await localApiClient.delete(`/${resource}/${id}`);
            return;
          } catch {
            db = db.filter((x) => String(x.id) !== String(id));
            return;
          }
        }
        throw toApiError(e);
      }
    },
  };
}
