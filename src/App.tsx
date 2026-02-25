import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  TrendingUp, 
  Plus, 
  Trash2, 
  Edit2,
  DollarSign, 
  ShoppingBag,
  ArrowUpRight,
  ArrowDownRight,
  Camera,
  Receipt,
  Lock,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatCurrency, formatDate } from './lib/utils';
import { Member, InventoryItem, Sale, DashboardStats, Expense } from './types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';

// --- Components ---

const StatCard = ({ title, value, icon: Icon, color, subtitle }: any) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start justify-between"
  >
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(value)}</h3>
      {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
    </div>
    <div className={cn("p-3 rounded-xl", color)}>
      <Icon className="w-6 h-6 text-white" />
    </div>
  </motion.div>
);

const Modal = ({ isOpen, onClose, title, children }: any) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
        >
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              <Plus className="w-6 h-6 rotate-45" />
            </button>
          </div>
          <div className="p-6">{children}</div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message }: any) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title}>
    <div className="space-y-6">
      <p className="text-slate-600 leading-relaxed">{message}</p>
      <div className="flex gap-3">
        <button 
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors"
        >
          نعم، احذف
        </button>
        <button 
          onClick={onClose}
          className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200 transition-colors"
        >
          لا، تراجع
        </button>
      </div>
    </div>
  </Modal>
);

