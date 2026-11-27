import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { useId, useState } from 'react';

export default function Tooltip({ label, children, side = 'bottom' }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <BaseTooltip.Root open={open} onOpenChange={setOpen}>
    <BaseTooltip.Trigger render={children} aria-describedby={open ? id : undefined} />
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner side={side} sideOffset={8} className="z-[100]">
        <BaseTooltip.Popup id={id} role="tooltip" className="motion-tooltip">{label}</BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  </BaseTooltip.Root>;
}
