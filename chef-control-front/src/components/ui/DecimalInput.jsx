import { useLayoutEffect, useRef, useState } from 'react';
import { decimalError, displayDecimal, normalizeDecimal } from '../../utils/decimal';

/** Campo numérico de texto: o valor entregue ao formulário usa sempre ponto decimal. */
export default function DecimalInput({ value, onValueChange, min, max, decimals = 2, required, ...props }) {
  const input = useRef(null);
  const [state, setState] = useState(() => ({ value: String(value), text: displayDecimal(value) }));
  // O formulário pode trocar o valor por fora (conversão de unidade, preço sugerido).
  if (state.value !== String(value)) setState({ value: String(value), text: displayDecimal(value) });
  const message = decimalError(state.text, { required, min, max, decimals });
  useLayoutEffect(() => { input.current.setCustomValidity(message); }, [message]);
  const change = event => {
    const text = event.target.value;
    const next = normalizeDecimal(text) ?? '';
    setState({ value: next, text });
    onValueChange(next);
  };
  return <input {...props} ref={input} data-decimal type="text" inputMode={decimals ? 'decimal' : 'numeric'}
    autoComplete="off" required={required} value={state.text} onChange={change} />;
}
