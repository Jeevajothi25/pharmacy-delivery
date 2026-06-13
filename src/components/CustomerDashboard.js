import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logout } from '../utils/auth';
import MedicineList from './MedicineList';
import Cart from './Cart';
import OrderTracking from './OrderTracking';
import NotificationsBell from './NotificationsBell';
import ThemeToggle from './ThemeToggle';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, addDoc } from 'firebase/firestore';
import { FaPills } from 'react-icons/fa';
import { FiHeart, FiZap, FiShoppingBag, FiClock, FiMapPin } from 'react-icons/fi';
import { formatCurrency } from '../utils/format';

const CATEGORIES = ['Fever', 'Diabetes', 'Heart', 'Vitamins'];

const CustomerDashboard = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pharmacy-favorites') || '[]'); } catch { return []; }
  });
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [showEmergency, setShowEmergency] = useState(false);
  const [emergencyNote, setEmergencyNote] = useState('');
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();

  const userName = userProfile?.name?.split(' ')[0] || currentUser?.email?.split('@')[0] || 'there';

  useEffect(() => {
    if (!currentUser) return;
    const ordersQuery = query(collection(db, 'orders'), where('userId', '==', currentUser.uid));
    const unsubOrders = onSnapshot(ordersQuery, (snapshot) => {
      setOrders(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubMeds = onSnapshot(collection(db, 'medicines'), (snapshot) => {
      setMedicines(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => { unsubOrders(); unsubMeds(); };
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('pharmacy-favorites', JSON.stringify(favorites));
  }, [favorites]);

  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED');
  const recentMedicines = useMemo(() => {
    const names = new Set();
    const result = [];
    [...orders].sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0))
      .forEach((order) => {
        order.items?.forEach((item) => {
          if (!names.has(item.name)) {
            names.add(item.name);
            const med = medicines.find((m) => m.id === item.medicineId || m.name === item.name);
            if (med) result.push(med);
          }
        });
      });
    return result.slice(0, 4);
  }, [orders, medicines]);

  const featuredMedicines = medicines.filter((m) => m.stock > 0).slice(0, 4);
  const favoriteMedicines = medicines.filter((m) => favorites.includes(m.id));

  const toggleFavorite = (id) => {
    setFavorites((prev) => prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]);
  };

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); } catch (e) { console.error(e); }
  };

  const addToCart = (medicine) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === medicine.id);
      if (existing) return prev.map((item) => item.id === medicine.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...medicine, quantity: 1 }];
    });
    setActiveTab('cart');
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((item) => item.id !== id));
  const updateQuantity = (id, qty) => {
    if (qty <= 0) { removeFromCart(id); return; }
    setCart((prev) => prev.map((item) => item.id === id ? { ...item, quantity: qty } : item));
  };

  const submitEmergency = async () => {
    if (!emergencyNote.trim()) return;
    await addDoc(collection(db, 'notifications'), {
      userId: 'admin',
      type: 'emergency',
      title: 'Emergency Medicine Request',
      message: `${userName} (${currentUser.email}): ${emergencyNote}`,
      read: false,
      createdAt: new Date(),
    });
    setEmergencyNote('');
    setShowEmergency(false);
    alert('Emergency request sent! Our team will contact you shortly.');
  };

  const getTotalItems = () => cart.reduce((t, item) => t + item.quantity, 0);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'medicines', label: 'Medicines' },
    { id: 'orders', label: 'Orders', badge: activeOrders.length },
    { id: 'cart', label: 'Cart', badge: getTotalItems() },
  ];

  return (
    <div className="dashboard-shell customer-dashboard">
      <header className="nav-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-wrap justify-between items-center gap-4 py-4">
            <div className="flex items-center gap-3">
              <div className="brand-mark"><FaPills className="w-5 h-5 text-white" /></div>
              <h1 className="brand-title">PharmacyHub</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {navItems.map((item) => (
                <button key={item.id} onClick={() => setActiveTab(item.id)}
                  className={`nav-item relative ${activeTab === item.id ? 'active' : ''}`}>
                  {item.label}
                  {item.badge > 0 && <span className="notification-badge">{item.badge}</span>}
                </button>
              ))}
              <ThemeToggle />
              <NotificationsBell />
              <button onClick={handleLogout} className="btn-danger">Logout</button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {activeTab === 'home' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            <div className="hero-banner">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-white font-display">
                  Hello {userName} 👋
                </h2>
                <p className="text-muted mt-1">Need medicines today? We deliver to your doorstep.</p>
              </div>
              <button onClick={() => setShowEmergency(true)} className="btn-danger flex items-center gap-2 text-sm">
                <FiZap /> Emergency Request
              </button>
            </div>

            <section>
              <h3 className="section-title flex items-center gap-2"><FiShoppingBag /> Featured Medicines</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {featuredMedicines.map((med, i) => (
                  <motion.div key={med.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                    className="medicine-card compact">
                    <div className="flex justify-between items-start">
                      <h4 className="font-semibold text-white">{med.name}</h4>
                      <button onClick={() => toggleFavorite(med.id)} className={favorites.includes(med.id) ? 'text-rose-400' : 'text-muted'}>
                        <FiHeart className="w-4 h-4" fill={favorites.includes(med.id) ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <p className="text-emerald-400 font-bold mt-2">{formatCurrency(med.price)}</p>
                    <button onClick={() => addToCart(med)} className="btn-primary w-full mt-3 text-sm py-2">Add to Cart</button>
                  </motion.div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="section-title">Categories</h3>
              <div className="flex flex-wrap gap-3">
                {CATEGORIES.map((cat) => (
                  <button key={cat} onClick={() => { setCategoryFilter(cat); setActiveTab('medicines'); }}
                    className="category-chip">{cat}</button>
                ))}
              </div>
            </section>

            <section className="glass-panel">
              <h3 className="section-title flex items-center gap-2"><FiMapPin /> Nearby Pharmacy Offers</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: '20% Off Vitamins', desc: 'Valid till month end', color: 'emerald' },
                  { title: 'Free Delivery', desc: 'Orders above ₹499', color: 'indigo' },
                  { title: 'Health Checkup', desc: 'Book at partner clinics', color: 'amber' },
                ].map((offer) => (
                  <div key={offer.title} className={`offer-card offer-card--${offer.color}`}>
                    <h4 className="font-semibold text-white">{offer.title}</h4>
                    <p className="text-sm text-muted mt-1">{offer.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {recentMedicines.length > 0 && (
              <section>
                <h3 className="section-title flex items-center gap-2"><FiClock /> Recently Ordered</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {recentMedicines.map((med) => (
                    <div key={med.id} className="glass-panel py-3 px-4 flex justify-between items-center">
                      <span className="text-white text-sm font-medium">{med.name}</span>
                      <button onClick={() => addToCart(med)} className="link-accent text-xs">Reorder</button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {favoriteMedicines.length > 0 && (
              <section>
                <h3 className="section-title flex items-center gap-2"><FiHeart /> Favorites</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {favoriteMedicines.map((med) => (
                    <div key={med.id} className="medicine-card compact">
                      <h4 className="font-medium text-white text-sm">{med.name}</h4>
                      <button onClick={() => addToCart(med)} className="btn-secondary w-full mt-2 text-xs py-1.5">Add</button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeOrders.length > 0 && (
              <section>
                <h3 className="section-title">Current Orders</h3>
                <OrderTracking orders={activeOrders} compact />
                <button onClick={() => setActiveTab('orders')} className="link-accent text-sm mt-2">View all orders →</button>
              </section>
            )}
          </motion.div>
        )}

        {activeTab === 'medicines' && (
          <MedicineList addToCart={addToCart} initialCategory={categoryFilter} favorites={favorites} onToggleFavorite={toggleFavorite} />
        )}
        {activeTab === 'cart' && (
          <Cart cart={cart} removeFromCart={removeFromCart} updateQuantity={updateQuantity} setCart={setCart} onOrderPlaced={() => setActiveTab('orders')} />
        )}
        {activeTab === 'orders' && <OrderTracking orders={orders} />}
      </main>

      {showEmergency && (
        <div className="modal-overlay">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="modal-content">
            <h3 className="section-title flex items-center gap-2"><FiZap className="text-rose-400" /> Emergency Medicine Request</h3>
            <p className="text-sm text-muted mb-4">Describe the medicine you need urgently. Our team will respond ASAP.</p>
            <textarea rows={3} className="input-field w-full mb-4" placeholder="Medicine name, dosage, urgency..."
              value={emergencyNote} onChange={(e) => setEmergencyNote(e.target.value)} />
            <div className="flex gap-3">
              <button onClick={submitEmergency} className="btn-danger flex-1">Send Request</button>
              <button onClick={() => setShowEmergency(false)} className="btn-ghost flex-1">Cancel</button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
