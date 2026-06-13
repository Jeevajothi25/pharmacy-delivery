import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { FiHeart, FiSearch } from 'react-icons/fi';
import { formatCurrency } from '../utils/format';

const MedicineList = ({ addToCart, initialCategory = null, favorites = [], onToggleFavorite }) => {
  const [medicines, setMedicines] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialCategory) setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    return onSnapshot(collection(db, 'medicines'), (snapshot) => {
      setMedicines(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
  }, []);

  const filteredMedicines = medicines.filter((medicine) => {
    const matchesSearch = medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || medicine.category === selectedCategory;
    return matchesSearch && matchesCategory && medicine.stock > 0;
  });

  const categories = ['all', ...new Set(medicines.map((m) => m.category).filter(Boolean))];
  const recommended = medicines.filter((m) => m.stock > 0).slice(0, 3);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-4">
        <div className="spinner" />
        <p className="text-muted">Loading medicines...</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="page-title">Browse Medicines</h2>

      {recommended.length > 0 && (
        <div className="glass-panel mb-6">
          <h3 className="text-sm font-medium text-muted mb-3">Recommended for you</h3>
          <div className="flex flex-wrap gap-2">
            {recommended.map((m) => (
              <button key={m.id} onClick={() => addToCart(m)} className="category-chip text-xs">
                {m.name} · {formatCurrency(m.price)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <FiSearch className="search-icon" />
          <input type="text" placeholder="Search medicines..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)} className="search-bar w-full" />
        </div>
        <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="input-field">
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {['Fever', 'Diabetes', 'Heart', 'Vitamins'].map((cat) => (
          <button key={cat} onClick={() => setSelectedCategory(cat)}
            className={`category-chip ${selectedCategory === cat ? 'active' : ''}`}>{cat}</button>
        ))}
      </div>

      {filteredMedicines.length === 0 ? (
        <div className="empty-state"><p>No medicines found matching your criteria.</p></div>
      ) : (
        <div className="medicine-grid">
          {filteredMedicines.map((medicine, i) => (
            <motion.div key={medicine.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }} className="medicine-card">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">{medicine.name}</h3>
                  {medicine.category && <span className="pill-tag">{medicine.category}</span>}
                </div>
                <div className="flex items-center gap-2">
                  {onToggleFavorite && (
                    <button onClick={() => onToggleFavorite(medicine.id)}
                      className={favorites.includes(medicine.id) ? 'text-rose-400' : 'text-muted'}>
                      <FiHeart fill={favorites.includes(medicine.id) ? 'currentColor' : 'none'} />
                    </button>
                  )}
                  <span className="text-xl font-bold text-emerald-400">{formatCurrency(medicine.price)}</span>
                </div>
              </div>
              {medicine.description && <p className="text-muted text-sm mb-4">{medicine.description}</p>}
              <div className="flex justify-between items-center mb-4">
                <span className={`text-sm font-medium ${medicine.stock > 10 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  Stock: {medicine.stock}
                </span>
                {medicine.manufacturer && <span className="text-sm text-muted">{medicine.manufacturer}</span>}
              </div>
              <button onClick={() => addToCart(medicine)} className="btn-primary w-full py-2">Add to Cart</button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MedicineList;
