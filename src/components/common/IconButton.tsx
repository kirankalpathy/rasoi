import type { ReactNode } from 'react';
import { Button, Tooltip } from 'antd';
import type { ButtonProps } from 'antd';
import { cn } from '../../utils/cn';

interface IconButtonProps {
  icon: ReactNode;
  tooltip: string;
  onClick?: ButtonProps['onClick'];
  ariaLabel?: string;
  danger?: boolean;
  disabled?: boolean;
  type?: ButtonProps['type'];
  size?: ButtonProps['size'];
  shape?: ButtonProps['shape'];
  className?: string;
  stopPropagation?: boolean;
}

export default function IconButton({
  icon,
  tooltip,
  onClick,
  ariaLabel,
  danger,
  disabled,
  type = 'default',
  size = 'middle',
  shape = 'circle',
  className,
  stopPropagation = false,
}: IconButtonProps) {
  return (
    <Tooltip title={tooltip}>
      <Button
        type={type}
        size={size}
        shape={shape}
        danger={danger}
        disabled={disabled}
        aria-label={ariaLabel ?? tooltip}
        icon={icon}
        className={cn(className)}
        onClick={(e) => {
          if (stopPropagation) e.stopPropagation();
          onClick?.(e);
        }}
      />
    </Tooltip>
  );
}
