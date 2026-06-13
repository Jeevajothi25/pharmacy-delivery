import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiBell, FiPackage, FiAlertTriangle, FiTruck, FiUserPlus } from 'react-icons/fi';
import { db } from '../../firebase';
import { collection, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';

const TYPE_ICONS = {
  order_placed: FiPackage,
  low_stock: FiAlertTriangle,
  delivery_delayed: FiTruck,
  new_partner: FiUserPlus,
  default: FiBell,
};

const AdminNotifications = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!currentUser) return;
    return onSnapshot(collection(db, 'notifications'), (snap) => {
      setNotifications(
        snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          .filter((n) => n.userId === currentUser.uid || n.userId === 'admin')
          .sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0))
      );
    });
  }, [currentUser]);

  const markRead = async (id) => {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  };

  const markAllRead = async () => {
    await Promise.all(
      notifications.filter((n) => !n.read).map((n) => updateDoc(doc(db, 'notifications', n.id), { read: true }))
    );
  };

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="page-title mb-0">Notifications Center</h2>
        {unread > 0 && (
          <button onClick={markAllRead} className="btn-ghost text-sm">Mark all read</button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total', value: notifications.length },
          { label: 'Unread', value: unread },
          { label: 'Orders', value: notifications.filter((n) => n.type?.includes('order')).length },
          { label: 'Alerts', value: notifications.filter((n) => n.type?.includes('stock') || n.type?.includes('delay')).length },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="stats-card py-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="text-2xl font-bold text-white font-display">{s.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="empty-state"><p>No notifications yet</p></div>
        ) : notifications.map((n, i) => {
          const Icon = TYPE_ICONS[n.type] || TYPE_ICONS.default;
          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => !n.read && markRead(n.id)}
              className={`glass-panel flex items-start gap-4 cursor-pointer transition-all ${!n.read ? 'border-indigo-500/30 bg-indigo-500/5' : ''}`}
            >
              <div className="stat-icon stat-icon--indigo flex-shrink-0">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <h4 className="font-medium text-white">{n.title}</h4>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0 mt-2" />}
                </div>
                <p className="text-sm text-muted mt-1">{n.message}</p>
                <p className="text-xs text-muted mt-2">{formatDate(n.createdAt)}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminNotifications;
