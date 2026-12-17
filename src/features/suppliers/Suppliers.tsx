import { useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { type Obj, api, Field, ErrorBox, Empty, Modal, useData, Form } from '../../shared';

export function Suppliers() {
  const { data, error, load } = useData('/manage/suppliers');
  const [form, setForm] = useState<Obj | null>(null),
    [err, setErr] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <>
      <div className="section-actions">
        <span className="muted">
          {data?.length ?? 0} suppliers · bank details are hidden after saving
        </span>
        <button
          className="primary"
          onClick={() => {
            setForm({ name: '', iban: '' });
            setErr('');
          }}
        >
          <Plus size={16} /> Add supplier
        </button>
      </div>
      <ErrorBox error={error} />
      <section className="panel">
        {data?.length ? (
          <table>
            <thead>
              <tr>
                <th>SUPPLIER</th>
                <th>BANK ACCOUNT</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((s: Obj) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <small>Supplier #{s.id}</small>
                  </td>
                  <td>
                    <span className="muted">
                      <ShieldCheck size={14} /> Protected bank details
                    </span>
                  </td>
                  <td>
                    <button
                      className="secondary"
                      onClick={() => {
                        setForm({ ...s, iban: '' });
                        setErr('');
                      }}
                    >
                      Edit supplier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No suppliers yet" text="Add a supplier to start linking invoices." />
        )}
      </section>
      {form && (
        <Modal title={form.id ? 'Edit supplier' : 'Add supplier'} close={() => setForm(null)}>
          <Form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await api(
                  '/manage/suppliers' + (form.id ? '/' + form.id : ''),
                  form.id ? 'PATCH' : 'POST',
                  { name: form.name, iban: form.iban, version: form.version },
                );
                setForm(null);
                load();
              } catch (e: any) {
                setErr(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Supplier name">
              <input
                required
                value={form.name}
                maxLength={160}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field
              label="Bank account (IBAN)"
              hint="Enter the full IBAN. Only Admins can reveal it while arranging payment. All Admins receive a change notification."
            >
              <input
                required
                autoComplete="off"
                value={form.iban}
                maxLength={40}
                placeholder="GB82 WEST 1234 5698 7654 32"
                onChange={(e) => setForm({ ...form, iban: e.target.value })}
              />
            </Field>
            <ErrorBox error={err} />
            <div className="form-actions">
              <button className="primary" disabled={busy}>
                Save supplier
              </button>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
}
