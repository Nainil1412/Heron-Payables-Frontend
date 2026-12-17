import { ChevronRight } from 'lucide-react';
import { type Obj, money, date, Badge, Empty } from '../../shared';

export function InvoiceTable({ items, open }: { items: Obj[]; open: (id: number) => void }) {
  return items.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>INVOICE / SUPPLIER</th>
            <th>INVOICE DATE</th>
            <th>AMOUNT</th>
            <th>STATUS</th>
            <th>DUE DATE</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} onClick={() => open(i.id)}>
              <td>
                <button
                  className="table-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    open(i.id);
                  }}
                >
                  {i.invoice_number || `Invoice #${i.id}`}
                </button>
                <small>{i.supplier_name || 'Reading supplier…'}</small>
              </td>
              <td>{date(i.invoice_date)}</td>
              <td className="amount">
                {money(i.total, i.currency || 'GBP')}
                <small>{i.category}</small>
              </td>
              <td>
                <Badge value={i.state} />
                {i.processing !== 'complete' && (
                  <small>{i.processing === 'failed' ? 'Processing failed' : 'Reading PDF…'}</small>
                )}
              </td>
              <td className={i.overdue ? 'overdue' : ''}>
                {date(i.due_date)}
                {i.overdue && <small>Overdue</small>}
              </td>
              <td>
                <ChevronRight size={16} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty
      title="No invoices found"
      text="Try changing your filters or upload your first invoice."
    />
  );
}
