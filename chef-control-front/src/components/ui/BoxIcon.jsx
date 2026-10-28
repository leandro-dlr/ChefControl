import boxImage from '../../assets/icons/caixa.png';

export default function BoxIcon({ size = 24, className = '', ...props }) {
  return <img src={boxImage} alt="" aria-hidden="true" className={`inline-block shrink-0 object-contain align-middle ${className}`} style={{ width: size, height: size }} {...props} />;
}
