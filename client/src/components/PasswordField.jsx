import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import {Label} from './Language';

export default function PasswordField({ label, current = false, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="field">
      <label htmlFor={id}><Label en={label}/></label>
      <div style={{ position: 'relative', minWidth: 0 }}>
        <input {...props} id={id} type={visible ? 'text' : 'password'}
          autoComplete={current ? 'current-password' : 'new-password'}
          style={{ paddingRight: 46, minWidth: 0 }} />
        <button type="button" aria-label={(visible ? 'Hide ' : 'Show ') + label}
          aria-controls={id} onClick={() => setVisible(value => !value)}
          style={{ position: 'absolute', right: 2, top: 1, bottom: 1, width: 42,
            display: 'grid', placeItems: 'center', border: 0, background: 'transparent', color: '#576079' }}>
          <Icon size={19} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
