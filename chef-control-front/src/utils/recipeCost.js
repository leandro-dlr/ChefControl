// Keep the package ratio exact. Round only the final total to cents.
function fraction(value) {
  if (!Number.isFinite(Number(value)) || Number(value) < 0) throw new Error('Informe um custo válido para o insumo.');
  const [coefficient, exponent = '0'] = String(value).toLowerCase().split('e');
  if (!/^\d+(\.\d+)?$/.test(coefficient)) throw new Error('Informe um custo válido para o insumo.');
  const [whole, decimals = ''] = coefficient.split('.');
  const scale = decimals.length - Number(exponent);
  const numerator = BigInt(whole + decimals);
  return scale >= 0 ? [numerator, 10n ** BigInt(scale)] : [numerator * 10n ** BigInt(-scale), 1n];
}

function simplify(numerator, denominator) {
  let a = numerator;
  let b = denominator;
  while (b) [a, b] = [b, a % b];
  return [numerator / a, denominator / a];
}

export function portionFraction(item, used) {
  const [usedN, usedD] = fraction(used);
  if (item.quantidadeEmbalagem > 0 && item.precoEmbalagem !== undefined) {
    const [priceN, priceD] = fraction(item.precoEmbalagem);
    const [sizeN, sizeD] = fraction(item.quantidadeEmbalagem);
    return simplify(priceN * usedN * sizeD, priceD * usedD * sizeN);
  }
  const [costN, costD] = fraction(item.custo);
  return simplify(costN * usedN, costD * usedD);
}

export function totalCost(portions) {
  const [numerator, denominator] = portions.reduce(([sumN, sumD], [partN, partD]) => simplify(sumN * partD + partN * sumD, sumD * partD), [0n, 1n]);
  const cents = (numerator * 200n + denominator) / (denominator * 2n);
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('O custo calculado supera o limite permitido.');
  return Number(cents) / 100;
}

export function markedUpCost(cost, percentage) {
  const [costN, costD] = fraction(cost);
  const [gainN, gainD] = fraction(percentage);
  return totalCost([[costN * (100n * gainD + gainN), costD * 100n * gainD]]);
}
