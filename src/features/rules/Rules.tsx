import { CustomSelect } from "../../shared/components/CustomSelect";
import { useState } from "react";
import { ArrowUp, ArrowDown, Plus, GitBranch, X } from "lucide-react";
import {
  type Obj,
  api,
  categories,
  Badge,
  Field,
  ErrorBox,
  Modal,
  useData,
  Form,
} from "../../shared";

export const newRule = () => ({
  name: "",
  enabled: true,
  logic: "AND",
  conditions: [{ field: "amount", op: "greater_than", value: 5000 }],
  outcome: "approve",
  count: 1,
  group: "approvers",
  users: [],
  priority: "Normal",
  reason: "",
});

export function Rules() {
  const { data, error, load } = useData("/manage/rules");
  const users = useData("/manage/users"),
    suppliers = useData("/manage/suppliers");
  const [form, setForm] = useState<Obj | null>(null),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  const save = async () => {
    if (!form) return;
    setBusy(true);
    try {
      await api(
        "/manage/rules" + (form.id ? "/" + form.id : ""),
        form.id ? "PATCH" : "POST",
        form,
      );
      setForm(null);
      load();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const move = async (index: number, delta: number) => {
    setBusy(true);
    const ids = data.map((r: Obj) => r.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    try {
      await api("/manage/rules/reorder", "POST", { ids });
      await load();
    } catch (e: any) {
      setErr(e.message);
    } finally { setBusy(false); }
  };
  const cond = (idx: number, key: string, value: any) =>
    setForm({
      ...form,
      conditions: form!.conditions.map((c: Obj, n: number) =>
        idx === n ? { ...c, [key]: value } : c,
      ),
    });
  return (
    <>
      <div className="section-actions">
        <p className="muted">
          Rules run from top to bottom. The first match decides.
        </p>
        <button
          className="primary"
          onClick={() => {
            setForm(newRule());
            setErr("");
          }}
        >
          <Plus size={16} /> Create rule
        </button>
      </div>
      <ErrorBox error={error || err} />
      <div className="rule-list">
        {data?.map((r: Obj, index: number) => (
          <section
            className={"panel rule-card " + (!r.enabled ? "disabled" : "")}
            key={r.id}
          >
            <div className="rule-number">
              {String(index + 1).padStart(2, "0")}
            </div>
            <div className="rule-body">
              <div className="rule-heading">
                <h2>{r.name}</h2>
                <Badge value={r.enabled ? "Active" : "Disabled"} />
              </div>
              <p>
                {r.conditions
                  .map(
                    (c: Obj) =>
                      `${c.field} ${c.op.replaceAll("_", " ")} ${Array.isArray(c.value) ? c.value.join(", ") : c.value}`,
                  )
                  .join(` ${r.logic} `)}
              </p>
              <span className="rule-outcome">
                <GitBranch size={15} />
                {r.outcome === "reject"
                  ? `Auto reject: ${r.reason}`
                  : `Require ${r.count} approval${r.count > 1 ? "s" : ""} · ${r.group === "named" ? "named users" : r.group} · ${r.priority} priority`}
              </span>
            </div>
            <div className="rule-controls">
              <button
                className="icon"
                aria-label={`Move ${r.name} up`}
                disabled={busy || !index}
                onClick={() => move(index, -1)}
              >
                <ArrowUp size={16} />
              </button>
              <button
                className="icon"
                aria-label={`Move ${r.name} down`}
                disabled={busy || index === data.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown size={16} />
              </button>
              <button
                className="secondary"
                onClick={() => {
                  setForm(structuredClone(r));
                  setErr("");
                }}
              >
                Edit
              </button>
              <button
                className="text-button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await api("/manage/rules/" + r.id, "PATCH", {
                      ...r,
                      enabled: !r.enabled,
                    });
                    await load();
                  } catch (e: any) {
                    setErr(e.message);
                  } finally { setBusy(false); }
                }}
              >
                {r.enabled ? "Disable" : "Enable"}
              </button>
              <button
                className="icon danger"
                aria-label={`Delete ${r.name}`}
                onClick={async () => {
                  if (
                    confirm(
                      `Delete rule “${r.name}”? Existing invoice approval snapshots remain unchanged.`,
                    )
                  ) {
                    try {
                      await api("/manage/rules/" + r.id, "DELETE");
                      load();
                    } catch (e: any) {
                      setErr(e.message);
                    }
                  }
                }}
              >
                <X size={17} />
              </button>
            </div>
          </section>
        ))}
      </div>
      <div className="info-note">
        <GitBranch size={18} /> If no rule matches: one approval from any
        Approver, at Normal priority.
      </div>
      {form && (
        <Modal
          title={form.id ? "Edit approval rule" : "Create approval rule"}
          close={() => setForm(null)}
        >
          <Form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="form-grid">
              <Field label="Rule name">
                <input
                  required
                  maxLength={160}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="Match conditions">
                <CustomSelect
                  value={form.logic}
                  onChange={(e) => setForm({ ...form, logic: e.target.value })}
                >
                  <option value="AND">All conditions (AND)</option>
                  <option value="OR">Any condition (OR)</option>
                </CustomSelect>
              </Field>
            </div>
            <div className="conditions">
              {form.conditions.map((c: Obj, n: number) => (
                <div className="condition" key={n}>
                  <CustomSelect
                    aria-label={`Condition ${n + 1} field`}
                    value={c.field}
                    onChange={(e) => {
                      const conditions = [...form.conditions];
                      conditions[n] = {
                        field: e.target.value,
                        op: "equals",
                        value: e.target.value === "amount" ? 0 : "",
                      };
                      setForm({ ...form, conditions });
                    }}
                  >
                    {["amount", "currency", "category", "supplier"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </CustomSelect>
                  <CustomSelect
                    aria-label={`Condition ${n + 1} operator`}
                    value={c.op}
                    onChange={(e) => {
                      const conditions = [...form.conditions];
                      conditions[n] = {
                        ...c,
                        op: e.target.value,
                        value:
                          e.target.value === "in"
                            ? [c.value].flat()
                            : Array.isArray(c.value)
                              ? c.value[0]
                              : c.value,
                      };
                      setForm({ ...form, conditions });
                    }}
                  >
                    {[
                      "equals",
                      "not_equals",
                      ...(c.field === "amount"
                        ? ["greater_than", "less_than"]
                        : []),
                      "in",
                    ].map((v) => (
                      <option value={v} key={v}>
                        {v === "in" ? "is one of" : v.replaceAll("_", " ")}
                      </option>
                    ))}
                  </CustomSelect>
                  <Field label={`Condition ${n + 1} ${c.op === "in" ? "values" : "value"}`}>
                  {c.op === "in" ? (
                    <input
                      aria-label={`Condition ${n + 1} values`}
                      required
                      placeholder="Comma separated values"
                      value={
                        Array.isArray(c.value) ? c.value.join(",") : c.value
                      }
                      onChange={(e) =>
                        cond(
                          n,
                          "value",
                          e.target.value
                            .split(",")
                            .map((v) =>
                              c.field === "amount" || c.field === "supplier"
                                ? Number(v.trim())
                                : v.trim(),
                            ),
                        )
                      }
                    />
                  ) : c.field === "category" ? (
                    <CustomSelect
                      required
                      aria-label={`Condition ${n + 1} value`}
                      value={c.value}
                      onChange={(e) => cond(n, "value", e.target.value)}
                    >
                      <option value="">Choose category</option>
                      {categories.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </CustomSelect>
                  ) : c.field === "supplier" ? (
                    <CustomSelect
                      required
                      aria-label={`Condition ${n + 1} value`}
                      value={c.value}
                      onChange={(e) => cond(n, "value", Number(e.target.value))}
                    >
                      <option value="">Choose supplier</option>
                      {suppliers.data?.map((s: Obj) => (
                        <option value={s.id} key={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </CustomSelect>
                  ) : (
                    <input
                      aria-label={`Condition ${n + 1} value`}
                      required
                      type={c.field === "amount" ? "number" : "text"}
                      min="0"
                      step=".01"
                      value={c.value}
                      placeholder={
                        c.field === "amount" ? "Base currency amount" : "GBP"
                      }
                      onChange={(e) =>
                        cond(
                          n,
                          "value",
                          c.field === "amount"
                            ? Number(e.target.value)
                            : e.target.value.toUpperCase(),
                        )
                      }
                    />
                  )}
                  </Field>
                  <button
                    type="button"
                    className="icon"
                    aria-label={`Remove condition ${n + 1}`}
                    disabled={form.conditions.length === 1}
                    onClick={() =>
                      setForm({
                        ...form,
                        conditions: form.conditions.filter(
                          (_: any, i: number) => n !== i,
                        ),
                      })
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
            <button
              className="text-button"
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  conditions: [
                    ...form.conditions,
                    { field: "currency", op: "equals", value: "GBP" },
                  ],
                })
              }
            >
              <Plus size={15} /> Add condition
            </button>
            <hr />
            <div className="form-grid">
              <Field label="Outcome">
                <CustomSelect
                  value={form.outcome}
                  onChange={(e) =>
                    setForm({ ...form, outcome: e.target.value })
                  }
                >
                  <option value="approve">Require approvals</option>
                  <option value="reject">Reject automatically</option>
                </CustomSelect>
              </Field>
              {form.outcome === "approve" ? (
                <>
                  <Field label="Number of approvals">
                    <CustomSelect
                      value={form.count}
                      onChange={(e) =>
                        setForm({ ...form, count: Number(e.target.value) })
                      }
                    >
                      {[1, 2, 3].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </CustomSelect>
                  </Field>
                  <Field label="Eligible people">
                    <CustomSelect
                      value={form.group}
                      onChange={(e) =>
                        setForm({ ...form, group: e.target.value })
                      }
                    >
                      <option value="approvers">All Approvers</option>
                      <option value="admins">All Admins</option>
                      <option value="named">Named users</option>
                    </CustomSelect>
                  </Field>
                  <Field label="Priority">
                    <CustomSelect
                      value={form.priority}
                      onChange={(e) =>
                        setForm({ ...form, priority: e.target.value })
                      }
                    >
                      {["Low", "Normal", "High", "Urgent"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </CustomSelect>
                  </Field>
                  {form.group === "named" && (
                    <Field label="Named users">
                      <CustomSelect
                        multiple
                        required
                        value={form.users.map(String)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            users: Array.from(e.target.selectedOptions, (o) =>
                              Number(o.value),
                            ),
                          })
                        }
                      >
                        {users.data
                          ?.filter((u: Obj) => u.role !== "Clerk" && u.active)
                          .map((u: Obj) => (
                            <option key={u.id} value={u.id}>
                              {u.name} · {u.role}
                            </option>
                          ))}
                      </CustomSelect>
                    </Field>
                  )}
                </>
              ) : (
                <Field label="Rejection reason">
                  <textarea
                    required
                    maxLength={1000}
                    value={form.reason}
                    onChange={(e) =>
                      setForm({ ...form, reason: e.target.value })
                    }
                  />
                </Field>
              )}
            </div>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) =>
                  setForm({ ...form, enabled: e.target.checked })
                }
              />{" "}
              Rule enabled
            </label>
            <ErrorBox error={err} />
            <div className="form-actions">
              <button
                className="secondary"
                type="button"
                onClick={() => setForm(null)}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                Save rule
              </button>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
}
