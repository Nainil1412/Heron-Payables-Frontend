import { CustomSelect } from "../../shared/components/CustomSelect";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { type Obj, stamp, ErrorBox, Empty, useData } from "../../shared";

export function Audit({ me }: { me: Obj }) {
  const [type, setType] = useState("");
  const [before, setBefore] = useState(""),
    [pages, setPages] = useState<string[]>([]);
  const { data, error, load } = useData(
    "/manage/audit?" +
      new URLSearchParams({
        ...(type ? { type } : {}),
        ...(before ? { before } : {}),
      }),
  );
  return (
    <>
      <div className="filterbar">
        <CustomSelect
          aria-label="Audit entity type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setBefore("");
            setPages([]);
          }}
        >
          <option value="">All records</option>
          {[
            "invoice",
            "supplier",
            "rule",
            "api_key",
            "organisation",
            "user",
            "exchange_rate",
            "webhook",
          ].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </CustomSelect>
        <button className="secondary" onClick={load}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <ErrorBox error={error} />
      <section className="panel">
        {data?.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>WHEN</th>
                  <th>ACTOR</th>
                  <th>RECORD</th>
                  <th>ACTION</th>
                  <th>DETAILS</th>
                </tr>
              </thead>
              <tbody>
                {data.map((h: Obj) => (
                  <tr key={h.id}>
                    <td>{stamp(h.created_at, me.timezone)}</td>
                    <td>{h.actor}</td>
                    <td>
                      {h.entity_type} #{h.entity_id}
                    </td>
                    <td>{h.action}</td>
                    <td>
                      <details>
                        <summary>View changes</summary>
                        <pre>{JSON.stringify(h.data, null, 2)}</pre>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
        <div className="pagination">
          <span>History page {pages.length + 1}</span>
          <div>
            <button
              className="secondary"
              disabled={!pages.length}
              onClick={() => {
                setBefore(pages.at(-1)!);
                setPages(pages.slice(0, -1));
              }}
            >
              Newer
            </button>
            <button
              className="secondary"
              disabled={!data || data.length < 200}
              onClick={() => {
                setPages([...pages, before]);
                setBefore(String(data.at(-1).id));
              }}
            >
              Older
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
