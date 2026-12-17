import { PdfPreview } from "../../shared/components/PdfPreview";
import { CustomSelect } from "../../shared/components/CustomSelect";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  GitBranch,
  History,
  Check,
  Eye,
  FileText,
  Calendar,
  Wallet,
} from "lucide-react";
import {
  type Obj,
  api,
  money,
  date,
  stamp,
  categories,
  Badge,
  Field,
  ErrorBox,
  Modal,
  useData,
  Form,
  useLiveEvents,
  liveStatusText,
} from "../../shared";

export function InvoiceDetail({
  id,
  me,
  org,
  close,
  changed,
}: {
  id: number;
  me: Obj;
  org: Obj;
  close: () => void;
  changed: () => void;
}) {
  const { data: i, error, load } = useData("/invoices/" + id);
  const suppliers = useData(
      me.role === "Approver" ? "/manage/users" : "/manage/suppliers",
    ),
    users = useData("/manage/users");
  const [editing, setEditing] = useState(false),
    [form, setForm] = useState<Obj>({}),
    [stale, setStale] = useState(false),
    [viewers, setViewers] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [action, setAction] = useState(""),
    [comment, setComment] = useState(""),
    [paymentDate, setPaymentDate] = useState(
      new Date().toISOString().slice(0, 10),
    ),
    [reference, setReference] = useState(""),
    [assignees, setAssignees] = useState<number[]>([]),
    [bank, setBank] = useState("");
  const [olderHistory, setOlderHistory] = useState<Obj[]>([]),
    [historyDone, setHistoryDone] = useState(false);
  useEffect(() => {
    setOlderHistory([]);
    setHistoryDone(false);
  }, [i?.version, id]);
  const admin = me.role === "Admin",
    clerk = admin || me.role === "Clerk";
  const draft = useRef({
    editing: false,
    saving: false,
    version: 0,
    pending: false,
  });
  draft.current.editing = editing;
  draft.current.version = i?.version ?? 0;
  const reconcile = async () => {
    if (draft.current.saving) {
      draft.current.pending = true;
      return;
    }
    if (!draft.current.editing) {
      await load();
      return;
    }
    try {
      const latest = await api("/invoices/" + id);
      if (draft.current.saving) {
        draft.current.pending = true;
        return;
      }
      if (!draft.current.editing) {
        await load();
        return;
      }
      if (latest.version !== draft.current.version) setStale(true);
    } catch (error: any) {
      setErr(error.message);
    }
  };
  const connection = useLiveEvents("/api/events?invoice_id=" + id, {
    onChange: (event) => {
      try {
        if (JSON.parse(event.data).invoice_id === id) void reconcile();
      } catch {
        setErr("Could not read a live update. Reload this invoice.");
      }
    },
    onReconnect: () => void reconcile(),
    onPresence: (event) => {
      try {
        setViewers(JSON.parse(event.data));
      } catch {
        setViewers([]);
      }
    },
  });
  const submit = async (name: string) => {
    setBusy(true);
    setErr("");
    try {
      await api(`/invoices/${id}/actions`, "POST", {
        version: i.version,
        action: name,
        comment,
        date: paymentDate,
        reference: reference || undefined,
        users: assignees.length ? assignees : undefined,
      });
      setAction("");
      setComment("");
      setBank("");
      await load();
      changed();
    } catch (e: any) {
      setErr(e.message);
      if (e.status === 409) setStale(true);
    } finally {
      setBusy(false);
    }
  };
  if (!i)
    return (
      <>
        <button className="text-button" onClick={close}>
          <ArrowLeft size={16} /> Back to invoices
        </button>
        <ErrorBox error={error} />
        <div className="loading">Loading invoice…</div>
      </>
    );
  const canApprove =
    i.state === "Pending approval" &&
    i.submitted_by !== me.id &&
    i.approvals.some((a: Obj) => a.user_id === me.id && !a.decision);
  const startEdit = () => {
    setForm({
      ...i,
      subtotal: i.subtotal === null ? "" : (i.subtotal / 100).toFixed(2),
      tax: i.tax === null ? "" : (i.tax / 100).toFixed(2),
      total: i.total === null ? "" : (i.total / 100).toFixed(2),
      supplier_id: i.supplier_id || "",
      invoice_date: i.invoice_date || "",
      invoice_number: i.invoice_number || "",
      terms: i.terms || "",
      currency: i.currency || "GBP",
    });
    setEditing(true);
    setStale(false);
  };
  return (
    <>
      <button className="text-button back" onClick={close}>
        <ArrowLeft size={16} /> Back to invoices
      </button>
      <div className="page-heading">
        <div>
          <span className="eyebrow">INVOICE DETAILS · #{i.id}</span>
          <h1>{i.invoice_number || "Reading invoice…"}</h1>
          <p>
            {i.supplier_name || "Supplier pending"}{" "}
            <span className="divider">/</span> {i.category}
          </p>
        </div>
        <Badge value={i.state} />
      </div>
      <ErrorBox error={err || error} />
      {stale && (
        <div className="warning" role="alert">
          This invoice changed in another session. Your unsaved changes have
          been kept.{" "}
          <button
            className="text-button"
            onClick={() => {
              setEditing(false);
              setStale(false);
              load();
            }}
          >
            Reload latest version
          </button>
        </div>
      )}
      <div className="detail-toolbar">
        <span>
          <span className="live-dot" />
          {connection === "connected" && viewers.length
            ? `${viewers.join(", ")} viewing`
            : liveStatusText[connection]}
        </span>
        <div>
          {clerk &&
            ["Received", "On hold"].includes(i.state) &&
            i.processing === "complete" &&
            !editing && (
              <>
                <button className="secondary" onClick={startEdit}>
                  Edit invoice
                </button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => submit("submit")}
                >
                  Submit for approval <ArrowRight size={16} />
                </button>
              </>
            )}
          {canApprove && (
            <>
              <button className="secondary" onClick={() => setAction("hold")}>
                Put on hold
              </button>
              <button className="danger" onClick={() => setAction("reject")}>
                Reject
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => submit("approve")}
              >
                <Check size={16} /> Approve
              </button>
            </>
          )}
          {admin && i.state === "Pending approval" && (
            <button className="secondary" onClick={() => setAction("reassign")}>
              Reassign
            </button>
          )}
          {admin && ["Approved", "Scheduled"].includes(i.state) && (
            <button className="primary" onClick={() => setAction("schedule")}>
              <Calendar size={16} />
              {i.state === "Scheduled"
                ? "Change payment date"
                : "Schedule payment"}
            </button>
          )}
          {admin && i.state === "Scheduled" && (
            <button className="primary" onClick={() => setAction("pay")}>
              <Wallet size={16} /> Record payment
            </button>
          )}
        </div>
      </div>
      {i.processing !== "complete" && (
        <div className={i.processing === "failed" ? "warning" : "info-note"}>
          {i.processing === "failed"
            ? i.processing_error
            : "Reading your invoice. Fields will appear automatically when ready."}
        </div>
      )}
      <div className="detail-grid">
        <div>
          <section className="panel padded">
            <div className="section-title">
              <h2>{editing ? "Review extracted values" : "Invoice summary"}</h2>
              <FileText size={20} />
            </div>
            {editing ? (
              <Form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  draft.current.saving = true;
                  setErr("");
                  try {
                    await api("/invoices/" + id, "PATCH", {
                      version: i.version,
                      supplier_id: form.supplier_id
                        ? Number(form.supplier_id)
                        : null,
                      invoice_number: form.invoice_number,
                      invoice_date: form.invoice_date,
                      terms: form.terms || null,
                      currency: form.currency,
                      subtotal: form.subtotal,
                      tax: form.tax,
                      total: form.total,
                      category: form.category,
                    });
                    draft.current.editing = false;
                    setEditing(false);
                    setStale(false);
                    await load();
                    changed();
                  } catch (e: any) {
                    setErr(e.message);
                    if (e.status === 409) setStale(true);
                  } finally {
                    draft.current.saving = false;
                    setBusy(false);
                    if (draft.current.pending) {
                      draft.current.pending = false;
                      await reconcile();
                    }
                  }
                }}
              >
                <div className="form-grid">
                  <Field
                    label="Supplier"
                    hint={confidenceText(i.confidence?.supplier_name)}
                  >
                    <CustomSelect
                      required
                      value={form.supplier_id}
                      onChange={(e) =>
                        setForm({ ...form, supplier_id: e.target.value })
                      }
                    >
                      <option value="">Link a supplier</option>
                      {suppliers.data?.map((s: Obj) => (
                        <option value={s.id} key={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </CustomSelect>
                  </Field>
                  {[
                    ["invoice_number", "Invoice number", "text"],
                    ["invoice_date", "Invoice date", "date"],
                    ["terms", "Payment terms", "text"],
                    ["currency", "Currency", "text"],
                    ["subtotal", "Subtotal", "number"],
                    ["tax", "Tax", "number"],
                    ["total", "Total", "number"],
                  ].map(([k, label, type]) => (
                    <Field
                      key={k}
                      label={label!}
                      hint={confidenceText(i.confidence?.[k!])}
                    >
                      <input
                        required={k !== "terms"}
                        type={type}
                        min={type === "number" ? "0" : undefined}
                        step={type === "number" ? ".01" : undefined}
                        value={form[k!] ?? ""}
                        onChange={(e) =>
                          setForm({ ...form, [k!]: e.target.value })
                        }
                      />
                    </Field>
                  ))}
                  <Field
                    label="Category"
                    hint={confidenceText(i.confidence?.category)}
                  >
                    <CustomSelect
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                      }
                    >
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </CustomSelect>
                  </Field>
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>
                  <button className="primary" disabled={busy || stale}>
                    Save changes
                  </button>
                </div>
              </Form>
            ) : (
              <>
                <div className="invoice-total">
                  <span>Total amount</span>
                  <strong>{money(i.total, i.currency || "GBP")}</strong>
                  {i.base_total !== null && (
                    <small>
                      {money(i.base_total, org.base_currency)} in base currency
                      · rate {i.exchange_rate}
                    </small>
                  )}
                </div>
                <dl className="details">
                  {[
                    ["Invoice date", date(i.invoice_date)],
                    [
                      "Payment terms",
                      i.terms || `Default: ${org.default_terms}`,
                    ],
                    [
                      "Due date",
                      date(i.due_date) + (i.overdue ? " · Overdue" : ""),
                    ],
                    ["Subtotal", money(i.subtotal, i.currency || "GBP")],
                    ["Tax", money(i.tax, i.currency || "GBP")],
                    ["Category", i.category],
                    ["Scheduled payment", date(i.scheduled_date)],
                    ["Amount to pay", money(i.pay_amount, i.currency || "GBP")],
                    ["Payment reference", i.payment_reference || "—"],
                    ["Processing", i.processing],
                  ].map(([label, value]) => (
                    <React.Fragment key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                <details className="extraction-confidence">
                  <summary>Extraction confidence</summary>
                  <dl className="details">
                    {confidenceFields.map(([key, label]) => (
                      <React.Fragment key={key}>
                        <dt>{label}</dt>
                        <dd data-testid={"confidence-" + key}>
                          {confidenceText(i.confidence?.[key])}
                        </dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </details>
                {admin && ["Approved", "Scheduled"].includes(i.state) && (
                  <div className="bank-reveal">
                    <button
                      className="text-button"
                      onClick={async () => {
                        try {
                          const b = await api(
                            `/manage/suppliers/${i.supplier_id}/bank?invoice_id=${id}`,
                          );
                          setBank(b.iban);
                        } catch (e: any) {
                          setErr(e.message);
                        }
                      }}
                    >
                      <Eye size={15} /> View supplier bank account
                    </button>
                    {bank && <code>{bank}</code>}
                  </div>
                )}
              </>
            )}
          </section>
          <section className="panel padded">
            <div className="section-title">
              <h2>Approvals</h2>
              <GitBranch size={19} />
            </div>
            <div className="rule-summary">
              <small>DECIDED BY</small>
              <strong>{i.rule_snapshot?.name || "Not yet submitted"}</strong>
              {i.rule_snapshot?.reason && <p>{i.rule_snapshot.reason}</p>}
              <span>
                {i.required_approvals} approval
                {i.required_approvals > 1 ? "s" : ""} required · {i.priority}{" "}
                priority
              </span>
            </div>
            {i.approvals.map((a: Obj) => (
              <div className="approval" key={a.user_id}>
                <span className="avatar">{a.name[0]}</span>
                <div>
                  <strong>{a.name}</strong>
                  <small>{a.comment || a.role}</small>
                </div>
                <Badge
                  value={
                    a.decision === "approve"
                      ? "Approved"
                      : a.decision === "reject"
                        ? "Rejected"
                        : a.decision === "hold"
                          ? "On hold"
                          : "Pending approval"
                  }
                />
              </div>
            ))}
          </section>
          <section className="panel padded">
            <div className="section-title">
              <h2>Activity</h2>
              <History size={19} />
            </div>
            <div className="timeline">
              {[...i.history, ...olderHistory].map((h: Obj) => (
                <div key={h.id}>
                  <span className="timeline-dot" />
                  <strong>{h.action.replaceAll("_", " ")}</strong>
                  <p>
                    {h.actor} · {stamp(h.created_at, me.timezone)}
                  </p>
                  {h.data?.comment && <p>{h.data.comment}</p>}
                </div>
              ))}
            </div>
            {i.history.length >= 200 && !historyDone && (
              <button
                className="text-button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const before = (olderHistory.at(-1) || i.history.at(-1)).id;
                    const items = await api(
                      `/invoices/${id}/history?before=${before}`,
                    );
                    setOlderHistory([...olderHistory, ...items]);
                    setHistoryDone(items.length < 100);
                  } catch (e: any) {
                    setErr(e.message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Load earlier activity
              </button>
            )}
          </section>
        </div>
        <section className="panel document-panel">
          <div className="section-title">
            <h2>Original document</h2>
            <a
              className="text-button"
              href={`/api/invoices/${id}/document`}
              target="_blank"
              rel="noreferrer"
            >
              Open PDF <ArrowUpRight size={15} />
            </a>
          </div>
          <PdfPreview src={`/api/invoices/${id}/document`} />
        </section>
      </div>
      {action && (
        <Modal
          title={
            (
              {
                hold: "Put invoice on hold",
                reject: "Reject invoice",
                schedule: "Schedule payment",
                pay: "Record payment",
                reassign: "Reassign approvals",
              } as Obj
            )[action]
          }
          close={() => setAction("")}
        >
          <Form
            onSubmit={(e) => {
              e.preventDefault();
              submit(action);
            }}
          >
            {["hold", "reject"].includes(action) && (
              <Field label="Reason">
                <textarea
                  autoFocus
                  required
                  value={comment}
                  maxLength={1000}
                  onChange={(e) => setComment(e.target.value)}
                />
              </Field>
            )}
            {action === "schedule" && (
              <Field
                label="Payment date"
                hint="Any eligible early-payment discount is calculated automatically."
              >
                <input
                  required
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </Field>
            )}
            {action === "pay" && (
              <>
                <p>
                  Record a completed payment of{" "}
                  {money(i.pay_amount, i.currency)}. This does not transfer
                  funds.
                </p>
                <Field label="Payment reference">
                  <input
                    autoFocus
                    required
                    value={reference}
                    maxLength={190}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </Field>
              </>
            )}
            {action === "reassign" && (
              <Field
                label="Approvers"
                hint="Select enough people to complete the remaining approvals."
              >
                <CustomSelect
                  required
                  multiple
                  value={assignees.map(String)}
                  onChange={(e) =>
                    setAssignees(
                      Array.from(e.target.selectedOptions, (x) =>
                        Number(x.value),
                      ),
                    )
                  }
                >
                  {users.data
                    ?.filter(
                      (u: Obj) =>
                        u.role !== "Clerk" &&
                        u.active &&
                        u.id !== i.submitted_by &&
                        !i.approvals.some(
                          (a: Obj) =>
                            a.user_id === u.id && a.decision === "approve",
                        ),
                    )
                    .map((u: Obj) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.role}
                      </option>
                    ))}
                </CustomSelect>
              </Field>
            )}
            <ErrorBox error={err} />
            <div className="form-actions">
              <button
                className="secondary"
                type="button"
                onClick={() => setAction("")}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                Confirm {action}
              </button>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
}

const confidenceFields = [
  ["supplier_name", "Supplier name"],
  ["invoice_number", "Invoice number"],
  ["invoice_date", "Invoice date"],
  ["terms", "Payment terms"],
  ["currency", "Currency"],
  ["subtotal", "Subtotal"],
  ["tax", "Tax"],
  ["total", "Total"],
  ["category", "Category"],
];
function confidenceText(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${Math.round(value * 100)}% extraction confidence`
    : "Extraction confidence unavailable";
}
