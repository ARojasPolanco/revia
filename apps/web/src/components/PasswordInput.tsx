'use client';

import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  className: string;
  autoComplete: string;
  label: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
}

export function PasswordInput({
  value,
  onChange,
  className,
  autoComplete,
  label,
  required,
  minLength,
  maxLength,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();

  return (
    <div className="relative">
      <input
        aria-label={label}
        autoComplete={autoComplete}
        className={className}
        id={inputId}
        maxLength={maxLength}
        minLength={minLength}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        style={{ paddingRight: '2.75rem' }}
        type={visible ? 'text' : 'password'}
        value={value}
      />

      <button
        aria-controls={inputId}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-neutral-500 transition-colors hover:text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-inset"
        type="button"
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? (
          <EyeOff aria-hidden="true" className="pointer-events-none" size={18} strokeWidth={1.75} />
        ) : (
          <Eye aria-hidden="true" className="pointer-events-none" size={18} strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}
