import './Card.css';

export default function Card({
  children,
  className = '',
  variant = 'default', // default | glass | gradient | stat
  padding = 'md',
  hoverable = false,
  onClick,
  ...props
}) {
  return (
    <div
      className={`card card--${variant} card--pad-${padding} ${hoverable ? 'card--hoverable' : ''} ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, subValue, trend, trendDirection = 'up', color = 'primary', className = '', tooltip }) {
  return (
    <Card variant="stat" className={`stat-card stat-card--${color} ${className}`} hoverable title={tooltip}>
      <div className="stat-card__header">
        <div className={`stat-card__icon stat-card__icon--${color}`}>
          <Icon size={22} />
        </div>
        {trend !== undefined && (
          <span className={`stat-card__trend stat-card__trend--${trendDirection}`}>
            {trendDirection === 'up' ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label" style={tooltip ? { display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' } : {}}>
        {label}
        {tooltip && <span style={{ fontSize: 11, opacity: 0.5 }} title={tooltip}>ⓘ</span>}
      </div>
      {subValue && <div className="stat-card__sub">{subValue}</div>}
    </Card>
  );
}
