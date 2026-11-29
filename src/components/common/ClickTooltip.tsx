import { Tooltip, type TooltipProps } from 'antd';
import { useCallback, useState } from 'react';

export default function ClickTooltip({ children, ...props }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const handleOpenChange = useCallback((v: boolean) => setOpen(v), []);
  return (
    <Tooltip {...props} open={open} onOpenChange={handleOpenChange}>
      <span className="inline-flex" onClickCapture={() => setOpen(false)}>
        {children}
      </span>
    </Tooltip>
  );
}
