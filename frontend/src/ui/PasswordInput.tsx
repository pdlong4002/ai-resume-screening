import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, type InputProps } from './Input';
import { IconButton } from './IconButton';
import { useLanguageStore } from '../store';

/** Ô mật khẩu có nút hiện/ẩn (U4). Nhận mọi prop của Input, kể cả `{...register('password')}`. */
export function PasswordInput(props: Omit<InputProps, 'type' | 'rightSlot'>) {
  const { t } = useLanguageStore();
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      rightSlot={
        <IconButton
          label={visible ? t.auth.hidePassword : t.auth.showPassword}
          icon={visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          size="sm"
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        />
      }
    />
  );
}

export default PasswordInput;
