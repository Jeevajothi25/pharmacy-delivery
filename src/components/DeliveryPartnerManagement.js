import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { updateDoc, deleteDoc, doc, onSnapshot, collection } from 'firebase/firestore';

import { formatCurrency } from '../utils/format';

const emptyForm = { name: '', email: '', phone: '', vehicleType: '', licenseNumber: '', isAvailable: true };

const DeliveryPartnerManagement = () => {
  const [partners, setPartners] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return onSnapshot(collection(db, 'deliveryPartners'), (snapshot) => {
      setPartners(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingPartner) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'deliveryPartners', editingPartner.id), {
        name: formData.name, phone: formData.phone,
        vehicleType: formData.vehicleType, licenseNumber: formData.licenseNumber,
        isAvailable: formData.isAvailable,
      });
      setFormData(emptyForm); setShowForm(false); setEditingPartner(null);
    } catch (error) {
      console.error('Error saving delivery partner:', error);
      alert('Failed to save delivery partner. Please try again.');
    }
    setLoading(false);
  };

  const toggleAvailability = async (partnerId, currentStatus) => {
    try {
      await updateDoc(doc(db, 'deliveryPartners', partnerId), { isAvailable: !currentStatus });
    } catch (error) {
      console.error('Error updating availability:', error);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="page-title mb-1">Delivery Partner Management</h2>
        <p className="text-muted text-sm">Partners register via sign-up. Manage availability and details here.</p>
      </div>

      {showForm && editingPartner && (
        <div className="glass-panel mb-6">
          <h3 className="section-title">Edit Partner</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label-field">Full Name *</label>
                <input type="text" required className="input-field" value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Email</label>
                <input type="email" disabled className="input-field opacity-60" value={formData.email} />
              </div>
              <div>
                <label className="label-field">Phone *</label>
                <input type="tel" required className="input-field" value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Vehicle Type</label>
                <select className="select-field" value={formData.vehicleType}
                  onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}>
                  <option value="">Select...</option>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Car">Car</option>
                  <option value="Van">Van</option>
                  <option value="Bicycle">Bicycle</option>
                </select>
              </div>
              <div>
                <label className="label-field">License Number</label>
                <input type="text" className="input-field" value={formData.licenseNumber}
                  onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })} />
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input type="checkbox" id="isAvailable" checked={formData.isAvailable}
                  onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                  className="h-4 w-4 rounded border-white/20 bg-white/5 text-indigo-500" />
                <label htmlFor="isAvailable" className="text-sm text-slate-300">Available for deliveries</label>
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={loading} className="btn-success">{loading ? 'Saving...' : 'Update'}</button>
              <button type="button" onClick={() => { setShowForm(false); setEditingPartner(null); }} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Partners', value: partners.length, color: 'text-white' },
          { label: 'Available', value: partners.filter((p) => p.isAvailable).length, color: 'text-emerald-400' },
          { label: 'Total Deliveries', value: partners.reduce((s, p) => s + (p.totalDeliveries || 0), 0), color: 'text-indigo-400' },
        ].map((s) => (
          <div key={s.label} className="stats-card py-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className={`text-2xl font-bold font-display ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="table-wrap overflow-x-auto">
        <table className="table-dark">
          <thead>
            <tr>
              <th>Name</th><th>Contact</th><th>Vehicle</th><th>Status</th><th>Deliveries</th><th>Earnings</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {partners.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-muted">No partners yet. They can register via the sign-up page.</td></tr>
            ) : partners.map((partner) => (
              <tr key={partner.id}>
                <td>
                  <div className="font-medium text-white">{partner.name}</div>
                  {partner.licenseNumber && <div className="text-xs text-muted">License: {partner.licenseNumber}</div>}
                </td>
                <td>
                  <div>{partner.email}</div>
                  <div className="text-xs text-muted">{partner.phone}</div>
                </td>
                <td className="text-muted">{partner.vehicleType || '—'}</td>
                <td>
                  <span className={`status-badge ${partner.isAvailable ? 'status-delivered' : 'status-placed'}`}>
                    {partner.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </td>
                <td>{partner.totalDeliveries || 0}</td>
                <td className="text-emerald-400">{formatCurrency(partner.earnings || 0)}</td>
                <td>
                  <button onClick={() => toggleAvailability(partner.id, partner.isAvailable)}
                    className={`action-link mr-3 ${partner.isAvailable ? 'action-link--amber' : 'action-link--emerald'}`}>
                    {partner.isAvailable ? 'Disable' : 'Enable'}
                  </button>
                  <button onClick={() => {
                    setEditingPartner(partner);
                    setFormData({ name: partner.name, email: partner.email, phone: partner.phone,
                      vehicleType: partner.vehicleType || '', licenseNumber: partner.licenseNumber || '',
                      isAvailable: partner.isAvailable });
                    setShowForm(true);
                  }} className="action-link action-link--indigo mr-3">Edit</button>
                  <button onClick={async () => {
                    if (window.confirm('Delete this partner?')) await deleteDoc(doc(db, 'deliveryPartners', partner.id));
                  }} className="action-link action-link--rose">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DeliveryPartnerManagement;
