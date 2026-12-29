export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const map = <T>(items: readonly T[], f: (item: T, i: number) => string): string => items.map(f).join('');
