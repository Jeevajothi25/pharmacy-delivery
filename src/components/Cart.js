import React, { useState } from 'react';
import { auth, db } from '../firebase';
import {
  collection,
  doc,
  getDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { createNotification } from '../utils/notifications';
import { formatCurrency } from '../utils/format';

const Cart = ({ cart, removeFromCart, updateQuantity, setCart, onOrderPlaced }) => {
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const handlePlaceOrder = async () => {
    if (!deliveryAddress.trim() || !phoneNumber.trim()) {
      alert('Please provide delivery address and phone number');
      return;
    }

    setIsPlacingOrder(true);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error('User not authenticated');

      for (const item of cart) {
        const medicineRef = doc(db, 'medicines', item.id);
        const medicineSnap = await getDoc(medicineRef);
        if (!medicineSnap.exists()) {
          throw new Error(`${item.name} is no longer available`);
        }
        const stock = medicineSnap.data().stock;
        if (stock < item.quantity) {
          throw new Error(`Insufficient stock for ${item.name}. Only ${stock} left.`);
        }
      }

      const otp = Math.floor(1000 + Math.random() * 9000);
      const batch = writeBatch(db);
      const orderRef = doc(collection(db, 'orders'));

      batch.set(orderRef, {
        userId: user.uid,
        customerEmail: user.email,
        customerPhone: phoneNumber,
        customerAddress: deliveryAddress,
        items: cart.map((item) => ({
          medicineId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
        })),
        totalAmount: getTotalPrice(),
        status: 'PLACED',
        assignedDeliveryPartnerId: null,
        otp,
        createdAt: serverTimestamp(),
      });

      for (const item of cart) {
        const medicineRef = doc(db, 'medicines', item.id);
        const medicineSnap = await getDoc(medicineRef);
        const newStock = medicineSnap.data().stock - item.quantity;
        batch.update(medicineRef, { stock: newStock });
      }

      await batch.commit();

      await createNotification(
        user.uid,
        'order_placed',
        'Order Placed',
        `Your order #${orderRef.id.slice(-8)} has been placed. OTP: ${otp}`
      );
      await createNotification(
        'admin',
        'order_placed',
        'New Order Received',
        `Order #${orderRef.id.slice(-8)} from ${user.email} — ${formatCurrency(getTotalPrice())}`
      );

      setCart([]);
      setDeliveryAddress('');
      setPhoneNumber('');

      if (onOrderPlaced) onOrderPlaced();

      alert(`Order placed successfully! Your OTP for delivery verification is: ${otp}`);
    } catch (error) {
      console.error('Error placing order:', error);
      alert(error.message || 'Failed to place order. Please try again.');
    }

    setIsPlacingOrder(false);
  };

  if (cart.length === 0) {
    return (
      <div className="empty-state">
        <h2>Your Cart is Empty</h2>
        <p>Add some medicines to your cart to place an order.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Shopping Cart</h2>

      <div className="glass-dark rounded-xl p-6 mb-6">
        <div className="space-y-4">
          {cart.map((item) => (
            <div key={item.id} className="cart-item">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-white">{item.name}</h3>
                  <p className="text-gray-400">{formatCurrency(item.price)} per unit</p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 rounded-full bg-gray-600 hover:bg-gray-500 flex items-center justify-center transition-colors"
                  >
                    -
                  </button>
                  <span className="w-12 text-center text-white">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 rounded-full bg-gray-600 hover:bg-gray-500 flex items-center justify-center transition-colors"
                  >
                    +
                  </button>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-green-400">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-400 hover:text-red-300 text-sm transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-white/10">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xl font-bold text-white">Total:</span>
            <span className="text-xl font-bold text-green-400">
              {formatCurrency(getTotalPrice())}
            </span>
          </div>
        </div>
      </div>

      <div className="glass-dark rounded-xl p-6 mb-6">
        <h3 className="text-lg font-semibold text-white mb-4">Delivery Information</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Delivery Address
            </label>
            <textarea
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              rows={3}
              className="input-field w-full"
              placeholder="Enter your complete delivery address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="input-field w-full"
              placeholder="Enter your phone number"
            />
          </div>
        </div>
      </div>

      <button
        onClick={handlePlaceOrder}
        disabled={isPlacingOrder || !deliveryAddress.trim() || !phoneNumber.trim()}
        className="btn-success w-full flex items-center justify-center gap-2"
      >
        {isPlacingOrder ? (
          <>
            <div className="spinner w-5 h-5"></div>
            Placing Order...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Place Order
          </>
        )}
      </button>
    </div>
  );
};

export default Cart;
