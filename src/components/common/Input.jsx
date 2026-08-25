import './Input.css';

export default function Input({
  label,
  id,
  type = 'text',
  error,
  icon: Icon,
  className = '',
  ...props
}) {
  return (
    <div className={`input-group ${error ? 'input-group--error' : ''} ${className}`}>
      {label && <label htmlFor={id} className="input-group__label">{label}</label>}
      <div className="input-group__wrapper">
        {Icon && <Icon size={18} className="input-group__icon" />}
        {type === 'textarea' ? (
          <textarea id={id} className="input-group__input input-group__textarea" {...props} />
        ) : type === 'select' ? (
          <select id={id} className="input-group__input input-group__select" {...props} />
        ) : (
          <input id={id} type={type} className="input-group__input" {...props} />
        )}
      </div>
      {error && <span className="input-group__error">{error}</span>}
    </div>
  );
}
