export type KeyFilterPattern = 'pint' | 'int' | 'num' | 'pnum' | 'money' | 'hex' | 'alpha' | 'alphanum';

export type KeyFilterValue = RegExp | KeyFilterPattern | null;
