import './Sidebar.css';
import { NavLink, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Package,
  Warehouse,
  ShoppingCart,
  BarChart3,
  RotateCcw,
  Users,
  Truck,
  DollarSign,
  Tags,
  UserCog,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Footprints,
  X,
} from 'lucide-react';
import { useState, useEffect } from 'react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/products', label: 'Products & Inventory', icon: Package },
  { path: '/sales', label: 'POS Billing', icon: ShoppingCart },
  { path: '/analytics', label: 'Sales Analytics', icon: BarChart3 },
  { path: '/returns', label: 'Returns', icon: RotateCcw },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/suppliers', label: 'Suppliers', icon: Truck },
  { path: '/finance', label: 'Finance', icon: DollarSign },
  { path: '/discounts', label: 'Discounts', icon: Tags },
  { path: '/staff', label: 'Staff', icon: UserCog },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isMobileOpen, onMobileClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggleTheme, settings } = useApp();
  const location = useLocation();

  useEffect(() => {
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    return () => {
      document.body.classList.remove('sidebar-collapsed');
    };
  }, [collapsed]);

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div className="sidebar__backdrop" onClick={onMobileClose} />
      )}

      <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${isMobileOpen ? 'sidebar--mobile-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar__logo">
          <div className="sidebar__logo-icon">
            <Footprints size={22} />
          </div>
          {(!collapsed || isMobileOpen) && (
            <div className="sidebar__logo-text">
              <span className="sidebar__logo-name">{settings?.shopName || 'FootWear Hub'}</span>
              <span className="sidebar__logo-tagline">POS & Inventory</span>
            </div>
          )}

          {/* Close button on mobile */}
          {isMobileOpen && (
            <button className="sidebar__mobile-close" onClick={onMobileClose}>
              <X size={20} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="sidebar__nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  if (isMobileOpen && onMobileClose) onMobileClose();
                }}
              >
                <Icon size={18} className="sidebar__link-icon" />
                {(!collapsed || isMobileOpen) && <span className="sidebar__link-label">{item.label}</span>}
                {isActive && <div className="sidebar__link-indicator" />}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="sidebar__bottom">
          <button
            className="sidebar__action-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            {(!collapsed || isMobileOpen) && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>

          <button
            className="sidebar__collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {(!collapsed || isMobileOpen) && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
