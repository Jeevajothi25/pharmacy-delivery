import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { db } from '../firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { createNotification } from '../utils/notifications';
import { formatCurrency, daysUntil } from '../utils/format';
import { FiAlertTriangle } from 'react-icons/fi';

const emptyForm = { name: '', description: '', price: '', stock: '', category: '', manufacturer: '', expiryDate: '' };

const MedicineManagement = () => {
  const [medicines, setMedicines] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return onSnapshot(collection(db, 'medicines'), (snapshot) => {
      setMedicines(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const expiringSoon = medicines
    .filter((m) => m.expiryDate && daysUntil(m.expiryDate) !== null && daysUntil(m.expiryDate) <= 30 && daysUntil(m.expiryDate) > 0)
    .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const medicineData = {
        ...formData,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock, 10),
        createdAt: editingMedicine ? editingMedicine.createdAt : new Date(),
      };
      if (editingMedicine) {
        await updateDoc(doc(db, 'medicines', editingMedicine.id), medicineData);
      } else {
        await addDoc(collection(db, 'medicines'), medicineData);
      }
      if (medicineData.stock < 10) {
        await createNotification('admin', 'low_stock', 'Low Stock Alert',
          `${medicineData.name} is running low (${medicineData.stock} units left)`);
      }
      setFormData(emptyForm);
      setShowForm(false);
      setEditingMedicine(null);
    } catch (error) {
      alert('Failed to save medicine.');
    }
    setLoading(false);
  };

  const getStockStatus = (stock) => {
    if (stock === 0) return { text: 'Out of Stock', color: 'text-rose-400' };
    if (stock < 10) return { text: 'Low Stock', color: 'text-amber-400' };
    return { text: 'In Stock', color: 'text-emerald-400' };
  };

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h2 className="page-title mb-0">Medicine Management</h2>
        <button onClick={() => { setShowForm(true); setEditingMedicine(null); setFormData(emptyForm); }} className="btn-primary">
          Add Medicine
        </button>
      </div>

      {expiringSoon.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-panel mb-6 border-amber-500/20">
          <h3 className="section-title flex items-center gap-2">
            <FiAlertTriangle className="text-amber-400" /> Medicines Expiring Soon
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {expiringSoon.map((m) => (
              <div key={m.id} className="expiry-alert">
                <p className="font-medium text-white">{m.name}</p>
                <p className="text-sm text-amber-400">Expires in {daysUntil(m.expiryDate)} days</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {showForm && (
        <div className="glass-panel mb-6">
          <h3 className="section-title">{editingMedicine ? 'Edit Medicine' : 'Add New Medicine'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label-field">Medicine Name *</label>
                <input type="text" required className="input-field" value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Category</label>
                <select className="select-field" value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                  <option value="">Select...</option>
                  {['Fever', 'Diabetes', 'Heart', 'Vitamins', 'Antibiotics', 'Pain Relief'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Price (₹) *</label>
                <input type="number" step="0.01" required className="input-field" value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Stock *</label>
                <input type="number" required className="input-field" value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Manufacturer</label>
                <input type="text" className="input-field" value={formData.manufacturer}
                  onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Expiry Date</label>
                <input type="date" className="input-field" value={formData.expiryDate}
                  onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label-field">Description</label>
              <textarea rows={3} className="input-field" value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={loading} className="btn-success">{loading ? 'Saving...' : 'Save'}</button>
              <button type="button" onClick={() => { setShowForm(false); setEditingMedicine(null); }} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-wrap overflow-x-auto">
        <table className="table-dark">
          <thead>
            <tr>
              <th>Medicine</th><th>Category</th><th>Price</th><th>Stock</th><th>Expiry</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {medicines.map((medicine) => {
              const stockStatus = getStockStatus(medicine.stock);
              const days = medicine.expiryDate ? daysUntil(medicine.expiryDate) : null;
              return (
                <tr key={medicine.id}>
                  <td>
                    <div className="font-medium text-white">{medicine.name}</div>
                    {medicine.description && <div className="text-xs text-muted mt-0.5">{medicine.description}</div>}
                  </td>
                  <td><span className="pill-tag">{medicine.category || 'Uncategorized'}</span></td>
                  <td className="text-emerald-400">{formatCurrency(medicine.price)}</td>
                  <td>
                    <div>{medicine.stock}</div>
                    <div className={`text-xs ${stockStatus.color}`}>{stockStatus.text}</div>
                  </td>
                  <td className={`text-xs ${days !== null && days <= 30 ? 'text-amber-400' : 'text-muted'}`}>
                    {medicine.expiryDate ? (days !== null && days <= 0 ? 'Expired' : `${days}d left`) : '—'}
                  </td>
                  <td>
                    <button onClick={() => {
                      setEditingMedicine(medicine);
                      setFormData({
                        name: medicine.name, description: medicine.description || '',
                        price: medicine.price.toString(), stock: medicine.stock.toString(),
                        category: medicine.category || '', manufacturer: medicine.manufacturer || '',
                        expiryDate: medicine.expiryDate || '',
                      });
                      setShowForm(true);
                    }} className="action-link action-link--indigo mr-3">Edit</button>
                    <button onClick={async () => {
                      if (window.confirm('Delete this medicine?')) {
                        await deleteDoc(doc(db, 'medicines', medicine.id));
                      }
                    }} className="action-link action-link--rose">Delete</button>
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

export default MedicineManagement;
