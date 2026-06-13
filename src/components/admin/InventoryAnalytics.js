import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import { db } from '../../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { formatCurrency } from '../../utils/format';

const COLORS = ['#818cf8', '#2dd4bf', '#fbbf24', '#f87171', '#34d399', '#a78bfa'];

const InventoryAnalytics = () => {
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const unsubM = onSnapshot(collection(db, 'medicines'), (snap) => {
      setMedicines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubO = onSnapshot(collection(db, 'orders'), (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => { unsubM(); unsubO(); };
  }, []);

  const mostSold = useMemo(() => {
    const counts = {};
    orders.filter((o) => o.status === 'DELIVERED').forEach((order) => {
      order.items?.forEach((item) => {
        counts[item.name] = (counts[item.name] || 0) + item.quantity;
      });
    });
    return Object.entries(counts)
      .map(([name, qty]) => ({ name: name.length > 12 ? `${name.slice(0, 12)}…` : name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [orders]);

  const lowStock = useMemo(() =>
    medicines.filter((m) => m.stock < 10).map((m) => ({ name: m.name.slice(0, 10), stock: m.stock })),
  [medicines]);

  const monthlyRevenue = useMemo(() => {
    const months = {};
    orders.filter((o) => o.status === 'DELIVERED').forEach((order) => {
      const d = order.deliveredAt?.toDate?.() || order.createdAt?.toDate?.() || new Date();
      const key = d.toLocaleString('en-IN', { month: 'short' });
      months[key] = (months[key] || 0) + (order.totalAmount || 0);
    });
    return Object.entries(months).map(([month, revenue]) => ({ month, revenue }));
  }, [orders]);

  const ordersByCategory = useMemo(() => {
    const cats = {};
    orders.forEach((order) => {
      order.items?.forEach((item) => {
        const med = medicines.find((m) => m.id === item.medicineId || m.name === item.name);
        const cat = med?.category || 'Other';
        cats[cat] = (cats[cat] || 0) + 1;
      });
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value }));
  }, [orders, medicines]);

  const chartCard = (title, children) => (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel chart-panel"
    >
      <h3 className="section-title mb-4">{title}</h3>
      <div className="h-64">{children}</div>
    </motion.div>
  );

  return (
    <div>
      <h2 className="page-title">Inventory Analytics</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {chartCard('Most Sold Medicines', mostSold.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mostSold}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#151d32', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}
              />
              <Bar dataKey="qty" fill="#818cf8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <p className="text-muted text-center pt-20">No sales data yet</p>)}

        {chartCard('Low Stock Medicines', lowStock.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={lowStock}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#151d32', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
              <Bar dataKey="stock" fill="#f87171" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <p className="text-muted text-center pt-20">All medicines well stocked</p>)}

        {chartCard('Monthly Revenue', monthlyRevenue.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
              <Tooltip
                formatter={(v) => formatCurrency(v)}
                contentStyle={{ background: '#151d32', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}
              />
              <Line type="monotone" dataKey="revenue" stroke="#2dd4bf" strokeWidth={2} dot={{ fill: '#2dd4bf' }} />
            </LineChart>
          </ResponsiveContainer>
        ) : <p className="text-muted text-center pt-20">No revenue data yet</p>)}

        {chartCard('Orders by Category', ordersByCategory.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={ordersByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {ordersByCategory.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip contentStyle={{ background: '#151d32', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        ) : <p className="text-muted text-center pt-20">No category data yet</p>)}
      </div>
    </div>
  );
};

export default InventoryAnalytics;
