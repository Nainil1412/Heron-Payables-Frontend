import { TimezoneSelect } from "../../shared/components/TimezoneSelect";
import { CustomSelect } from "../../shared/components/CustomSelect";
import { PersonalTimezoneForm } from "./PersonalTimezoneForm";
import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import {
  type Obj,
  api,
  date,
  Field,
  ErrorBox,
  Modal,
  useData,
  Form,
} from "../../shared";

export function SettingsPage({
  me,
  org,
  reload,
}: {
  me: Obj;
  org: Obj;
  reload: () => void;
}) {
  const [form, setForm] = useState({ ...org }),
    [err, setErr] = useState(""),
    [message, setMessage] = useState(""),
    [userForm, setUserForm] = useState<Obj | null>(null),
    [rate, setRate] = useState<Obj>({
      currency: "USD",
      rate_date: new Date().toISOString().slice(0, 10),
      rate: "",
    });
  const rates = useData("/manage/rates"),
    users = useData("/manage/users"),
    failures = useData("/manage/failures");
  return (
    <>
      <ErrorBox error={err} />
      {message && <div className="info-note">{message}</div>}
      <div className="settings-grid">
        <section className="panel padded">
          <h2>Organisation preferences</h2>
          <p className="muted">
            Dates and reports follow your organisation’s timezone.
          </p>
          <Form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api("/manage/organisation", "PATCH", {
                  timezone: form.timezone,
                  base_currency: form.base_currency,
                  default_terms: form.default_terms,
                });
                setMessage("Organisation settings saved.");
                setErr("");
                reload();
              } catch (e: any) {
                setErr(e.message);
              }
            }}
          >
            <Field label="Organisation timezone">
              <TimezoneSelect
                required
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              />
            </Field>
            <Field
              label="Base currency"
              hint="Locked once invoices have been submitted."
            >
              <input
                required
                maxLength={3}
                value={form.base_currency}
                onChange={(e) =>
                  setForm({
                    ...form,
                    base_currency: e.target.value.toUpperCase(),
                  })
                }
              />
            </Field>
            <Field label="Default payment terms">
              <input
                required
                value={form.default_terms}
                placeholder="Net 30"
                onChange={(e) =>
                  setForm({ ...form, default_terms: e.target.value })
                }
              />
            </Field>
            <button className="primary">Save preferences</button>
          </Form>
          <hr />
          <PersonalTimezoneForm timezone={me.timezone} reload={reload} />
        </section>
        <section className="panel padded">
          <h2>Exchange rates</h2>
          <p className="muted">
            One unit of foreign currency equals this many {org.base_currency}.
          </p>
          <Form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api("/manage/rates", "POST", rate);
                rates.load();
                setRate({ ...rate, rate: "" });
                setErr("");
              } catch (e: any) {
                setErr(e.message);
              }
            }}
          >
            <div className="form-grid">
              <Field label="Currency">
                <input
                  required
                  minLength={3}
                  maxLength={3}
                  value={rate.currency}
                  onChange={(e) =>
                    setRate({ ...rate, currency: e.target.value.toUpperCase() })
                  }
                />
              </Field>
              <Field label="Effective date">
                <input
                  type="date"
                  required
                  value={rate.rate_date}
                  onChange={(e) =>
                    setRate({ ...rate, rate_date: e.target.value })
                  }
                />
              </Field>
              <Field label="Rate">
                <input
                  type="number"
                  min="0.00000001"
                  step="0.00000001"
                  required
                  value={rate.rate}
                  onChange={(e) => setRate({ ...rate, rate: e.target.value })}
                />
              </Field>
            </div>
            <button className="secondary">Save rate</button>
          </Form>
          <table>
            <thead>
              <tr>
                <th>CURRENCY</th>
                <th>DATE</th>
                <th>RATE</th>
              </tr>
            </thead>
            <tbody>
              {rates.data?.map((r: Obj) => (
                <tr key={r.currency + r.rate_date}>
                  <td>{r.currency}</td>
                  <td>{date(r.rate_date)}</td>
                  <td>{r.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section className="panel padded">
        <div className="section-title">
          <div>
            <h2>People in your workspace</h2>
            <p>Each person has one role and belongs to this organisation.</p>
          </div>
          <button
            className="secondary"
            onClick={() =>
              setUserForm({
                name: "",
                email: "",
                password: "",
                role: "Clerk",
                timezone: org.timezone,
              })
            }
          >
            <Plus size={15} /> Add user
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>PERSON</th>
              <th>EMAIL</th>
              <th>ROLE</th>
              <th>TIMEZONE</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.data?.map((u: Obj) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                </td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  {u.timezone}
                  {!u.active && <small>Disabled</small>}
                </td>
                <td>
                  <button
                    className="secondary"
                    onClick={() =>
                      setUserForm({ ...u, active: !!u.active, password: "" })
                    }
                  >
                    Edit user
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel padded">
        <div className="section-title">
          <h2>Processing failures</h2>
          <button className="text-button" onClick={failures.load}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
        {failures.data?.length ? (
          <table>
            <thead>
              <tr>
                <th>JOB</th>
                <th>ERROR</th>
                <th>ATTEMPTS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {failures.data.map((j: Obj) => (
                <tr key={j.id}>
                  <td>
                    {j.kind} #{j.id}
                  </td>
                  <td>{j.error}</td>
                  <td>{j.attempts}</td>
                  <td>
                    <button
                      className="secondary"
                      onClick={async () => {
                        try {
                          await api(
                            "/manage/failures/" + j.id + "/retry",
                            "POST",
                          );
                          failures.load();
                        } catch (e: any) {
                          setErr(e.message);
                        }
                      }}
                    >
                      Retry job
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No failed jobs. Everything is moving.</p>
        )}
      </section>
      {userForm && (
        <Modal
          title={userForm.id ? "Edit team member" : "Add a team member"}
          close={() => setUserForm(null)}
        >
          <Form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api(
                  "/manage/users" + (userForm.id ? "/" + userForm.id : ""),
                  userForm.id ? "PATCH" : "POST",
                  { ...userForm, password: userForm.password || undefined },
                );
                setUserForm(null);
                users.load();
              } catch (e: any) {
                setErr(e.message);
              }
            }}
          >
            {[
              ["name", "Full name", "text"],
              ["email", "Email", "email"],
              ["password", "Initial password", "password"],
            ].map(([key, label, type]) => (
              <Field label={label!} key={key}>
                <input
                  required={key !== "password" || !userForm.id}
                  type={type}
                  minLength={key === "password" ? 12 : 1}
                  maxLength={key === "password" ? 128 : 190}
                  value={userForm[key!]}
                  onChange={(e) =>
                    setUserForm({ ...userForm, [key!]: e.target.value })
                  }
                />
              </Field>
            ))}
            <Field label="Timezone">
              <TimezoneSelect
                required
                value={userForm.timezone}
                onChange={(e) =>
                  setUserForm({ ...userForm, timezone: e.target.value })
                }
              />
            </Field>
            <Field label="Role">
              <CustomSelect
                value={userForm.role}
                onChange={(e) =>
                  setUserForm({ ...userForm, role: e.target.value })
                }
              >
                {["Clerk", "Approver", "Admin"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </CustomSelect>
            </Field>
            <ErrorBox error={err} />
            {userForm.id && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={userForm.active}
                  onChange={(e) =>
                    setUserForm({ ...userForm, active: e.target.checked })
                  }
                />{" "}
                Account active
              </label>
            )}
            <div className="form-actions">
              <button className="primary">
                {userForm.id ? "Save user" : "Create user"}
              </button>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
}
