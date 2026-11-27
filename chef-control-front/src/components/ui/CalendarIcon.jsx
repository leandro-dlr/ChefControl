import { CalendarDays } from 'lucide-react';

export default function CalendarIcon({ size = 22, className = '' }) {
  return <CalendarDays size={size} aria-hidden="true" className={`inline-block shrink-0 align-middle ${className}`} />;
}
