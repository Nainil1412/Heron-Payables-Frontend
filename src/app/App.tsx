import { PersonalTimezoneForm } from '../features/settings/PersonalTimezoneForm';
import { useState, useEffect, useRef } from 'react';
import {
  Plus,
  LayoutDashboard,
  Files,
  Building2,
  GitBranch,
  BarChart3,
  Settings,
  KeyRound,
  Webhook,
  History,
  LogOut,
  Download,
  ChevronRight,
  ShieldCheck,
  Menu,
} from 'lucide-react';
import { type Obj, api, Modal, useLiveEvents, liveStatusText } from '../shared';
import { Login } from '../features/auth/Login';
import { UploadModal } from '../features/invoices/UploadModal';
import { Overview } from '../features/dashboard/Overview';
import { InvoiceList } from '../features/invoices/InvoiceList';
import { InvoiceDetail } from '../features/invoices/InvoiceDetail';
import { Suppliers } from '../features/suppliers/Suppliers';
import { Rules } from '../features/rules/Rules';
import { Reports } from '../features/reports/Reports';
import { Exports } from '../features/exports/Exports';
import { Keys } from '../features/integrations/Keys';
import { Webhooks } from '../features/integrations/Webhooks';
import { Audit } from '../features/audit/Audit';
import { SettingsPage } from '../features/settings/SettingsPage';

export const navigation = [
  ['Overview', LayoutDashboard],
  ['Invoices', Files],
  ['Suppliers', Building2],
  ['Approval rules', GitBranch],
  ['Reports', BarChart3],
  ['Exports', Download],
  ['API keys', KeyRound],
  ['Webhooks', Webhook],
  ['Audit history', History],
  ['Settings', Settings],
] as const;

