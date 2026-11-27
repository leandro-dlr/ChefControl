import { Package } from 'lucide-react';

export default function BoxIcon({ size = 24, className = '', ...props }) {
  return <Package size={size} aria-hidden="true" className={`inline-block shrink-0 align-middle ${className}`} {...props} />;
}
