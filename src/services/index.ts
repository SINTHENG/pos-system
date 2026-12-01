import { createCrudService } from "./crud-service";
import { apiClient, toApiError, USE_MOCK } from "@/lib/api-client";
import {
  mockCategories,
  mockCustomers,
  mockEmployees,
  mockOrders,
  mockProducts,
  mockPurchases,
  mockShifts,
  mockStockMovements,
  mockSuppliers,
} from "@/lib/mock-data";
import type {
  BakongPaymentStatusResponse,
  Category,
  Customer,
  Employee,
  Order,
  Product,
  Purchase,
  StaffShift,
  StockMovement,
  Supplier,
} from "@/types";

export const productService = createCrudService<Product>("products", mockProducts, "prod");
export const categoryService = createCrudService<Category>("categories", mockCategories, "cat");
export const customerService = createCrudService<Customer>("customers", mockCustomers, "cus");
export const supplierService = createCrudService<Supplier>("suppliers", mockSuppliers, "sup");
export const employeeService = createCrudService<Employee>("employees", mockEmployees, "emp");
export const orderService = createCrudService<Order>("orders", mockOrders, "ORD");
export const purchaseService = createCrudService<Purchase>("purchases", mockPurchases, "PO");
export const shiftService = createCrudService<StaffShift>("shifts", mockShifts, "shift");
export const stockMovementService = createCrudService<StockMovement>(
  "stock-movements",
  mockStockMovements,
  "mov",
);

export const paymentService = {
  async checkBakongStatus(orderId: string | number): Promise<BakongPaymentStatusResponse> {
    if (USE_MOCK) {
      return { paid: true, status: "PAID" };
    }
    try {
      const res = await apiClient.post<BakongPaymentStatusResponse>(`/payments/bakong/status/${orderId}`);
      return res.data;
    } catch (e) {
      throw toApiError(e);
    }
  },
};
