/* Identificadores únicos para los <mask> de los dibujos: un contador basta,
   porque solo tienen que no repetirse dentro de una misma página generada. */
let cuenta = 0;

export const nextId = (prefijo: string): string => `${prefijo}-${++cuenta}`;
