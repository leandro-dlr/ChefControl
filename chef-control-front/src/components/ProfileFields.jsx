import { profileRoles } from '../utils/profile';

const fields = {
  personal: [
    { name: 'name', label: 'Nome Completo', required: true, autoComplete: 'name' },
    { name: 'displayName', label: 'Nome de Exibição na Cozinha', autoComplete: 'nickname' },
    { name: 'email', label: 'E-mail de Contato', type: 'email', autoComplete: 'email', maxLength: 254 },
  ],
  business: [
    { name: 'business', label: 'Nome da Confeitaria / Ateliê', autoComplete: 'organization' },
    { name: 'document', label: 'CNPJ', maxLength: 18 },
    { name: 'address', label: 'Endereço', autoComplete: 'street-address', maxLength: 500 },
  ],
};

export default function ProfileFields({ section, value, onChange, prefix = 'profile' }) {
  return <div className="grid md:grid-cols-2 gap-5">
    {fields[section].map(({ name, label, required = false, type = 'text', maxLength = 120, autoComplete }) => (
      <label key={name} htmlFor={`${prefix}-${name}`} className="profile-field">
        <span>{label}{required && <b className="text-pink"> *</b>}</span>
        <input id={`${prefix}-${name}`} name={name} type={type} value={value[name]}
          required={required} maxLength={maxLength} autoComplete={autoComplete}
          onChange={event => onChange(name, event.target.value)} />
      </label>
    ))}
    {section === 'personal' && <label htmlFor={`${prefix}-role`} className="profile-field">
      <span>Cargo na Operação</span>
      <select id={`${prefix}-role`} name="role" value={value.role} onChange={event => onChange('role', event.target.value)}>
        {profileRoles.map(role => <option key={role}>{role}</option>)}
      </select>
    </label>}
  </div>;
}
