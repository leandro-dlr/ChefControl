// As mensagens nativas seguem o idioma do Windows; aqui elas ficam sempre em português.
function message(field) {
  const { validity, type } = field;
  if (validity.valueMissing) return 'Preencha este campo.';
  if (validity.typeMismatch) return type === 'email' ? 'Digite um e-mail válido, como nome@exemplo.com.' : 'Valor em formato inválido.';
  if (validity.rangeUnderflow) return type === 'datetime-local' ? 'Escolha hoje ou uma data futura.' : 'O valor está abaixo do mínimo.';
  if (validity.rangeOverflow) return 'O valor está acima do máximo.';
  if (validity.badInput) return 'Preencha o campo por completo.';
  if (validity.valid) return '';
  return 'Valor inválido.';
}

export function installValidationMessages(root = document) {
  root.addEventListener('invalid', event => {
    const field = event.target;
    // Os campos numéricos próprios já definem a mensagem.
    if (field.dataset.decimal !== undefined) return;
    field.setCustomValidity('');
    field.setCustomValidity(message(field));
  }, true);
  const clear = event => { if (event.target.dataset?.decimal === undefined) event.target.setCustomValidity?.(''); };
  root.addEventListener('input', clear, true);
  root.addEventListener('change', clear, true);
}
