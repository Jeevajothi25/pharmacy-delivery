import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logout } from '../utils/auth';
import { getStatusClass } from '../utils/status';
import NotificationsBell from './NotificationsBell';
import ThemeToggle from './ThemeToggle';
import { db } from '../firebase';
import {
  collection, query, where, onSnapshot, updateDoc, doc, increment,
} from 'firebase/firestore';
import { createNotification } from '../utils/notifications';
import { formatCurrency, formatDate } from '../utils/format';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { FaTruck } from 'react-icons/fa';
import { FiPhone, FiNavigation, FiAward, FiTrendingUp, FiPackage } from 'react-icons/fi';

const DELIVERY_FEE_RATE = 0.1;
const BADGES = [
  { id: 'starter', label: 'Rookie', min: 0, icon: '🌱' },
  { id: 'pro', label: 'Pro Rider', min: 10, icon: '⚡' },
  { id: 'expert', label: 'Expert', min: 50, icon: '🏆' },
  { id: 'legend', label: 'Legend', min: 100, icon: '👑' },
];

const DeliveryDashboard = () => {
  const [activeTab, setActiveTab] = useState('assigned');
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [partnerInfo, setPartnerInfo] = useState(null);
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) return;

    const partnerUnsub = onSnapshot(doc(db, 'deliveryPartners', currentUser.uid), (snap) => {
      if (snap.exists()) setPartnerInfo({ id: snap.id, ...snap.data() });
    });

    const assignedQuery = query(
      collection(db, 'orders'),
      where('assignedDeliveryPartnerId', '==', currentUser.uid),
      where('status', 'in', ['ASSIGNED', 'OUT_FOR_DELIVERY'])
    );
    const unsubAssigned = onSnapshot(assignedQuery, (snap) => {
      setAssignedOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const completedQuery = query(
      collection(db, 'orders'),
      where('assignedDeliveryPartnerId', '==', currentUser.uid),
      where('status', '==', 'DELIVERED')
    );
    const unsubCompleted = onSnapshot(completedQuery, (snap) => {
      setCompletedOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => { partnerUnsub(); unsubAssigned(); unsubCompleted(); };
  }, [currentUser]);

  const todayDeliveries = completedOrders.filter((o) => {
    const d = o.deliveredAt?.toDate?.();
    return d && d.toDateString() === new Date().toDateString();
  }).length;

  const totalDeliveries = partnerInfo?.totalDeliveries || 0;
  const earnings = partnerInfo?.earnings || 0;
  const completionRate = totalDeliveries > 0
    ? Math.min(99, Math.round((completedOrders.length / (completedOrders.length + assignedOrders.length || 1)) * 100))
    : 95;

  const currentBadge = [...BADGES].reverse().find((b) => totalDeliveries >= b.min) || BADGES[0];

  const earningsChart = buildEarningsChart(completedOrders);

  const handleUpdateStatus = async (order, newStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), { status: newStatus, updatedAt: new Date() });
      const uid = order.userId || order.customerId;
      if (uid) {
        await createNotification(uid, 'order_status', 'Order Update',
          newStatus === 'OUT_FOR_DELIVERY' ? `Order #${order.id.slice(-8)} is out for delivery!` : 'Order status updated.');
      }
    } catch (e) {
      alert('Failed to update status.');
    }
  };

  const handleConfirmDelivery = async () => {
    if (!selectedOrder || !otpInput) return alert('Please enter the OTP');
    if (otpInput !== selectedOrder.otp.toString()) return alert('Invalid OTP');

    try {
      await updateDoc(doc(db, 'orders', selectedOrder.id), { status: 'DELIVERED', deliveredAt: new Date() });
      await updateDoc(doc(db, 'deliveryPartners', currentUser.uid), {
        totalDeliveries: increment(1),
        earnings: increment(selectedOrder.totalAmount * DELIVERY_FEE_RATE),
      });
      const uid = selectedOrder.userId || selectedOrder.customerId;
      if (uid) {
        await createNotification(uid, 'order_delivered', 'Order Delivered',
          `Order #${selectedOrder.id.slice(-8)} delivered successfully!`);
      }
      setSelectedOrder(null);
      setOtpInput('');
      alert('Delivery confirmed!');
    } catch (e) {
      alert('Failed to confirm delivery.');
    }
  };

  const openNavigation = (address) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
  };

  const TABS = [
    { id: 'assigned', label: 'Assigned', count: assignedOrders.length },
    { id: 'completed', label: 'Completed', count: completedOrders.length },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <div className="dashboard-shell delivery-dashboard">
      <header className="dash-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-wrap justify-between items-center gap-4 py-4">
            <div className="flex items-center gap-3">
              <div className="brand-mark"><FaTruck className="w-5 h-5 text-white" /></div>
              <h1 className="brand-title">Delivery Hub</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <nav className="dash-nav">
                {TABS.map((tab) => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`dash-nav-item ${activeTab === tab.id ? 'active' : ''}`}>
                    {tab.label}{tab.count > 0 && ` (${tab.count})`}
                  </button>
                ))}
              </nav>
              <ThemeToggle />
              <NotificationsBell />
              <button onClick={async () => { await logout(); navigate('/login'); }} className="btn-danger">Logout</button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Today's Deliveries", value: todayDeliveries, icon: FiPackage, color: 'indigo' },
            { label: 'Earnings', value: formatCurrency(earnings), icon: FiTrendingUp, color: 'emerald' },
            { label: 'Completion Rate', value: `${completionRate}%`, icon: FiAward, color: 'amber' },
            { label: 'Badge', value: currentBadge.label, icon: FiAward, color: 'rose', emoji: currentBadge.icon },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              className="stats-card">
              <div className="flex items-center gap-3">
                <div className={`stat-icon stat-icon--${s.color}`}><s.icon className="w-5 h-5 text-white" /></div>
                <div>
                  <p className="text-xs text-muted">{s.label}</p>
                  <p className="text-lg font-bold text-white font-display">{s.emoji ? `${s.emoji} ${s.value}` : s.value}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {activeTab === 'assigned' && (
          <div>
            <h2 className="page-title">Assigned Orders</h2>
            {assignedOrders.length === 0 ? (
              <div className="empty-state"><p>No assigned orders at the moment.</p></div>
            ) : (
              <div className="space-y-6">
                {assignedOrders.map((order, i) => (
                  <motion.div key={order.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                    className="delivery-card">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-white font-display">
                          ORD{order.id.slice(-3).toUpperCase()}
                        </h3>
                        <p className="text-sm text-muted">{formatDate(order.createdAt)}</p>
                      </div>
                      <span className={`status-badge ${getStatusClass(order.status)}`}>{order.status}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-slate-300">Customer: <span className="text-white">{order.customerEmail?.split('@')[0] || 'Customer'}</span></p>
                        <p className="text-sm text-muted mt-1">Address: {order.customerAddress}</p>
                        <p className="text-sm text-muted">{order.items?.length} items · {formatCurrency(order.totalAmount)}</p>
                      </div>
                      <div className="text-sm text-amber-400 font-mono">OTP: {order.otp}</div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {order.status === 'ASSIGNED' && (
                        <button onClick={() => handleUpdateStatus(order, 'OUT_FOR_DELIVERY')} className="btn-secondary text-sm px-4 py-2">
                          Accept / Out for Delivery
                        </button>
                      )}
                      <button onClick={() => openNavigation(order.customerAddress)} className="btn-primary text-sm px-4 py-2 flex items-center gap-2">
                        <FiNavigation /> Navigate
                      </button>
                      <button onClick={() => window.open(`tel:${order.customerPhone}`)} className="btn-ghost flex items-center gap-2">
                        <FiPhone /> Call
                      </button>
                      {order.status === 'OUT_FOR_DELIVERY' && (
                        <button onClick={() => setSelectedOrder(order)} className="btn-success text-sm px-4 py-2">Confirm Delivery</button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'completed' && (
          <div>
            <h2 className="page-title">Completed Deliveries</h2>
            {completedOrders.length === 0 ? (
              <div className="empty-state"><p>No completed orders yet.</p></div>
            ) : (
              <div className="space-y-3">
                {completedOrders.map((order) => (
                  <div key={order.id} className="glass-panel flex justify-between items-center py-4">
                    <div>
                      <h3 className="font-medium text-white">ORD{order.id.slice(-3).toUpperCase()}</h3>
                      <p className="text-sm text-muted">Delivered: {formatDate(order.deliveredAt)}</p>
                    </div>
                    <span className="text-emerald-400 font-semibold">{formatCurrency(order.totalAmount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-panel">
              <h3 className="section-title">Performance Badges</h3>
              <div className="grid grid-cols-2 gap-3">
                {BADGES.map((b) => (
                  <div key={b.id} className={`badge-card ${totalDeliveries >= b.min ? 'earned' : 'locked'}`}>
                    <span className="text-2xl">{b.icon}</span>
                    <span className="text-sm font-medium text-white">{b.label}</span>
                    <span className="text-xs text-muted">{b.min}+ deliveries</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass-panel">
              <h3 className="section-title">Earnings Graph</h3>
              <div className="h-56">
                {earningsChart.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={earningsChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: '#151d32', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}
                        formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="amount" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-muted text-center pt-16">Complete deliveries to see earnings</p>}
              </div>
            </div>
            {partnerInfo && (
              <div className="glass-panel lg:col-span-2">
                <h3 className="section-title">Profile</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[['Name', partnerInfo.name], ['Phone', partnerInfo.phone], ['Vehicle', partnerInfo.vehicleType || '—'],
                    ['Status', partnerInfo.isAvailable ? 'Available' : 'Unavailable']].map(([k, v]) => (
                    <div key={k}><span className="text-sm text-muted">{k}</span><p className="text-white">{v}</p></div>
                  ))}
                </div>
                <button onClick={async () => {
                  await updateDoc(doc(db, 'deliveryPartners', currentUser.uid), { isAvailable: !partnerInfo.isAvailable });
                }} className="btn-ghost mt-4 text-sm">Toggle Availability</button>
              </div>
            )}
          </div>
        )}
      </main>

      {selectedOrder && (
        <div className="modal-overlay">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="modal-content">
            <h3 className="section-title">Confirm Delivery (OTP)</h3>
            <input type="text" value={otpInput} onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter customer OTP" className="input-field mb-4" maxLength={4} />
            <div className="flex gap-3">
              <button onClick={handleConfirmDelivery} className="btn-success flex-1">Confirm</button>
              <button onClick={() => { setSelectedOrder(null); setOtpInput(''); }} className="btn-ghost flex-1">Cancel</button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

function buildEarningsChart(completedOrders) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const map = {};
  days.forEach((d) => { map[d] = 0; });
  completedOrders.forEach((o) => {
    const d = o.deliveredAt?.toDate?.() || o.createdAt?.toDate?.();
    if (d) {
      const key = days[d.getDay()];
      map[key] = (map[key] || 0) + (o.totalAmount || 0) * DELIVERY_FEE_RATE;
    }
  });
  return days.map((day) => ({ day, amount: Math.round(map[day]) }));
}

export default DeliveryDashboard;
