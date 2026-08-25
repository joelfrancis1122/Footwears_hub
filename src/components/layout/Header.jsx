import './Header.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Search, Wifi, WifiOff, Menu } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useState, useMemo } from 'react';

const pageTitles = {
  '/': 'Dashboard',
  '/products': 'Products & Inventory',
  '/sales': 'POS Billing & Sales',
  '/analytics': 'Sales & Stock Analytics',
  '/returns': 'Returns & Exchanges',
  '/customers': 'Customer CRM & Roster',
  '/suppliers': 'Suppliers & Procurement',
  '/finance': 'Finance & Profit Overview',
  '/discounts': 'Discounts & Promo Offers',
  '/staff': 'Staff & Access Roles',
  '/settings': 'Store Settings & Backup',
};

export default function Header({ onMobileMenuToggle }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    products,
    settings,
  } = useApp();

  const [searchOpen, setSearchOpen] = useState(false);

  const title = pageTitles[location.pathname] || 'FootWear Hub';

  const lowStockCount = useMemo(() => {
    return products.filter(p => {
      const totalStock = Object.values(p.sizes || {}).reduce((a, b) => a + b, 0);
      return totalStock > 0 && totalStock <= (p.lowStockThreshold || settings?.lowStockDefault || 5);
    }).length;
  }, [products, settings]);

  return (
    <header className="header">
      <div className="header__left">
        {/* Mobile Hamburger Toggle */}
        <button
          className="header__mobile-toggle"
          onClick={onMobileMenuToggle}
          title="Toggle Navigation Menu"
        >
          <Menu size={22} />
        </button>

        <h1 className="header__title">{title}</h1>
      </div>

      <div className="header__right">
        {/* Online / Offline Status Badge */}
      


        {/* Notifications / Low Stock quick link */}
        <button
          className="header__icon-btn"
          title={`${lowStockCount} Low stock alerts`}
          onClick={() => navigate('/products')}
        >
          <Bell size={20} />
          {lowStockCount > 0 && (
            <span className="header__badge">{lowStockCount}</span>
          )}
        </button>

        {/* Avatar */}
        <div className="header__avatar" title="Admin User">
          <span>A</span>
        </div>
      </div>
    </header>
  );
}
