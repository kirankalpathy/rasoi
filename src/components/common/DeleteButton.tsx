import { Trash2 } from 'lucide-react';
import type { ButtonProps } from 'antd';
import { useI18n } from '../../i18n';
import IconButton from './IconButton';

interface DeleteButtonProps {
  onClick?: ButtonProps['onClick'];
  tooltip?: string;
  ariaLabel?: string;
  disabled?: boolean;
  type?: ButtonProps['type'];
  size?: ButtonProps['size'];
  shape?: ButtonProps['shape'];
  className?: string;
  stopPropagation?: boolean;
  iconSize?: number;
}

export default function DeleteButton({ onClick, tooltip, ariaLabel, disabled, type = 'text', size = 'small', shape, className, stopPropagation, iconSize = 15 }: DeleteButtonProps) {
  const { t } = useI18n();
  const label = tooltip ?? t('common.delete');
  return <IconButton tooltip={label} ariaLabel={ariaLabel ?? label} icon={<Trash2 size={iconSize} />} onClick={onClick} disabled={disabled} danger type={type} size={size} shape={shape} className={className} stopPropagation={stopPropagation} />;
}
