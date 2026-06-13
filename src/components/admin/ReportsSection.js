import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiDownload, FiFileText } from 'react-icons/fi';
import { db } from '../../firebase';
import { collection, onSnapshot, addDoc } from 'firebase/firestore';
import { formatCurrency, formatDate } from '../../utils/format';

const ReportsSection = () => {
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reports, setReports] = useState([]);
  const [generating, setGenerating] = useState(null);

  useEffect(() => {
    const unsubM = onSnapshot(collection(db, 'medicines'), (snap) => {
      setMedicines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubO = onSnapshot(collection(db, 'orders'), (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubR = onSnapshot(collection(db, 'reports'), (snap) => {
      setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0)));
    });
    return () => { unsubM(); unsubO(); unsubR(); };
  }, []);

  const todayOrders = orders.filter((o) => {
    const d = o.createdAt?.toDate?.();
    if (!d) return false;
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });

  const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');
  const dailySales = todayOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const monthlyRevenue = deliveredOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  const downloadCSV = (filename, rows) => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  };

  const downloadPDF = (title, content) => {
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>${title}</title>
      <style>body{font-family:Arial,sans-serif;padding:40px;color:#111}h1{color:#4338ca}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f3f4f6}</style>
      </head><body>${content}</body></html>`);
    win.document.close();
    win.print();
  };

  const saveReport = async (type, summary) => {
    await addDoc(collection(db, 'reports'), {
      type,
      summary,
      createdAt: new Date(),
    });
  };

  const generateDailySales = async (format) => {
    setGenerating('daily');
    const rows = [
      ['Order ID', 'Customer', 'Total', 'Status', 'Date'],
      ...todayOrders.map((o) => [
        o.id.slice(-8), o.customerEmail, o.totalAmount, o.status, formatDate(o.createdAt),
      ]),
    ];
    if (format === 'excel') {
      downloadCSV(`daily-sales-${Date.now()}.csv`, rows);
    } else {
      const table = `<h1>Daily Sales Report</h1><p>Date: ${new Date().toLocaleDateString('en-IN')}</p>
        <p>Total Sales: ${formatCurrency(dailySales)} | Orders: ${todayOrders.length}</p>
        <table><tr>${rows[0].map((h) => `<th>${h}</th>`).join('')}</tr>
        ${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
      downloadPDF('Daily Sales Report', table);
    }
    await saveReport('daily_sales', { total: dailySales, count: todayOrders.length });
    setGenerating(null);
  };

  const generateMonthlyRevenue = async (format) => {
    setGenerating('monthly');
    const rows = [
      ['Order ID', 'Customer', 'Total', 'Delivered'],
      ...deliveredOrders.map((o) => [
        o.id.slice(-8), o.customerEmail, o.totalAmount, formatDate(o.deliveredAt || o.createdAt),
      ]),
    ];
    if (format === 'excel') {
      downloadCSV(`monthly-revenue-${Date.now()}.csv`, rows);
    } else {
      const table = `<h1>Monthly Revenue Report</h1><p>Total Revenue: ${formatCurrency(monthlyRevenue)}</p>
        <table><tr>${rows[0].map((h) => `<th>${h}</th>`).join('')}</tr>
        ${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
      downloadPDF('Monthly Revenue Report', table);
    }
    await saveReport('monthly_revenue', { total: monthlyRevenue, count: deliveredOrders.length });
    setGenerating(null);
  };

  const generateStockReport = async (format) => {
    setGenerating('stock');
    const rows = [
      ['Medicine', 'Category', 'Stock', 'Price', 'Manufacturer'],
      ...medicines.map((m) => [m.name, m.category || '—', m.stock, m.price, m.manufacturer || '—']),
    ];
    if (format === 'excel') {
      downloadCSV(`medicine-stock-${Date.now()}.csv`, rows);
    } else {
      const table = `<h1>Medicine Stock Report</h1><p>Total Medicines: ${medicines.length}</p>
        <table><tr>${rows[0].map((h) => `<th>${h}</th>`).join('')}</tr>
        ${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
      downloadPDF('Medicine Stock Report', table);
    }
    await saveReport('stock', { count: medicines.length, lowStock: medicines.filter((m) => m.stock < 10).length });
    setGenerating(null);
  };

  const reportCards = [
    {
      id: 'daily',
      title: 'Daily Sales Report',
      desc: `${todayOrders.length} orders today · ${formatCurrency(dailySales)}`,
      gen: generateDailySales,
    },
    {
      id: 'monthly',
      title: 'Monthly Revenue Report',
      desc: `${deliveredOrders.length} delivered · ${formatCurrency(monthlyRevenue)}`,
      gen: generateMonthlyRevenue,
    },
    {
      id: 'stock',
      title: 'Medicine Stock Report',
      desc: `${medicines.length} medicines · ${medicines.filter((m) => m.stock < 10).length} low stock`,
      gen: generateStockReport,
    },
  ];

  return (
    <div>
      <h2 className="page-title">Reports</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {reportCards.map((card, i) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-panel"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="stat-icon stat-icon--indigo">
                <FiFileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{card.title}</h3>
                <p className="text-sm text-muted mt-1">{card.desc}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => card.gen('excel')}
                disabled={generating === card.id}
                className="btn-primary flex-1 text-sm py-2 flex items-center justify-center gap-2"
              >
                <FiDownload className="w-4 h-4" /> Excel
              </button>
              <button
                onClick={() => card.gen('pdf')}
                disabled={generating === card.id}
                className="btn-ghost flex-1 text-sm py-2 flex items-center justify-center gap-2"
              >
                <FiFileText className="w-4 h-4" /> PDF
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {reports.length > 0 && (
        <div className="glass-panel">
          <h3 className="section-title">Recent Reports Generated</h3>
          <div className="space-y-2">
            {reports.slice(0, 8).map((r) => (
              <div key={r.id} className="flex justify-between items-center py-2 border-b border-white/5">
                <span className="text-white capitalize">{r.type.replace(/_/g, ' ')}</span>
                <span className="text-sm text-muted">{formatDate(r.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsSection;
