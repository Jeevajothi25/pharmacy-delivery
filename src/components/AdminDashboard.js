import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { logout } from '../utils/auth';
import MedicineManagement from './MedicineManagement';
import OrderManagement from './OrderManagement';
import DeliveryPartnerManagement from './DeliveryPartnerManagement';
import InventoryAnalytics from './admin/InventoryAnalytics';
import CustomerManagement from './admin/CustomerManagement';
import ReportsSection from './admin/ReportsSection';
import AdminNotifications from './admin/AdminNotifications';
import NotificationsBell from './NotificationsBell';
import ThemeToggle from './ThemeToggle';
import { db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { FaPills } from 'react-icons/fa';
import {
  FiGrid, FiPackage, FiClipboard, FiTruck, FiUsers,
  FiBarChart2, FiFileText, FiBell, FiSettings, FiMenu, FiX,
} from 'react-icons/fi';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: FiGrid },
  { id: 'medicines', label: 'Medicine Management', icon: FiPackage },
  { id: 'orders', label: 'Orders', icon: FiClipboard },
  { id: 'delivery', label: 'Delivery Partners', icon: FiTruck },
  { id: 'customers', label: 'Customers', icon: FiUsers },
  { id: 'analytics', label: 'Inventory Analytics', icon: FiBarChart2 },
  { id: 'reports', label: 'Reports', icon: FiFileText },
  { id: 'notifications', label: 'Notifications', icon: FiBell },
  { id: 'settings', label: 'Settings', icon: FiSettings },
];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState({
    totalOrders: 0, pendingOrders: 0, totalMedicines: 0,
    lowStockMedicines: 0, totalCustomers: 0, totalPartners: 0,
  });
  const navigate = useNavigate();

  useEffect(() => {
    const unsubs = [
      onSnapshot(collection(db, 'orders'), (snap) => {
        const orders = snap.docs.map((d) => d.data());
        setStats((p) => ({
          ...p,
          totalOrders: orders.length,
          pendingOrders: orders.filter((o) => o.status === 'PLACED').length,
        }));
      }),
      onSnapshot(collection(db, 'medicines'), (snap) => {
        const meds = snap.docs.map((d) => d.data());
        setStats((p) => ({
          ...p,
          totalMedicines: meds.length,
          lowStockMedicines: meds.filter((m) => m.stock < 10).length,
        }));
      }),
      onSnapshot(collection(db, 'users'), (snap) => {
        setStats((p) => ({
          ...p,
          totalCustomers: snap.docs.filter((d) => d.data().role === 'customer').length,
        }));
      }),
      onSnapshot(collection(db, 'deliveryPartners'), (snap) => {
        setStats((p) => ({ ...p, totalPartners: snap.docs.length }));
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); } catch (e) { console.error(e); }
  };

  const statCards = [
    { label: 'Orders', value: stats.totalOrders, icon: 'indigo' },
    { label: 'Medicines', value: stats.totalMedicines, icon: 'emerald' },
    { label: 'Customers', value: stats.totalCustomers, icon: 'amber' },
    { label: 'Delivery Partners', value: stats.totalPartners, icon: 'rose' },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <h2 className="page-title">Admin Home</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {statCards.map((card, i) => (
              <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className="stats-card">
                <p className="text-sm text-muted">{card.label}</p>
                <p className="text-3xl font-bold text-white font-display mt-1">{card.value}</p>
              </motion.div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="glass-panel">
              <h3 className="section-title">Pending Orders</h3>
              <p className="text-4xl font-bold text-amber-400 font-display">{stats.pendingOrders}</p>
              <button onClick={() => setActiveTab('orders')} className="link-accent text-sm mt-2">Manage orders →</button>
            </div>
            <div className="glass-panel">
              <h3 className="section-title">Low Stock Alerts</h3>
              <p className="text-4xl font-bold text-rose-400 font-display">{stats.lowStockMedicines}</p>
              <button onClick={() => setActiveTab('medicines')} className="link-accent text-sm mt-2">View inventory →</button>
            </div>
          </div>
          <div className="glass-panel">
            <h3 className="section-title">Quick Actions</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Add Medicine', tab: 'medicines' },
                { label: 'Assign Orders', tab: 'orders' },
                { label: 'View Analytics', tab: 'analytics' },
                { label: 'Generate Report', tab: 'reports' },
              ].map((a) => (
                <button key={a.label} onClick={() => setActiveTab(a.tab)} className="btn-primary text-sm py-2">{a.label}</button>
              ))}
            </div>
          </div>
        </motion.div>
      );
      case 'medicines': return <MedicineManagement />;
      case 'orders': return <OrderManagement />;
      case 'delivery': return <DeliveryPartnerManagement />;
      case 'customers': return <CustomerManagement />;
      case 'analytics': return <InventoryAnalytics />;
      case 'reports': return <ReportsSection />;
      case 'notifications': return <AdminNotifications />;
      case 'settings': return (
        <div>
          <h2 className="page-title">Settings</h2>
          <div className="glass-panel max-w-lg">
            <h3 className="section-title">Platform Settings</h3>
            <div className="space-y-4 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted">Low stock threshold</span>
                <span className="text-white font-medium">10 units</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted">Delivery fee rate</span>
                <span className="text-white font-medium">10%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted">OTP verification</span>
                <span className="text-emerald-400 font-medium">Enabled</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted">Theme</span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      );
      default: return null;
    }
  };

  return (
    <div className="dashboard-shell admin-dashboard admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <div className="flex items-center gap-2">
            <div className="brand-mark"><FaPills className="w-4 h-4 text-white" /></div>
            <span className="brand-title text-base">PharmacyHub</span>
          </div>
          <button className="lg:hidden text-muted" onClick={() => setSidebarOpen(false)}><FiX /></button>
        </div>
        <nav className="admin-sidebar-nav">
          {SIDEBAR_ITEMS.map((item) => (
            <button key={item.id} onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
              className={`admin-sidebar-item ${activeTab === item.id ? 'active' : ''}`}>
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button onClick={handleLogout} className="admin-sidebar-logout">Logout</button>
      </aside>

      {sidebarOpen && <div className="admin-sidebar-overlay lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="lg:hidden text-white" onClick={() => setSidebarOpen(true)}><FiMenu className="w-6 h-6" /></button>
          <h1 className="text-lg font-semibold text-white font-display hidden sm:block">
            {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label || 'Admin'}
          </h1>
          <div className="flex items-center gap-2 ml-auto">
            <ThemeToggle />
            <NotificationsBell />
          </div>
        </header>
        <main className="admin-content">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