// --- Main App ---

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('isLoggedIn') === 'true');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<InventoryItem | null>(null);
  const [imageUpdateId, setImageUpdateId] = useState<number | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [isEditMemberModalOpen, setIsEditMemberModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InventoryItem | null>(null);
  const [isEditProductModalOpen, setIsEditProductModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [isEditSaleModalOpen, setIsEditSaleModalOpen] = useState(false);

  // Confirmation Modal
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ title: '', message: '', onConfirm: () => {} });

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmConfig({ title, message, onConfirm });
    setIsConfirmModalOpen(true);
  };

  const fetchData = async () => {
    try {
      const [statsRes, membersRes, inventoryRes, salesRes, expensesRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/members'),
        fetch('/api/inventory'),
        fetch('/api/sales'),
        fetch('/api/expenses')
      ]);
      
      setStats(await statsRes.json());
      setMembers(await membersRes.json());
      setInventory(await inventoryRes.json());
      setSales(await salesRes.json());
      setExpenses(await expensesRes.json());
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [isLoggedIn]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoggingIn(true);
    const formData = new FormData(e.currentTarget);
    const password = formData.get('password');

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      if (res.ok) {
        setIsLoggedIn(true);
        localStorage.setItem('isLoggedIn', 'true');
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (error) {
      alert("حدث خطأ في الاتصال");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('isLoggedIn');
  };

  const handleAddMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name'),
      amount_paid: Number(formData.get('amount_paid')),
      payment_date: formData.get('payment_date'),
      photo: '' // Placeholder for base64
    };

    await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    setIsMemberModalOpen(false);
    fetchData();
  };

  const handleEditMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingMember) return;
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount_paid'));

    await fetch(`/api/members/${editingMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount_paid: amount })
    });
    setIsEditMemberModalOpen(false);
    setEditingMember(null);
    fetchData();
  };

  const handleAddExpense = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      description: formData.get('description'),
      amount: Number(formData.get('amount'))
    };

    await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    setIsExpenseModalOpen(false);
    fetchData();
  };

  const handleEditProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name'),
      quantity: Number(formData.get('quantity')),
      purchase_price: Number(formData.get('purchase_price'))
    };

    await fetch(`/api/inventory/${editingProduct.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    setIsEditProductModalOpen(false);
    setEditingProduct(null);
    fetchData();
  };

  const handleEditSale = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSale) return;
    const formData = new FormData(e.currentTarget);
    const data = {
      quantity_sold: Number(formData.get('quantity_sold')),
      selling_price: Number(formData.get('selling_price'))
    };

    const res = await fetch(`/api/sales/${editingSale.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (res.ok) {
      setIsEditSaleModalOpen(false);
      setEditingSale(null);
      fetchData();
    } else {
      const err = await res.json();
      alert(err.error);
    }
  };

  const handleAddProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name'),
      quantity: Number(formData.get('quantity')),
      purchase_price: Number(formData.get('purchase_price')),
      image: 'https://picsum.photos/seed/' + Math.random() + '/200/200'
    };

    await fetch('/api/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    setIsProductModalOpen(false);
    fetchData();
  };

  const handleAddSale = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      product_id: Number(formData.get('product_id')),
      quantity_sold: Number(formData.get('quantity_sold')),
      selling_price: Number(formData.get('selling_price'))
    };

    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (res.ok) {
      setIsSaleModalOpen(false);
      fetchData();
    } else {
      const err = await res.json();
      alert(err.error);
    }
  };

  const handleUpdateImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !imageUpdateId) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      await fetch(`/api/inventory/${imageUpdateId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64String })
      });
      setImageUpdateId(null);
      fetchData();
    };
    reader.readAsDataURL(file);
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-slate-100"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-indigo-600" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">تسجيل الدخول</h1>
            <p className="text-slate-500 mt-2">يرجى إدخال بيانات الاعتماد للوصول للنظام</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">الرقم السري</label>
              <input 
                name="password" 
                type="password" 
                required 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-center text-2xl tracking-[0.5em]"
                placeholder="••••••••"
                autoFocus
              />
            </div>
            <button 
              type="submit" 
              disabled={isLoggingIn}
              className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-b-white rounded-full animate-spin"></div>
                  جاري الدخول...
                </>
              ) : (
                'دخول النظام'
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row text-right" dir="rtl">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-64 bg-white border-l border-slate-200 flex-col sticky top-0 h-screen">
        <div className="p-6">
          <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2">
            <TrendingUp className="w-6 h-6" />
            بناء المحاسب
          </h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              activeTab === 'dashboard' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>لوحة التحكم</span>
          </button>
          <button 
            onClick={() => setActiveTab('members')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              activeTab === 'members' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <Users className="w-5 h-5" />
            <span>المساهمون</span>
          </button>
          <button 
            onClick={() => setActiveTab('inventory')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              activeTab === 'inventory' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <Package className="w-5 h-5" />
            <span>المخزون</span>
          </button>
          <button 
            onClick={() => setActiveTab('sales')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              activeTab === 'sales' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>المبيعات</span>
          </button>
          <button 
            onClick={() => setActiveTab('expenses')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              activeTab === 'expenses' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <Receipt className="w-5 h-5" />
            <span>المصروفات</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <div className="bg-indigo-600 rounded-2xl p-4 text-white">
            <p className="text-xs opacity-80 mb-1">رصيد البنك الحالي</p>
            <p className="text-lg font-bold">{formatCurrency(stats?.bankBalance || 0)}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-slate-200 p-4 sticky top-0 z-40 flex justify-between items-center">
        <h1 className="text-lg font-bold text-indigo-600 flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          بناء المحاسب
        </h1>
        <div className="bg-indigo-50 px-3 py-1 rounded-full">
          <span className="text-xs font-bold text-indigo-600">{formatCurrency(stats?.bankBalance || 0)}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 lg:p-8 pb-24 lg:pb-8">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              {activeTab === 'dashboard' && 'نظرة عامة'}
              {activeTab === 'members' && 'إدارة المساهمين'}
              {activeTab === 'inventory' && 'المخزون والمشتريات'}
              {activeTab === 'sales' && 'سجل المبيعات'}
            </h2>
            <p className="text-sm text-slate-500">مرحباً بك في نظام إدارة رأس المال المشترك</p>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            {activeTab === 'members' && (
              <button 
                onClick={() => setIsMemberModalOpen(true)}
                className="flex-1 sm:flex-none bg-indigo-600 text-white px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors text-sm font-bold"
              >
                <Plus className="w-5 h-5" />
                إضافة مساهم
              </button>
            )}
            {activeTab === 'inventory' && (
              <button 
                onClick={() => setIsProductModalOpen(true)}
                className="flex-1 sm:flex-none bg-indigo-600 text-white px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors text-sm font-bold"
              >
                <Plus className="w-5 h-5" />
                شراء بضاعة
              </button>
            )}
            {activeTab === 'expenses' && (
              <button 
                onClick={() => setIsExpenseModalOpen(true)}
                className="flex-1 sm:flex-none bg-red-600 text-white px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-red-700 transition-colors text-sm font-bold"
              >
                <Plus className="w-5 h-5" />
                تسجيل مصروف
              </button>
            )}
          </div>
        </header>

        {/* Dashboard View */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="إجمالي رأس المال" 
                value={stats?.totalCapital || 0} 
                icon={DollarSign} 
                color="bg-blue-500"
                subtitle="المبلغ التأسيسي المجموع"
              />
              <StatCard 
                title="رصيد البنك" 
                value={stats?.bankBalance || 0} 
                icon={TrendingUp} 
                color="bg-emerald-500"
                subtitle="السيولة المتوفرة حالياً"
              />
              <StatCard 
                title="قيمة المخزون" 
                value={stats?.inventoryValue || 0} 
                icon={Package} 
                color="bg-amber-500"
                subtitle="بسعر الشراء"
              />
              <StatCard 
                title="إجمالي الأرباح" 
                value={stats?.totalProfit || 0} 
                icon={ArrowUpRight} 
                color="bg-indigo-500"
                subtitle="صافي الربح المحقق"
              />
              <StatCard 
                title="إجمالي المصروفات" 
                value={stats?.totalExpenses || 0} 
                icon={Receipt} 
                color="bg-red-500"
                subtitle="المبالغ المنفقة"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 mb-6">توزيع الحصص</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={members}
                        dataKey="amount_paid"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                      >
                        {members.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#6366f1', '#10b981', '#f59e0b', '#ef4444'][index % 4]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 space-y-2">
                  {members.map((m, i) => (
                    <div key={m.id} className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444'][i % 4] }}></div>
                        <span className="text-slate-600">{m.name}</span>
                      </div>
                      <span className="font-bold">{((m.amount_paid / (stats?.totalCapital || 1)) * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 mb-6">أحدث المبيعات</h3>
                <div className="space-y-4">
                  {sales.slice(0, 5).map((sale) => (
                    <div key={sale.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 group">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-100 rounded-lg">
                          <ShoppingBag className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{sale.product_name}</p>
                          <p className="text-xs text-slate-500">{formatDate(sale.sale_date)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-left">
                          <p className="font-bold text-emerald-600">+{formatCurrency(sale.selling_price * sale.quantity_sold)}</p>
                          <p className="text-xs text-slate-400">ربح: {formatCurrency((sale.selling_price - sale.purchase_price) * sale.quantity_sold)}</p>
                        </div>
                        <button 
                          onClick={() => triggerConfirm(
                            'حذف سجل بيع',
                            'هل أنت متأكد من حذف سجل هذا البيع؟ سيتم استعادة الكمية للمخزن.',
                            async () => {
                              await fetch(`/api/sales/${sale.id}`, { method: 'DELETE' });
                              fetchData();
                            }
                          )}
                          className="opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:text-red-600 transition-all"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {sales.length === 0 && (
                    <div className="text-center py-12 text-slate-400">لا توجد مبيعات مسجلة بعد</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Members View */}
        {activeTab === 'members' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
            <table className="w-full text-right min-w-[600px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">المساهم</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">المبلغ المدفوع</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">النسبة</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">تاريخ الدفع</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                          {member.name.charAt(0)}
                        </div>
                        <span className="font-medium text-slate-900">{member.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">{formatCurrency(member.amount_paid)}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold">
                        {((member.amount_paid / (stats?.totalCapital || 1)) * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">{formatDate(member.payment_date)}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-3">
                        <button 
                          onClick={() => {
                            setEditingMember(member);
                            setIsEditMemberModalOpen(true);
                          }}
                          className="text-indigo-400 hover:text-indigo-600"
                          title="تعديل المبلغ"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => triggerConfirm(
                            'حذف مساهم',
                            `هل أنت متأكد من حذف المساهم "${member.name}"؟`,
                            async () => {
                              await fetch(`/api/members/${member.id}`, { method: 'DELETE' });
                              fetchData();
                            }
                          )}
                          className="text-red-400 hover:text-red-600"
                          title="حذف"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Inventory View */}
        {activeTab === 'inventory' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <input 
              type="file" 
              id="image-update-input" 
              className="hidden" 
              accept="image/*"
              onChange={handleUpdateImage}
            />
            {inventory.map((item) => (
              <motion.div 
                key={item.id}
                layoutId={`product-${item.id}`}
                className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden group"
              >
                <div className="aspect-square relative overflow-hidden">
                  <img 
                    src={item.image || 'https://picsum.photos/seed/product/400/400'} 
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                      <div className="absolute top-3 right-3 flex gap-2">
                        <button 
                          onClick={() => {
                            setEditingProduct(item);
                            setIsEditProductModalOpen(true);
                          }}
                          className="bg-white/90 backdrop-blur p-2 rounded-full text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => {
                            setImageUpdateId(item.id);
                            document.getElementById('image-update-input')?.click();
                          }}
                          className="bg-white/90 backdrop-blur p-2 rounded-full text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                          <Camera className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => triggerConfirm(
                            'حذف منتج',
                            `هل أنت متأكد من حذف المنتج "${item.name}"؟ سيؤدي ذلك لحذف جميع سجلات مبيعاته أيضاً.`,
                            async () => {
                              await fetch(`/api/inventory/${item.id}`, { method: 'DELETE' });
                              fetchData();
                            }
                          )}
                          className="bg-white/90 backdrop-blur p-2 rounded-full text-slate-600 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                  <div className="absolute bottom-3 right-3 bg-indigo-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                    {item.quantity} حبة
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-slate-900 mb-1">{item.name}</h4>
                  <p className="text-sm text-slate-500 mb-4">سعر الشراء: {formatCurrency(item.purchase_price)}</p>
                  <button 
                    onClick={() => {
                      setSelectedProduct(item);
                      setIsSaleModalOpen(true);
                    }}
                    disabled={item.quantity === 0}
                    className="w-full bg-indigo-600 text-white py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors disabled:bg-slate-200 disabled:cursor-not-allowed"
                  >
                    {item.quantity > 0 ? 'تسجيل بيع' : 'نفذت الكمية'}
                  </button>
                </div>
              </motion.div>
            ))}
            {inventory.length === 0 && (
              <div className="col-span-full text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
                <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">لا توجد بضاعة في المخزن حالياً</p>
                <button 
                  onClick={() => setIsProductModalOpen(true)}
                  className="mt-4 text-indigo-600 font-bold hover:underline"
                >
                  اشترِ أول بضاعة الآن
                </button>
              </div>
            )}
          </div>
        )}

        {/* Sales View */}
        {activeTab === 'sales' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
            <table className="w-full text-right min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">المنتج</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">الكمية</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">سعر البيع</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">إجمالي البيع</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">صافي الربح</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">التاريخ</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-between group/prod">
                        <span className="font-medium text-slate-900">{sale.product_name}</span>
                        <button 
                          onClick={() => triggerConfirm(
                            'حذف منتج نهائياً',
                            `هل أنت متأكد من حذف المنتج "${sale.product_name}" نهائياً من المخزون؟ سيؤدي ذلك لحذف جميع سجلات مبيعاته أيضاً.`,
                            async () => {
                              await fetch(`/api/inventory/${sale.product_id}`, { method: 'DELETE' });
                              fetchData();
                            }
                          )}
                          className="opacity-0 group-hover/prod:opacity-100 p-1 text-slate-400 hover:text-red-600 transition-all"
                          title="حذف المنتج نهائياً من المخزون"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{sale.quantity_sold}</td>
                    <td className="px-6 py-4 text-slate-600">{formatCurrency(sale.selling_price)}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{formatCurrency(sale.selling_price * sale.quantity_sold)}</td>
                    <td className="px-6 py-4">
                      <span className="text-emerald-600 font-bold">
                        +{formatCurrency((sale.selling_price - sale.purchase_price) * sale.quantity_sold)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">{formatDate(sale.sale_date)}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-3">
                        <button 
                          onClick={() => {
                            setEditingSale(sale);
                            setIsEditSaleModalOpen(true);
                          }}
                          className="text-indigo-400 hover:text-indigo-600"
                          title="تعديل البيع"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => triggerConfirm(
                            'حذف سجل بيع',
                            'هل أنت متأكد من حذف سجل هذا البيع؟ سيتم استعادة الكمية للمخزن.',
                            async () => {
                              await fetch(`/api/sales/${sale.id}`, { method: 'DELETE' });
                              fetchData();
                            }
                          )}
                          className="text-red-400 hover:text-red-600"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Expenses View */}
        {activeTab === 'expenses' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
            <table className="w-full text-right min-w-[600px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">الوصف / الشيء المنفق عليه</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">المبلغ</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">التاريخ</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{expense.description}</td>
                    <td className="px-6 py-4 font-bold text-red-600">{formatCurrency(expense.amount)}</td>
                    <td className="px-6 py-4 text-slate-500">{formatDate(expense.expense_date)}</td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => triggerConfirm(
                          'حذف مصروف',
                          'هل أنت متأكد من حذف هذا المصروف؟',
                          async () => {
                            await fetch(`/api/expenses/${expense.id}`, { method: 'DELETE' });
                            fetchData();
                          }
                        )}
                        className="text-red-400 hover:text-red-600"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-slate-400">لا توجد مصروفات مسجلة بعد</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modals */}
      <Modal isOpen={isMemberModalOpen} onClose={() => setIsMemberModalOpen(false)} title="إضافة مساهم جديد">
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">اسم المساهم</label>
            <input name="name" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ المدفوع</label>
            <input name="amount_paid" type="number" step="0.01" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ الدفع</label>
            <input name="payment_date" type="date" required defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors">
            تأكيد الإضافة
          </button>
        </form>
      </Modal>

      <Modal isOpen={isEditMemberModalOpen} onClose={() => setIsEditMemberModalOpen(false)} title={`تعديل مبلغ المساهمة: ${editingMember?.name}`}>
        <form onSubmit={handleEditMember} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ الجديد</label>
            <input 
              name="amount_paid" 
              type="number" 
              step="0.01" 
              required 
              defaultValue={editingMember?.amount_paid} 
              className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
            />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors">
            حفظ التعديلات
          </button>
        </form>
      </Modal>

      <Modal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} title="شراء بضاعة جديدة">
        <form onSubmit={handleAddProduct} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">اسم المنتج</label>
            <input name="name" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الكمية</label>
              <input name="quantity" type="number" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">سعر الشراء للقطعة</label>
              <input name="purchase_price" type="number" step="0.01" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          </div>
          <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100">
            <p className="text-xs text-indigo-600 mb-1">الإجمالي سيخصم من البنك:</p>
            <p className="text-lg font-bold text-indigo-900">سيتم الحساب تلقائياً</p>
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors">
            تأكيد الشراء
          </button>
        </form>
      </Modal>

      <Modal isOpen={isSaleModalOpen} onClose={() => setIsSaleModalOpen(false)} title={`تسجيل بيع: ${selectedProduct?.name}`}>
        <form onSubmit={handleAddSale} className="space-y-4">
          <input type="hidden" name="product_id" value={selectedProduct?.id} />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">الكمية المباعة (متوفر: {selectedProduct?.quantity})</label>
            <input name="quantity_sold" type="number" max={selectedProduct?.quantity} min="1" required defaultValue="1" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">سعر البيع للقطعة</label>
            <input name="selling_price" type="number" step="0.01" required defaultValue={selectedProduct?.purchase_price} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
            <p className="text-xs text-emerald-600 mb-1">الربح المتوقع من هذه العملية:</p>
            <p className="text-lg font-bold text-emerald-900">سيتم الحساب تلقائياً</p>
          </div>
          <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors">
            تأكيد البيع
          </button>
        </form>
      </Modal>

      <Modal isOpen={isEditProductModalOpen} onClose={() => setIsEditProductModalOpen(false)} title={`تعديل المنتج: ${editingProduct?.name}`}>
        <form onSubmit={handleEditProduct} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">اسم المنتج</label>
            <input name="name" required defaultValue={editingProduct?.name} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الكمية</label>
              <input name="quantity" type="number" required defaultValue={editingProduct?.quantity} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">سعر الشراء للقطعة</label>
              <input name="purchase_price" type="number" step="0.01" required defaultValue={editingProduct?.purchase_price} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors">
            حفظ التعديلات
          </button>
        </form>
      </Modal>

      <Modal isOpen={isEditSaleModalOpen} onClose={() => setIsEditSaleModalOpen(false)} title={`تعديل سجل البيع: ${editingSale?.product_name}`}>
        <form onSubmit={handleEditSale} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">الكمية المباعة</label>
            <input name="quantity_sold" type="number" min="1" required defaultValue={editingSale?.quantity_sold} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">سعر البيع للقطعة</label>
            <input name="selling_price" type="number" step="0.01" required defaultValue={editingSale?.selling_price} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors">
            حفظ التعديلات
          </button>
        </form>
      </Modal>

      <Modal isOpen={isExpenseModalOpen} onClose={() => setIsExpenseModalOpen(false)} title="إضافة مصروف جديد">
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">الوصف / الشيء المنفق عليه</label>
            <input name="description" required placeholder="مثال: إيجار، فواتير، صيانة..." className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ</label>
            <input name="amount" type="number" step="0.001" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
          </div>
          <button type="submit" className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors">
            تأكيد الإنفاق
          </button>
        </form>
      </Modal>

      <ConfirmModal 
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
      />

      {/* Mobile Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-3 z-50 flex justify-around items-center">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={cn(
            "flex flex-col items-center gap-1 transition-all px-3 py-1 rounded-lg",
            activeTab === 'dashboard' ? "text-indigo-600" : "text-slate-400"
          )}
        >
          <LayoutDashboard className="w-6 h-6" />
          <span className="text-[10px] font-bold">الرئيسية</span>
        </button>
        <button 
          onClick={() => setActiveTab('members')}
          className={cn(
            "flex flex-col items-center gap-1 transition-all px-3 py-1 rounded-lg",
            activeTab === 'members' ? "text-indigo-600" : "text-slate-400"
          )}
        >
          <Users className="w-6 h-6" />
          <span className="text-[10px] font-bold">المساهمون</span>
        </button>
        <button 
          onClick={() => setActiveTab('inventory')}
          className={cn(
            "flex flex-col items-center gap-1 transition-all px-3 py-1 rounded-lg",
            activeTab === 'inventory' ? "text-indigo-600" : "text-slate-400"
          )}
        >
          <Package className="w-6 h-6" />
          <span className="text-[10px] font-bold">المخزون</span>
        </button>
        <button 
          onClick={() => setActiveTab('sales')}
          className={cn(
            "flex flex-col items-center gap-1 transition-all px-3 py-1 rounded-lg",
            activeTab === 'sales' ? "text-indigo-600" : "text-slate-400"
          )}
        >
          <ShoppingBag className="w-6 h-6" />
          <span className="text-[10px] font-bold">المبيعات</span>
        </button>
        <button 
          onClick={() => setActiveTab('expenses')}
          className={cn(
            "flex flex-col items-center gap-1 transition-all px-3 py-1 rounded-lg",
            activeTab === 'expenses' ? "text-indigo-600" : "text-slate-400"
          )}
        >
          <Receipt className="w-6 h-6" />
          <span className="text-[10px] font-bold">المصروفات</span>
        </button>
      </nav>
    </div>
  );
}
