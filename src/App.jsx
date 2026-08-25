import './App.css';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Toaster } from 'react-hot-toast';
import { useState } from 'react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Analytics from './pages/Analytics';
import Returns from './pages/Returns';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Finance from './pages/Finance';
import Discounts from './pages/Discounts';
import Staff from './pages/Staff';
import Settings from './pages/Settings';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  BarChart3,
} from 'lucide-react';

export default function App() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <AppProvider>
      <BrowserRouter>
        <div className="app-layout">
          {/* Main Navigation Sidebar with Mobile Drawer */}
          <Sidebar
            isMobileOpen={isMobileMenuOpen}
            onMobileClose={() => setIsMobileMenuOpen(false)}
          />

          <div className="app-main">
            {/* Header with Mobile Hamburger Trigger */}
            <Header onMobileMenuToggle={() => setIsMobileMenuOpen(prev => !prev)} />

            {/* Page Content */}
            <main className="app-content">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/new" element={<Products />} />
                <Route path="/stock" element={<Navigate to="/products" replace />} />
                <Route path="/sales" element={<Sales />} />
                <Route path="/sales/new" element={<Sales />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/returns" element={<Returns />} />
                <Route path="/customers" element={<Customers />} />
                <Route path="/suppliers" element={<Suppliers />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/discounts" element={<Discounts />} />
                <Route path="/staff" element={<Staff />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </main>

            {/* Mobile Bottom Quick Bar */}
            <nav className="mobile-bottom-nav">
              <NavLink to="/" className={({ isActive }) => `mobile-bottom-nav__item ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={20} />
                <span>Home</span>
              </NavLink>
              <NavLink to="/products" className={({ isActive }) => `mobile-bottom-nav__item ${isActive ? 'active' : ''}`}>
                <Package size={20} />
                <span>Inventory</span>
              </NavLink>
              <NavLink to="/sales" className={({ isActive }) => `mobile-bottom-nav__item ${isActive ? 'active' : ''}`}>
                <ShoppingCart size={20} />
                <span>POS</span>
              </NavLink>
              <NavLink to="/analytics" className={({ isActive }) => `mobile-bottom-nav__item ${isActive ? 'active' : ''}`}>
                <BarChart3 size={20} />
                <span>Stats</span>
              </NavLink>
            </nav>
          </div>
        </div>

        {/* Global Notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3200,
            style: {
              background: 'var(--color-bg-secondary)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius-md)',
              fontSize: '14px',
              boxShadow: 'var(--shadow-lg)',
            },
          }}
        />
      </BrowserRouter>
    </AppProvider>
  );
}
