const int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const dec1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const dec2 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export const fmtInt = (n: number) => int.format(n);
export const fmtDec = (n: number) => dec1.format(n);
export const fmtMicro = (n: number) => (Math.abs(n) < 1 ? dec2 : dec1).format(n);
