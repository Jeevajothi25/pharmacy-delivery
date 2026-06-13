import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { db } from '../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { getStatusClass } from '../utils/status';
import { formatCurrency, formatDate } from '../utils/format';
import { FiPhone } from 'react-icons/fi';

const STATUS_LABELS = {
  PLACED: 'Order Placed',
  ASSIGNED: 'Partner Assigned',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const PartnerInfo = ({ partnerId }) => {
  const [partner, setPartner] = useState(null);
  useEffect(() => {
    if (!partnerId) return;
    return onSnapshot(doc(db, 'deliveryPartners', partnerId), (snap) => {
      if (snap.exists()) setPartner(snap.data());
    });
  }, [partnerId]);

  if (!partner) return <p className="text-sm text-muted">Loading partner...</p>;
  return (
    <div className="text-sm text-muted space-y-1">
      <p><span className="text-slate-300">Name:</span> {partner.name}</p>
      <p><span className="text-slate-300">Phone:</span> {partner.phone}</p>
      <button onClick={() => window.open(`tel:${partner.phone}`)} className="link-accent text-sm mt-2 flex items-center gap-1">
        <FiPhone className="w-3 h-3" /> Call Delivery Partner
      </button>
    </div>
  );
};

const OrderTracking = ({ orders, compact = false }) => {
  const steps = ['PLACED', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const statusOrder = { PLACED: 0, ASSIGNED: 1, OUT_FOR_DELIVERY: 2, DELIVERED: 3, CANCELLED: -1 };

  if (orders.length === 0) {
    return (
      <div className="empty-state">
        <h2>No Orders Yet</h2>
        <p>You haven't placed any orders yet.</p>
      </div>
    );
  }

  const sortedOrders = [...orders].sort((a, b) => {
    const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
    const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
    return bTime - aTime;
  });

  const displayOrders = compact ? sortedOrders.slice(0, 2) : sortedOrders;

  return (
    <div>
      {!compact && <h2 className="page-title">Order Tracking</h2>}
      <div className="space-y-6">
        {displayOrders.map((order, idx) => (
          <motion.div key={order.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }} className="order-card">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white font-display">Order #{order.id.slice(-8)}</h3>
                <p className="text-sm text-muted">Placed: {formatDate(order.createdAt)}</p>
              </div>
              <span className={`status-badge ${getStatusClass(order.status)}`}>
                {STATUS_LABELS[order.status] || order.status}
              </span>
            </div>

            {!compact && (
              <>
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-slate-300 mb-2">Items</h4>
                  <div className="space-y-2">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm text-muted">
                        <span>{item.name} × {item.quantity}</span>
                        <span className="text-emerald-400">{formatCurrency(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-white/5 pt-4 mb-4 flex justify-between">
                  <span className="text-slate-300 font-medium">Total</span>
                  <span className="text-emerald-400 font-bold">{formatCurrency(order.totalAmount)}</span>
                </div>
                <div className="mb-4 text-sm text-muted space-y-1">
                  <p><span className="text-slate-300">Address:</span> {order.customerAddress}</p>
                  {order.otp && order.status !== 'DELIVERED' && (
                    <p><span className="text-slate-300">OTP:</span> <span className="text-amber-400 font-mono">{order.otp}</span></p>
                  )}
                </div>
                {order.assignedDeliveryPartnerId && (
                  <div className="mb-4 p-4 rounded-xl bg-white/3 border border-white/5">
                    <h4 className="text-sm font-medium text-slate-300 mb-2">Delivery Partner</h4>
                    <PartnerInfo partnerId={order.assignedDeliveryPartnerId} />
                  </div>
                )}
              </>
            )}

            <div className={compact ? '' : 'border-t border-white/5 pt-4'}>
              {!compact && <h4 className="text-sm font-medium text-slate-300 mb-3">Timeline</h4>}
              <div className="flex items-start justify-between gap-1 overflow-x-auto pb-2">
                {steps.map((step, i) => {
                  const active = statusOrder[order.status] >= statusOrder[step];
                  const current = order.status === step;
                  return (
                    <div key={step} className="flex-1 min-w-[70px] text-center relative">
                      {i > 0 && (
                        <div className={`absolute top-2 right-1/2 w-full h-0.5 -translate-y-1/2 ${active ? 'bg-indigo-400' : 'bg-slate-700'}`} style={{ zIndex: 0 }} />
                      )}
                      <div className={`relative z-10 w-4 h-4 rounded-full mx-auto mb-2 ${active ? 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.6)]' : 'bg-slate-600'} ${current ? 'ring-2 ring-indigo-300 ring-offset-2 ring-offset-transparent' : ''}`} />
                      <span className={`text-[10px] sm:text-xs leading-tight block ${active ? 'text-white' : 'text-slate-500'}`}>{STATUS_LABELS[step]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {!compact && (
        <div className="mt-8">
          <h3 className="section-title">Order History</h3>
          <div className="table-wrap overflow-x-auto">
            <table className="table-dark">
              <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {sortedOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="font-mono text-indigo-300">#{o.id.slice(-8)}</td>
                    <td className="text-muted text-xs">{formatDate(o.createdAt)}</td>
                    <td className="text-emerald-400">{formatCurrency(o.totalAmount)}</td>
                    <td><span className={`status-badge ${getStatusClass(o.status)}`}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderTracking;
