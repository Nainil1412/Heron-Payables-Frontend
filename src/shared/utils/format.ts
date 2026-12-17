export const money = (n: any, c = 'GBP') => {
  if (n === null || n === undefined) return '—';
  const cents = BigInt(String(n));
  const remainder = (cents < 0n ? -cents : cents) % 100n;
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: c })
    .formatToParts(cents / 100n)
    .map((p) => (p.type === 'fraction' ? remainder.toString().padStart(2, '0') : p.value))
    .join('');
};

export const date = (s: any) =>
  s
    ? new Date(s.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

export const stamp = (s: any, zone: string) =>
  s
    ? new Date(s.replace(' ', 'T') + (s.includes('Z') ? '' : 'Z')).toLocaleString('en-GB', {
        timeZone: zone,
      })
    : '—';
