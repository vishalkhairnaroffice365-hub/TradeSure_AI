import type { MoneyAmount } from '@/types/domain';

/**
 * Creates a precision-safe MoneyAmount using integer paise.
 * Avoids IEEE-754 floating-point drift on financial totals.
 */
export function createMoneyFromPaise(amountPaise: number): MoneyAmount {
  const safePaise = Math.round(amountPaise);
  const absPaise = Math.abs(safePaise);
  const rupees = Math.floor(absPaise / 100);
  const paise = absPaise % 100;
  const sign = safePaise < 0 ? '-' : '';
  return {
    currency: 'INR',
    amountPaise: safePaise,
    decimal: `${sign}${rupees}.${String(paise).padStart(2, '0')}`,
  };
}

/**
 * Parses a numeric rupee input string or number into exact integer paise.
 */
export function parseRupeesToPaise(input: string | number): number {
  const cleaned = String(input).replace(/[₹,\sINR]/gi, '').trim();
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return 0;
  }
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [wholePart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const total = Number(wholePart) * 100 + Number(paddedFrac);
  return negative ? -total : total;
}

export function multiplyQuantityByPricePaise(quantity: number, unitPricePaise: number): MoneyAmount {
  return createMoneyFromPaise(Math.round(quantity) * Math.round(unitPricePaise));
}

export function diffMoneyPaise(aPaise: number, bPaise: number): MoneyAmount {
  return createMoneyFromPaise(Math.round(aPaise) - Math.round(bPaise));
}

export function sumMoneyPaise(items: MoneyAmount[]): MoneyAmount {
  const total = items.reduce((acc, item) => acc + Math.round(item.amountPaise), 0);
  return createMoneyFromPaise(total);
}

/**
 * Formats integer paise into Indian numbering system (en-IN).
 */
export function formatInrFromPaise(
  amountPaise: number,
  mode: 'INR_SYMBOL' | 'INR_CODE' = 'INR_SYMBOL',
  showPlus = false,
): string {
  const safePaise = Math.round(amountPaise);
  const isNegative = safePaise < 0;
  const absRupees = Math.abs(safePaise) / 100;
  const formattedNumber = absRupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const prefix = isNegative ? '-' : showPlus && safePaise > 0 ? '+' : '';
  return mode === 'INR_CODE' ? `${prefix}INR ${formattedNumber}` : `${prefix}₹${formattedNumber}`;
}

export function formatMoney(
  money: MoneyAmount,
  mode: 'INR_SYMBOL' | 'INR_CODE' = 'INR_SYMBOL',
  showPlus = false,
): string {
  return formatInrFromPaise(money.amountPaise, mode, showPlus);
}
