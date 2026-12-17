import { useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { type Obj, api, Badge, Field, ErrorBox, Empty, Modal, useData, Form } from '../../shared';

export function Webhooks() {
  const { data, error, load } = useData('/manage/webhooks'),
    deliveries = useData('/manage/deliveries');
  const [form, setForm] = useState<Obj | null>(null),
    [secret, setSecret] = useState(''),
    [err, setErr] = useState('');
  const events = ['invoice.status_changed', 'invoice.approved', 'invoice.paid'];
  return (
    <>
      <div className="section-actions">
        <span className="muted">
          Signed notifications · automatic retries · public HTTPS destinations
        </span>
        <button className="primary" onClick={() => setForm({ url: '', events: [...events] })}>
          <Plus size={16} /> Add webhook
        </button>
      </div>
      <ErrorBox error={error || err} />
      {secret && (
        <div className="secret">
          <strong>Save this signing secret. It is shown once.</strong>
          <code>{secret}</code>
          <button className="secondary" onClick={() => setSecret('')}>
            I’ve saved it
          </button>
        </div>
      )}
      <section className="panel">
        {data?.length ? (
          <table>
            <thead>
              <tr>
                <th>DESTINATION</th>
                <th>EVENTS</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((h: Obj) => (
                <tr key={h.id}>
                  <td>{h.url}</td>
                  <td>
                    {h.events.map((e: string) => (
                      <small key={e}>{e}</small>
                    ))}
                  </td>
                  <td>
                    <Badge value={h.enabled ? 'Active' : 'Disabled'} />
                  </td>
                  <td>
                    {!!h.enabled && (
                      <button
                        className="secondary"
                        onClick={async () => {
                          try {
                            await api('/manage/webhooks/' + h.id, 'DELETE');
                            load();
                          } catch (e: any) {
                            setErr(e.message);
                          }
                        }}
                      >
                        Disable
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No webhooks yet" text="Register a destination to receive invoice events." />
        )}
      </section>
      <section className="panel padded">
        <div className="section-title">
          <h2>Recent deliveries</h2>
          <button className="text-button" onClick={deliveries.load}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
        {deliveries.data?.length ? (
          <table>
            <thead>
              <tr>
                <th>EVENT</th>
                <th>STATUS</th>
                <th>ATTEMPT</th>
                <th>RESPONSE</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.data.map((d: Obj) => (
                <tr key={d.id}>
                  <td>
                    {d.event}
                    <small>{d.event_id}</small>
                  </td>
                  <td>
                    <Badge value={d.status} />
                  </td>
                  <td>{d.attempt}</td>
                  <td>{d.response_code || d.error || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No deliveries yet" />
        )}
      </section>
      {form && (
        <Modal title="Register webhook" close={() => setForm(null)}>
          <Form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const h = await api('/manage/webhooks', 'POST', form);
                setSecret(h.secret);
                setForm(null);
                load();
              } catch (e: any) {
                setErr(e.message);
              }
            }}
          >
            <Field label="Destination URL">
              <input
                required
                type="url"
                placeholder="https://accounting.example.com/events"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
              />
            </Field>
            {events.map((v) => (
              <label className="checkbox" key={v}>
                <input
                  type="checkbox"
                  checked={form.events.includes(v)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      events: e.target.checked
                        ? [...form.events, v]
                        : form.events.filter((s: string) => s !== v),
                    })
                  }
                />
                {v}
              </label>
            ))}
            <ErrorBox error={err} />
            <div className="form-actions">
              <button className="primary">Register webhook</button>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
}
