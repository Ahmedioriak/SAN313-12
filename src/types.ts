export interface Member {
  id: number;
  name: string;
  photo?: string;
  amount_paid: number;
  payment_date: string;
}

export interface InventoryItem {
  id: number;
  name: string;
  image?: string;
  quantity: number;
  purchase_price: number;
  created_at: string;
}

export interface Sale {
  id: number;
  product_id: number;
  product_name: string;
  quantity_sold: number;
  selling_price: number;
  purchase_price: number;
  sale_date: string;
}

export interface Expense {
  id: number;
  description: string;
  amount: number;
  expense_date: string;
}

export interface DashboardStats {
  totalCapital: number;
  bankBalance: number;
  inventoryValue: number;
  totalProfit: number;
  totalExpenses: number;
}
