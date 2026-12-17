import { useState } from 'react';
import { Clock } from 'lucide-react';
import { type Obj, money, Field, ErrorBox, Empty, useData } from '../../shared';

export function Reports({ org }: { org: Obj }) {
  const [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const { data, error } = useData(
    '/manage/reports?' + new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }),
  );
  const buckets = ['Not yet due', '1–30', '31–60', '61–90', 'Over 90'];
  return (
    <>
      <div className="filterbar">
        <Field label="Invoice date from">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Invoice date to">
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <span className="muted">All amounts in {org.base_currency}</span>
      </div>
      <ErrorBox error={error} />
      {data && (
        <>
          <section className="panel padded">
            <div className="section-title">
              <div>
                <h2>Aged payables</h2>
                <p>Unpaid approved and scheduled invoices.</p>
              </div>
              <Clock size={20} />
            </div>
            <div className="aging-grid">
              {buckets.map((b, n) => {
                const r = data.aged.find((r: Obj) => r.bucket === b);
                return (
                  <div key={b} className={n > 1 ? 'aging-late' : ''}>
                    <span>
                      {b}
                      {n > 0 ? ' days overdue' : ''}
                    </span>
                    <strong>{money(r?.amount ?? 0, data.currency)}</strong>
                    <small>{r?.count ?? 0} invoices</small>
                  </div>
                );
              })}
            </div>
          </section>
          <div className="report-grid">
            <section className="panel padded">
              <h2>Spend by category</h2>
              <p className="muted">Approved, scheduled and paid · grouped by invoice month</p>
              <table>
                <thead>
                  <tr>
                    <th>MONTH</th>
                    <th>CATEGORY</th>
                    <th>SPEND</th>
                  </tr>
                </thead>
                <tbody>
                  {data.spend.map((s: Obj) => (
                    <tr key={s.month + s.category}>
                      <td>{s.month}</td>
                      <td>{s.category}</td>
                      <td className="amount">{money(s.amount, data.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data.spend.length && <Empty />}
            </section>
            <section className="panel padded payment-speed">
              <span className="stat-icon green">
                <Clock size={22} />
              </span>
              <h2>Time to payment</h2>
              <strong>
                {data.average_days === null ? '—' : Number(data.average_days).toFixed(1)}
                <small>days on average</small>
              </strong>
              <p>From received to paid, across {data.paid_count} completed payments.</p>
            </section>
          </div>
        </>
      )}
    </>
  );
}
