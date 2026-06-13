import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FiUser, FiUserCheck, FiUserX } from 'react-icons/fi';
import { db } from '../../firebase';
import { collection, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { formatCurrency, formatDate } from '../../utils/format';

const CustomerManagement = () => {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const unsubU = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.role === 'customer'));
    });
    const unsubO = onSnapshot(collection(db, 'orders'), (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => { unsubU(); unsubO(); };
  }, []);

  const activeCustomers = useMemo(() => {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const activeIds = new Set();
    orders.forEach((o) => {
      const t = o.createdAt?.toDate?.()?.getTime() || 0;
      if (t > thirtyDaysAgo) activeIds.add(o.userId);
    });
    return activeIds.size;
  }, [orders]);

  const blockedCount = users.filter((u) => u.blocked).length;

  const getCustomerOrders = (userId) =>
    orders.filter((o) => o.userId === userId).sort((a, b) => {
      const ta = a.createdAt?.toDate?.() || new Date(0);
      const tb = b.createdAt?.toDate?.() || new Date(0);
      return tb - ta;
    });

  const toggleBlock = async (user) => {
    await updateDoc(doc(db, 'users', user.id), { blocked: !user.blocked });
  };

  const statCards = [
    { label: 'Total Customers', value: users.length, icon: FiUser, color: 'indigo' },
    { label: 'Active (30 days)', value: activeCustomers, icon: FiUserCheck, color: 'emerald' },
    { label: 'Blocked Users', value: blockedCount, icon: FiUserX, color: 'rose' },
  ];

  return (
    <div>
      <h2 className="page-title">Customer Management</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {statCards.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="stats-card"
          >
            <div className="flex items-center gap-4">
              <div className={`stat-icon stat-icon--${s.color}`}>
                <s.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted">{s.label}</p>
                <p className="text-2xl font-bold text-white font-display">{s.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="table-wrap overflow-x-auto">
        <table className="table-dark">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>Orders</th>
              <th>Total Spent</th>
              <th>Last Order</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-muted">No customers registered yet</td></tr>
            ) : users.map((user) => {
              const userOrders = getCustomerOrders(user.id);
              const totalSpent = userOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
              return (
                <tr key={user.id}>
                  <td>
                    <div className="font-medium text-white">{user.name || '—'}</div>
                    <div className="text-xs text-muted">{user.email}</div>
                  </td>
                  <td className="text-muted">{user.phone || '—'}</td>
                  <td>{userOrders.length}</td>
                  <td className="text-emerald-400">{formatCurrency(totalSpent)}</td>
                  <td className="text-muted text-xs">
                    {userOrders[0] ? formatDate(userOrders[0].createdAt) : '—'}
                  </td>
                  <td>
                    <span className={`status-badge ${user.blocked ? 'status-placed' : 'status-delivered'}`}>
                      {user.blocked ? 'Blocked' : 'Active'}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => toggleBlock(user)}
                      className={`action-link ${user.blocked ? 'action-link--emerald' : 'action-link--rose'}`}
                    >
                      {user.blocked ? 'Unblock' : 'Block'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CustomerManagement;
