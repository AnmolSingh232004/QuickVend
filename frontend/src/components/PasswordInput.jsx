import { useState } from 'react';
import Icon from './Icons';

export default function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  minLength,
  placeholder = '••••••••',
  icon,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {icon && (
        <Icon
          name={icon}
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
      )}
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        placeholder={placeholder}
        className={`input pr-11 ${icon ? 'pl-10' : ''}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:text-slate-200"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  );
}
