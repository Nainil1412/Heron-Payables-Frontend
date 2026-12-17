import { useEffect } from 'react';
import { Download } from 'lucide-react';
import { type Obj, date, Badge, ErrorBox, Empty, useData } from '../../shared';

export function Exports({ refresh }: { refresh: number }) {
  const { data, error, load } = useData('/manage/exports');
  useEffect(() => {
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    load();
  }, [refresh]);
  return (
    <>
      <div className="info-note">
        <Download size={18} /> Start an export from any filtered invoice list. Large files are
        prepared in the background.
      </div>
      <ErrorBox error={error} />
      <section className="panel">
        {data?.length ? (
          <table>
            <thead>
              <tr>
                <th>EXPORT</th>
                <th>CREATED</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((e: Obj) => (
                <tr key={e.id}>
                  <td>
                    <strong>Invoice export #{e.id}</strong>
                    <small>CSV document</small>
                  </td>
                  <td>{date(e.created_at)}</td>
                  <td>
                    <Badge value={e.status} />
                  </td>
                  <td>
                    {e.status === 'ready' && (
                      <a className="secondary" href={`/api/manage/exports/${e.id}/download`}>
                        <Download size={15} /> Download CSV
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No exports yet" text="Filter your invoices, then choose Export CSV." />
        )}
      </section>
    </>
  );
}
