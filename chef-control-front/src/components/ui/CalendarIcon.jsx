import calendarImage from '../../assets/icons/Ícone de Calendário Retrô Brilhante.png';

export default function CalendarIcon({ size = 22, className = '' }) {
  return <img src={calendarImage} alt="" aria-hidden="true" className={`inline-block shrink-0 object-contain align-middle ${className}`} style={{ width: size, height: size }} />;
}
