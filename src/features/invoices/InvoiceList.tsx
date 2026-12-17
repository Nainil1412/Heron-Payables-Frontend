import { CustomSelect } from "../../shared/components/CustomSelect";
import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Search, Download, RotateCcw } from "lucide-react";
import { type Obj, api, states, ErrorBox, useData } from "../../shared";
import { InvoiceTable } from "./InvoiceTable";

export function InvoiceList({
  me,
  open,
  refresh,
}: {
  me: Obj;
  open: (n: number) => void;
  refresh: number;
}) {
  const defaults: Obj = {
    state: "", supplier: "", approver: "", from: "", to: "", search: "", sort: "id", direction: "desc",
  };
  const [filters, setFilters] = useState<Obj>(defaults),
    [cursor, setCursor] = useState(""),
    [stack, setStack] = useState<string[]>([]),
    [message, setMessage] = useState("");
  const params = new URLSearchParams(
    Object.entries({ ...filters, cursor })
      .filter(([, v]) => v)
      .map(([k, v]) => [k, String(v)]),
  ).toString();
  const { data, error, load, loading } = useData("/invoices?" + params);
  const users = useData("/manage/users");
  const suppliers = useData(
    me.role === "Approver" ? "/manage/users" : "/manage/suppliers",
  );
  useEffect(() => {
    load();
  }, [refresh]);
  const filter = (k: string, v: string) => {
    setFilters({ ...filters, [k]: v });
    setCursor("");
    setStack([]);
  };
  return (
    <>
      <section className="panel" aria-busy={loading}>
        <div className="filterbar">
          <div className="search">
            <Search size={17} />
            <input
              aria-label="Search invoices"
              placeholder="Search invoice or supplier…"
              value={filters.search}
              onChange={(e) => filter("search", e.target.value)}
            />
          </div>
          <CustomSelect
            aria-label="Filter by state"
            value={filters.state}
            onChange={(e) => filter("state", e.target.value)}
          >
            <option value="">All statuses</option>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </CustomSelect>
          {me.role !== "Approver" && (
            <CustomSelect
              aria-label="Filter by supplier"
              value={filters.supplier}
              onChange={(e) => filter("supplier", e.target.value)}
            >
              <option value="">All suppliers</option>
              {suppliers.data?.map((s: Obj) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </CustomSelect>
          )}
          <CustomSelect
            aria-label="Filter by approver"
            value={filters.approver}
            onChange={(e) => filter("approver", e.target.value)}
          >
            <option value="">All approvers</option>
            {users.data
              ?.filter((u: Obj) => u.role !== "Clerk" && u.active)
              .map((u: Obj) => (
                <option value={u.id} key={u.id}>
                  {u.name}
                </option>
              ))}
          </CustomSelect>
        </div>
        <div className="filterbar subfilters">
          <label>
            From{" "}
            <input
              aria-label="From date"
              type="date"
              value={filters.from}
              onChange={(e) => filter("from", e.target.value)}
            />
          </label>
          <label>
            To{" "}
            <input
              aria-label="To date"
              type="date"
              value={filters.to}
              onChange={(e) => filter("to", e.target.value)}
            />
          </label>
          <CustomSelect
            aria-label="Sort invoices"
            value={filters.sort}
            onChange={(e) => filter("sort", e.target.value)}
          >
            <option value="id">Newest added</option>
            <option value="invoice_date">Invoice date</option>
            <option value="total">Amount</option>
            <option value="due_date">Due date</option>
            <option value="updated_at">Last changed</option>
          </CustomSelect>
          <CustomSelect
            aria-label="Sort direction"
            value={filters.direction}
            onChange={(e) => filter("direction", e.target.value)}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </CustomSelect>
          <button
            type="button"
            className="secondary"
            disabled={!Object.keys(defaults).some((key) => filters[key] !== defaults[key]) && !cursor}
            onClick={() => {
              setFilters({ ...defaults });
              setCursor("");
              setStack([]);
              setMessage("");
            }}
          >
            <RotateCcw size={15} /> Clear filters
          </button>
          <button
            className="secondary"
            onClick={async () => {
              try {
                await api(
                  "/manage/exports",
                  "POST",
                  Object.fromEntries(
                    Object.entries(filters).filter(
                      ([k, v]) => v && !["sort", "direction"].includes(k),
                    ),
                  ),
                );
                setMessage(
                  "Export queued. Download it from Exports when ready.",
                );
              } catch (e: any) {
                setMessage(e.message);
              }
            }}
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
        <ErrorBox error={error} />
        {message && <div className="info-note">{message}</div>}
        {loading && data && <p className="muted" role="status">Updating invoices…</p>}
        {data ? (
          <InvoiceTable items={data.items} open={open} />
        ) : (
          <div className="loading">Loading invoices…</div>
        )}
        <div className="pagination">
          <span>Page {stack.length + 1} · up to 25 invoices per page</span>
          <div>
            <button
              className="secondary"
              disabled={loading || !stack.length}
              onClick={() => {
                setCursor(stack.at(-1)!);
                setStack(stack.slice(0, -1));
              }}
            >
              <ArrowLeft size={15} /> Previous
            </button>
            <button
              className="secondary"
              disabled={loading || !data?.next_cursor}
              onClick={() => {
                setStack([...stack, cursor]);
                setCursor(data.next_cursor);
              }}
            >
              Next <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
