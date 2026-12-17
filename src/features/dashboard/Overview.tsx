import { useEffect } from 'react';
import {
  ArrowRight,
  GitBranch,
  Clock,
  ShieldCheck,
  FileText,
  CheckCheck,
  Calendar,
  Wallet,
} from 'lucide-react';
import { type Obj, money, ErrorBox, useData } from '../../shared';
import { InvoiceTable } from '../invoices/InvoiceTable';

export function Overview({
  admin,
  org,
  open,
  refresh,
  navigate,
}: {
  admin: boolean;
  org: Obj;
  open: (n: number) => void;
  refresh: number;
  navigate: (p: string) => void;
}) {
  const { data, error, load } = useData('/invoices?limit=6');
  const reports = useData(admin ? '/manage/reports' : '/invoices?limit=1');
  useEffect(() => {
    load();
    if (admin) reports.load();
  }, [refresh]);
  const summary = reports.data?.summary ?? [];
  const count = (state: string) => summary.find((s: Obj) => s.state === state)?.count ?? 0;
  const amount = (state: string) => summary.find((s: Obj) => s.state === state)?.amount ?? 0;
  return (
    <>
      <ErrorBox error={error} />
      <div className="welcome-banner">
        <div>
          <span className="eyebrow">GOOD FINANCE STARTS WITH A CLEAR VIEW</span>
          <h2>Your next move, made simple.</h2>
          <p>Review what’s waiting. Approve with confidence. Keep your team in flow.</p>
        </div>
        <div className="banner-art">
          <div className="art-card">
            <FileText size={28} />
            <span />
            <span />
            <div>
              <CheckCheck size={22} /> Ready to move
            </div>
          </div>
          <div className="art-orbit" />
        </div>
      </div>
      {admin ? (
        <div className="stats-grid">
          {[
            [
              'Awaiting approval',
              count('Pending approval'),
              'Invoices needing a decision',
              Clock,
              'amber',
            ],
            [
              'Ready to pay',
              money(amount('Approved'), org.base_currency),
              `${count('Approved')} approved invoices`,
              Wallet,
              'green',
            ],
            [
              'Scheduled payments',
              money(amount('Scheduled'), org.base_currency),
              `${count('Scheduled')} invoices on the calendar`,
              Calendar,
              'blue',
            ],
            [
              'Paid invoices',
              count('Paid'),
              'Payments recorded and complete',
              CheckCheck,
              'purple',
            ],
          ].map(([title, value, hint, Icon, color]: any) => (
            <div className="stat" key={title}>
              <div className="stat-top">
                <span>{title}</span>
                <span className={'stat-icon ' + color}>
                  <Icon size={18} />
                </span>
              </div>
              <strong>{value}</strong>
              <small>{hint}</small>
            </div>
          ))}
        </div>
      ) : (
        <div className="info-note">
          <ShieldCheck size={18} /> Your workspace shows the invoices available to your role.
        </div>
      )}
      <section className="panel">
        <div className="section-title">
          <div>
            <h2>Recent invoices</h2>
            <p>A closer look at what’s moving through your workspace.</p>
          </div>
          <button className="text-button" onClick={() => navigate('Invoices')}>
            View all invoices <ArrowRight size={16} />
          </button>
        </div>
        {!data ? (
          <div className="loading">Loading invoices…</div>
        ) : (
          <InvoiceTable items={data.items} open={open} />
        )}
      </section>
      <div className="overview-bottom">
        <div className="quiet-card">
          <GitBranch size={23} />
          <div>
            <h3>Approvals that follow your rules</h3>
            <p>Clear decisions, the right people, and a complete history.</p>
          </div>
        </div>
        <div className="quiet-card">
          <ShieldCheck size={23} />
          <div>
            <h3>Your data has its own space</h3>
            <p>Role-based access keeps sensitive finance details protected.</p>
          </div>
        </div>
      </div>
    </>
  );
}
