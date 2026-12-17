export async function api(path: string, method = 'GET', data?: any) {
  const r = await fetch('/api' + path, {
    method,
    headers: {
      'X-Requested-With': 'Heron',
      ...(data instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(data === undefined ? {} : { body: data instanceof FormData ? data : JSON.stringify(data) }),
  });
  const b = await r.json();
  if (r.status === 401 && path !== '/auth/login')
    window.dispatchEvent(new Event('heron-session-expired'));
  if (!r.ok)
    throw Object.assign(new Error(b.error || 'Request failed'), {
      status: r.status,
      field: b.field,
    });
  return b;
}