function workspaceKey(user: Obj) {
  return `heron:workspace:${user.org_id ?? ''}:${user.id}`;
}
function permittedPage(page: string, role: string) {
  return navigation.some(([name]) => name === page) &&
    (['Overview', 'Invoices', 'Exports'].includes(page) || role === 'Admin' ||
      (page === 'Suppliers' && role === 'Clerk'));
}
export function App() {
  const [me, setMe] = useState<Obj | null>(null),
    [checking, setChecking] = useState(true),
    [page, setPage] = useState('Overview'),
    [selected, setSelected] = useState<number | null>(null),
    [upload, setUpload] = useState(false),
    [mobile, setMobile] = useState(false);
  const [profile, setProfile] = useState(false);
  const [org, setOrg] = useState<Obj>({});
  const [refresh, setRefresh] = useState(0);
  const reload = () => setRefresh((v) => v + 1);
  const activeUser = useRef<string | null>(null);
  const clearWorkspace = () => {
    setPage('Overview');
    setSelected(null);
    setUpload(false);
    setMobile(false);
    setProfile(false);
    setOrg({});
  };
  const loadMe = async (freshLogin = false) => {
    try {
      const u = await api('/me');
      const identity = workspaceKey(u);
      if (freshLogin || activeUser.current !== identity) {
        let saved: { page?: string; selected?: number } = {};
        if (!freshLogin) {
          try {
            const parsed = JSON.parse(sessionStorage.getItem(identity) || '{}');
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) saved = parsed;
          } catch { /* Storage may be unavailable. */ }
        }
        clearWorkspace();
        const restored = saved.page && permittedPage(saved.page, u.role) ? saved.page : 'Overview';
        setPage(restored);
        if (!freshLogin && Number.isSafeInteger(saved.selected) && Number(saved.selected) > 0)
          setSelected(Number(saved.selected));
      }
      activeUser.current = identity;
      setMe(u);
      setOrg(await api('/manage/organisation'));
    } catch {
      setMe(null);
      activeUser.current = null;
      clearWorkspace();
    } finally {
      setChecking(false);
    }
  };
  useEffect(() => {
    loadMe();
    const expired = () => { setMe(null); activeUser.current = null; clearWorkspace(); };
    window.addEventListener('heron-session-expired', expired);
    return () => window.removeEventListener('heron-session-expired', expired);
  }, []);
  useEffect(() => {
    if (!me) return;
    try { sessionStorage.setItem(workspaceKey(me), JSON.stringify({ page, selected })); } catch { /* Private browsing may block storage. */ }
  }, [me, page, selected]);
  const connection = useLiveEvents('/api/events', {
    enabled: !!me,
    onChange: reload,
    onReconnect: reload,
  });
  if (checking) return <div className="loading">Opening your workspace…</div>;
  if (!me) return <Login done={() => loadMe(true)} />;
  const admin = me.role === 'Admin',
    clerk = admin || me.role === 'Clerk';
  const nav = (p: string) => {
    setPage(p);
    setSelected(null);
    setMobile(false);
  };
  return (
    <div className="app">
      <aside className={'sidebar ' + (mobile ? 'open' : '')}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            nav('Overview');
          }}
        >
          <span className="brand-symbol">h</span>heron<span className="brand-period">.</span>
        </a>
        <div className="org-switch">
          <span className="org-avatar">{org.name?.slice(0, 1)}</span>
          <div>
            <strong>{org.name}</strong>
            <small>Finance workspace</small>
          </div>
        </div>
        <span className="nav-label">WORKSPACE</span>
        <nav>
          {navigation
            .filter(
              ([p]) =>
                ['Overview', 'Invoices', 'Exports'].includes(p) ||
                (p === 'Suppliers' && clerk) ||
                admin,
            )
            .map(([p, Icon]) => (
              <button key={p} className={page === p ? 'active' : ''} onClick={() => nav(p)}>
                <Icon size={18} />
                {p}
                {p === 'Invoices' && <span className="nav-dot" />}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-note">
            <ShieldCheck size={16} /> Organisation protected
          </div>
          <div className="profile">
            <span className="avatar">
              {me.name
                .split(' ')
                .map((s: string) => s[0])
                .join('')}
            </span>
            <div>
              <strong>{me.name}</strong>
              <small>{me.role}</small>
            </div>
            <button
              className="icon"
              aria-label="Sign out"
              onClick={async () => {
                await api('/auth/logout', 'POST');
                try { sessionStorage.removeItem(workspaceKey(me)); } catch { /* Storage may be unavailable. */ }
                activeUser.current = null;
                clearWorkspace();
                setMe(null);
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="icon mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} />
            <strong>{page}</strong>
            {selected && (
              <>
                <ChevronRight size={14} />
                <span>Invoice details</span>
              </>
            )}
          </div>
          <div className="topbar-right">
            <span className="live-dot" />
            <span role="status" aria-label="Live connection">
              {liveStatusText[connection]}
            </span>
            <button
              className="top-avatar"
              aria-label="Your profile"
              onClick={() => setProfile(true)}
            >
              {me.name[0]}
            </button>
          </div>
        </header>
        <main className="content">
          {selected ? (
            <InvoiceDetail
              id={selected}
              me={me}
              org={org}
              close={() => setSelected(null)}
              changed={reload}
            />
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">
                    {page === 'Overview' ? 'YOUR WORKSPACE, AT A GLANCE' : 'HERON PAYABLES'}
                  </span>
                  <h1>{page === 'Overview' ? 'A little clarity. A lot of control.' : page}</h1>
                  <p>
                    {
                      (
                        {
                          Overview: 'Everything you need to keep your payables moving.',
                          Invoices: 'Every invoice. Every step. All in one place.',
                          Suppliers: 'The people and businesses that keep you going.',
                          'Approval rules': 'The right invoices, with the right people.',
                          Reports: 'Understand where your money goes.',
                          Exports: 'Your data, ready when you are.',
                          'API keys': 'Connect your accounting tools securely.',
                          Webhooks: 'Keep your systems in sync.',
                          'Audit history': 'A clear record of every important change.',
                          Settings: 'Make this workspace work for your team.',
                        } as Obj
                      )[page]
                    }
                  </p>
                </div>
                {clerk && ['Overview', 'Invoices'].includes(page) && (
                  <button className="primary" onClick={() => setUpload(true)}>
                    <Plus size={18} /> Upload invoice
                  </button>
                )}
              </div>
              {page === 'Overview' ? (
                <Overview
                  admin={admin}
                  org={org}
                  open={setSelected}
                  refresh={refresh}
                  navigate={nav}
                />
              ) : page === 'Invoices' ? (
                <InvoiceList me={me} open={setSelected} refresh={refresh} />
              ) : page === 'Suppliers' ? (
                <Suppliers />
              ) : page === 'Approval rules' ? (
                <Rules />
              ) : page === 'Reports' ? (
                <Reports org={org} />
              ) : page === 'Exports' ? (
                <Exports refresh={refresh} />
              ) : page === 'API keys' ? (
                <Keys />
              ) : page === 'Webhooks' ? (
                <Webhooks />
              ) : page === 'Audit history' ? (
                <Audit me={me} />
              ) : (
                <SettingsPage me={me} org={org} reload={loadMe} />
              )}
            </>
          )}
        </main>
        <footer>
          Thoughtfully organised. Confidently paid.<span>HERON PAYABLES</span>
        </footer>
      </div>
      {upload && (
        <UploadModal
          close={() => setUpload(false)}
          done={(id) => {
            setUpload(false);
            setPage('Invoices');
            setSelected(id);
            reload();
          }}
        />
      )}
      {profile && (
        <Modal title="Your profile" close={() => setProfile(false)}>
          <PersonalTimezoneForm timezone={me.timezone} reload={loadMe} />
        </Modal>
      )}
    </div>
  );
}
