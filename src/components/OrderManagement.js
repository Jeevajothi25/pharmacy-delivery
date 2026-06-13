import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { createNotification } from '../utils/notifications';
import { getStatusClass } from '../utils/status';
import { formatCurrency, formatDate } from '../utils/format';

const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedPartner, setSelectedPartner] = useState('');

  useEffect(() => {
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
      const ordersData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setOrders(ordersData.sort((a, b) => {
        const statusOrder = { PLACED: 0, ASSIGNED: 1, OUT_FOR_DELIVERY: 2, DELIVERED: 3, CANCELLED: 4 };
        if (statusOrder[a.status] !== statusOrder[b.status]) return statusOrder[a.status] - statusOrder[b.status];
        const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return bTime - aTime;
      }));
    });
    const unsubscribePartners = onSnapshot(collection(db, 'deliveryPartners'), (snapshot) => {
      setDeliveryPartners(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.isAvailable));
    });
    return () => { unsubscribeOrders(); unsubscribePartners(); };
  }, []);

  const handleAssignDelivery = async () => {
    if (!selectedOrder || !selectedPartner) return alert('Please select an order and delivery partner');
    try {
      await updateDoc(doc(db, 'orders', selectedOrder.id), {
        assignedDeliveryPartnerId: selectedPartner, status: 'ASSIGNED', assignedAt: new Date(),
      });
      const partner = deliveryPartners.find((p) => p.id === selectedPartner);
      const orderUserId = selectedOrder.userId || selectedOrder.customerId;
      await createNotification(orderUserId, 'order_assigned', 'Delivery Partner Assigned',
        `Order #${selectedOrder.id.slice(-8)} assigned to ${partner?.name || 'a delivery partner'}.`);
      await createNotification(selectedPartner, 'new_delivery', 'New Delivery Assignment',
        `You have been assigned order #${selectedOrder.id.slice(-8)}.`);
      setSelectedOrder(null);
      setSelectedPartner('');
      alert('Delivery partner assigned successfully!');
    } catch (error) {
      alert('Failed to assign delivery partner.');
    }
  };

  const handleUpdateStatus = async (order, newStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), { status: newStatus, updatedAt: new Date() });
      const orderUserId = order.userId || order.customerId;
      const statusMessages = {
        OUT_FOR_DELIVERY: 'Your order is out for delivery!',
        DELIVERED: 'Your order has been delivered!',
        CANCELLED: 'Your order has been cancelled.',
      };
      if (statusMessages[newStatus] && orderUserId) {
        await createNotification(orderUserId, 'order_status', 'Order Update', statusMessages[newStatus]);
      }
    } catch (error) {
      alert('Failed to update order status.');
    }
  };

  const handleCancelOrder = async (order) => {
    if (!window.confirm('Cancel this order?')) return;
    await handleUpdateStatus(order, 'CANCELLED');
  };

  const pendingOrders = orders.filter((o) => o.status === 'PLACED');
  const assignedOrders = orders.filter((o) => o.status === 'ASSIGNED');
  const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length;

  const miniStats = [
    { label: 'Total', value: orders.length, color: 'text-white' },
    { label: 'Pending', value: pendingOrders.length, color: 'text-indigo-400' },
    { label: 'Assigned', value: assignedOrders.length, color: 'text-amber-400' },
    { label: 'Delivered', value: deliveredCount, color: 'text-emerald-400' },
  ];

  return (
    <div>
      <h2 className="page-title">Order Management</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {miniStats.map((s) => (
          <div key={s.label} className="stats-card py-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className={`text-2xl font-bold font-display ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {pendingOrders.length > 0 && (
        <div className="glass-panel mb-6">
          <h3 className="section-title">Assign Delivery Partner</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label-field">Select Order</label>
              <select className="select-field" value={selectedOrder?.id || ''}
                onChange={(e) => setSelectedOrder(orders.find((o) => o.id === e.target.value))}>
                <option value="">Select an order...</option>
                {pendingOrders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.id.slice(-8)} - {formatCurrency(order.totalAmount)} - {order.customerAddress}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Delivery Partner</label>
              <select className="select-field" value={selectedPartner} onChange={(e) => setSelectedPartner(e.target.value)}>
                <option value="">Select partner...</option>
                {deliveryPartners.map((partner) => (
                  <option key={partner.id} value={partner.id}>{partner.name} - {partner.phone}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button onClick={handleAssignDelivery} disabled={!selectedOrder || !selectedPartner}
                className="btn-primary w-full disabled:opacity-40">Assign Delivery</button>
            </div>
          </div>
        </div>
      )}

      <div className="table-wrap overflow-x-auto">
        <table className="table-dark">
          <thead>
            <tr>
              <th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Created</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="font-mono text-indigo-300">#{order.id.slice(-8)}</td>
                <td>
                  <div className="text-white">{order.customerEmail}</div>
                  <div className="text-xs text-muted">{order.customerPhone}</div>
                </td>
                <td>{order.items.length} items</td>
                <td className="text-emerald-400">{formatCurrency(order.totalAmount)}</td>
                <td><span className={`status-badge ${getStatusClass(order.status)}`}>{order.status}</span></td>
                <td className="text-muted text-xs">{formatDate(order.createdAt)}</td>
                <td className="space-x-2">
                  {order.status === 'ASSIGNED' && (
                    <button onClick={() => handleUpdateStatus(order, 'OUT_FOR_DELIVERY')} className="action-link action-link--amber">Out for Delivery</button>
                  )}
                  {order.status === 'OUT_FOR_DELIVERY' && (
                    <button onClick={() => handleUpdateStatus(order, 'DELIVERED')} className="action-link action-link--emerald">Delivered</button>
                  )}
                  {['PLACED', 'ASSIGNED'].includes(order.status) && (
                    <button onClick={() => handleCancelOrder(order)} className="action-link action-link--rose">Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OrderManagement;
