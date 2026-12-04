import BoxIcon from '../components/ui/BoxIcon';
import { CircleDot, Flame, CheckCircle2 } from 'lucide-react';

export const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export const formatDate = (dateString) => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
};

export const getStatusConfig = (status) => {
  const config = {
    'pendente': { bg: 'bg-banana', text: 'text-ink', label: 'Pendente', icon: CircleDot },
    'producao': { bg: 'bg-[#4EA8DE]', text: 'text-ink', label: 'Em Produção', icon: Flame },
    'pronto': { bg: 'bg-mint', text: 'text-ink', label: 'Pronto', icon: BoxIcon },
    'entregue': { bg: 'bg-[#B39DDB]', text: 'text-ink', label: 'Entregue', icon: CheckCircle2 }
  };
  return config[status];
};

export const getInitials = (name) => name.split(/\s+/).filter(word => /^[\p{L}]/u.test(word)).slice(0, 2).map(word => word[0]).join('');
