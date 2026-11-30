import { Pencil } from 'lucide-react';
import type { ButtonProps } from 'antd';
import { useI18n } from '../../i18n';
import IconButton from './IconButton';

interface EditButtonProps {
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

export default function EditButton({ onClick, tooltip, ariaLabel, disabled, type = 'text', size = 'small', shape, className, stopPropagation, iconSize = 15 }: EditButtonProps) {
  const { t } = useI18n();
  const label = tooltip ?? t('common.edit');
  return <IconButton tooltip={label} ariaLabel={ariaLabel ?? label} icon={<Pencil size={iconSize} />} onClick={onClick} disabled={disabled} type={type} size={size} shape={shape} className={className} stopPropagation={stopPropagation} />;
}
