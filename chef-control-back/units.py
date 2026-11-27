from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction
from fastapi import HTTPException

UNITS = {
    'g': ('mass', Decimal(1)), 'kg': ('mass', Decimal(1000)),
    'ml': ('volume', Decimal(1)), 'l': ('volume', Decimal(1000)),
    'un': ('count', Decimal(1)),
}
PRECISION = Decimal('0.000001')


def quantity(value):
    return Decimal(value).quantize(PRECISION, rounding=ROUND_HALF_UP)


def money(value):
    if isinstance(value, Fraction):
        cents = (value.numerator * 200 + value.denominator) // (value.denominator * 2)
        return Decimal(cents) / 100
    return Decimal(value).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


def convert(value, source, target):
    if source not in UNITS or target not in UNITS or UNITS[source][0] != UNITS[target][0]:
        raise HTTPException(422, 'Escolha uma unidade compatível com a medida do insumo.')
    result = quantity(value * UNITS[source][1] / UNITS[target][1])
    if value > 0 and result <= 0:
        raise HTTPException(422, 'A quantidade usada é menor que a precisão do estoque.')
    return result
