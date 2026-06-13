# Online Pharmacy Delivery & Real-Time Tracking System

A comprehensive web-based application for online pharmacy ordering and real-time delivery tracking, built with React and Firebase.

## 🚀 Features

### Customer Features
- **User Authentication**: Secure login and registration system
- **Medicine Browsing**: Search and filter available medicines
- **Shopping Cart**: Add/remove items and manage quantities
- **Order Placement**: Place orders with delivery information
- **Real-Time Tracking**: Track order status in real-time
- **OTP Verification**: Secure delivery confirmation
- **Order History**: View past and current orders

### Admin Features
- **Dashboard Overview**: Statistics and quick actions
- **Medicine Management**: Add, edit, and delete medicines
- **Order Management**: View all orders and assign delivery partners
- **Delivery Partner Management**: Manage delivery partners
- **Real-Time Updates**: Live order status monitoring

### Delivery Partner Features
- **Order Assignment**: View assigned deliveries
- **Status Updates**: Update order status (pickup, out for delivery, delivered)
- **Customer Contact**: Direct contact with customers
- **OTP Confirmation**: Secure delivery verification
- **Performance Tracking**: View delivery history and earnings

## 🛠️ Technology Stack

- **Frontend**: React.js
- **Backend**: Firebase (Firestore, Authentication)
- **Routing**: React Router DOM
- **Maps**: Google Maps API (for future enhancements)
- **Styling**: Tailwind CSS
- **Real-time**: Firestore listeners

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Firebase account
- Google Maps API key (optional)

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd pharmacy-delivery
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Firebase Setup

1. **Create Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Click "Add project"
   - Follow the setup instructions

2. **Enable Authentication**
   - In Firebase Console, go to Authentication
   - Enable "Email/Password" sign-in method

3. **Create Firestore Database**
   - Go to Firestore Database
   - Create a new database in test mode
   - Choose a location

4. **Get Firebase Config**
   - Go to Project Settings
   - Click "Web app" to register your app
   - Copy the configuration object

5. **Update Firebase Config**
   - Open `src/firebase.js`
   - Replace the placeholder config with your actual Firebase configuration

### 4. Deploy Security Rules

1. Install Firebase CLI:
```bash
npm install -g firebase-tools
```

2. Login to Firebase:
```bash
firebase login
```

3. Deploy security rules:
```bash
firebase deploy --only firestore:rules
```

### 5. Start the Development Server
```bash
npm start
```

The application will be available at `http://localhost:3000`

## 📊 Database Structure

### Collections

#### Users Collection
```javascript
{
  uid: string,           // Firebase Auth UID
  email: string,
  name: string,
  phone: string,
  role: string,         // 'customer', 'admin', 'delivery'
  createdAt: timestamp
}
```

#### Medicines Collection
```javascript
{
  name: string,
  description: string,
  price: number,
  stock: number,
  category: string,
  manufacturer: string,
  createdAt: timestamp
}
```

#### Orders Collection
```javascript
{
  customerId: string,
  customerEmail: string,
  customerPhone: string,
  customerAddress: string,
  items: [
    {
      medicineId: string,
      name: string,
      price: number,
      quantity: number,
      subtotal: number
    }
  ],
  totalAmount: number,
  status: string,           // 'PLACED', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED'
  assignedDeliveryPartnerId: string,
  otp: number,              // 4-digit OTP for delivery verification
  createdAt: timestamp,
  updatedAt: timestamp,
  deliveredAt: timestamp
}
```

#### Delivery Partners Collection
```javascript
{
  name: string,
  email: string,
  phone: string,
  vehicleType: string,
  licenseNumber: string,
  isAvailable: boolean,
  totalDeliveries: number,
  earnings: number,
  createdAt: timestamp
}
```

## 🔐 Security Features

### Authentication
- Firebase Authentication with email/password
- Role-based access control
- Secure session management

### Data Security
- Firestore security rules
- User-based data access control
- OTP-based delivery verification

### Security Rules
The application implements comprehensive Firestore security rules:
- Customers can only access their own orders
- Delivery partners can only access assigned orders
- Admins have full access to all data
- Medicine management restricted to admins

## 🔄 Real-Time Features

### Order Tracking
- Real-time order status updates using Firestore listeners
- Instant UI updates without page refresh
- Multi-user synchronization

### Live Updates
- Admin dashboard shows real-time order statistics
- Delivery partners receive instant order assignments
- Customers see live order status changes

## 🎯 User Roles & Permissions

### Customer
- Browse and search medicines
- Add items to cart
- Place orders
- Track order status
- View order history

### Admin
- Full medicine management
- Order management and assignment
- Delivery partner management
- Dashboard analytics
- System-wide access

### Delivery Partner
- View assigned orders
- Update order status
- Contact customers
- Confirm deliveries with OTP
- Track performance and earnings

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Firebase Hosting
1. Initialize Firebase Hosting:
```bash
firebase init hosting
```

2. Deploy:
```bash
firebase deploy
```

## 📱 Future Enhancements

- **Payment Gateway Integration**: Stripe/PayPal integration
- **Live GPS Tracking**: Real-time delivery partner location
- **Push Notifications**: Order status notifications
- **AI Medicine Suggestions**: Smart recommendations
- **Multi-language Support**: Internationalization
- **Analytics Dashboard**: Advanced analytics and reporting
- **Mobile App**: React Native mobile application

## 🐛 Troubleshooting

### Common Issues

1. **Firebase Configuration Error**
   - Ensure Firebase config is correctly updated in `src/firebase.js`
   - Check that all required Firebase services are enabled

2. **Authentication Issues**
   - Verify Email/Password sign-in method is enabled
   - Check security rules for proper access

3. **Real-time Updates Not Working**
   - Ensure Firestore rules allow read access
   - Check network connectivity
   - Verify Firebase project configuration

4. **Build Errors**
   - Clear node_modules and reinstall: `rm -rf node_modules && npm install`
   - Check for dependency conflicts

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review Firebase documentation

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Firebase for backend services
- React for frontend framework
- Tailwind CSS for styling
- Google Maps API for mapping services
