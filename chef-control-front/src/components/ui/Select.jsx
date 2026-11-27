import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';

export default function Select({ value, onValueChange, options, className = '', ...props }) {
  return <BaseSelect.Root value={value} onValueChange={onValueChange} items={options} modal={false}>
    <BaseSelect.Trigger {...props} className={`motion-select-trigger ${className}`}>
      <BaseSelect.Value />
      <BaseSelect.Icon className="motion-select-icon"><ChevronDown size={14} /></BaseSelect.Icon>
    </BaseSelect.Trigger>
    <BaseSelect.Portal>
      <BaseSelect.Positioner alignItemWithTrigger={false} sideOffset={6} align="start" className="z-[100]">
        <BaseSelect.Popup className="motion-select-popup">
          <BaseSelect.List>
            {options.map(option => <BaseSelect.Item key={option.value} value={option.value} className="motion-select-option">
              <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
              <BaseSelect.ItemIndicator><Check size={14} /></BaseSelect.ItemIndicator>
            </BaseSelect.Item>)}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  </BaseSelect.Root>;
}
