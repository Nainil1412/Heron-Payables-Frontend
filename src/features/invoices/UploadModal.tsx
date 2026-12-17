import { useState } from 'react';
import { ArrowRight, Upload } from 'lucide-react';
import { api, ErrorBox, Modal, Form, Field } from '../../shared';

export function UploadModal({ close, done }: { close: () => void; done: (id: number) => void }) {
  const [file, setFile] = useState<File | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <Modal title="Upload an invoice" close={close}>
      <p className="muted">We’ll read the PDF and prepare it for your review.</p>
      <Form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!file) return;
          setBusy(true);
          setError('');
          try {
            if (file.size > 10 * 1024 * 1024) throw new Error('PDF must be at most 10 MB');
            const d = new FormData();
            d.append('file', file);
            const r = await api('/invoices', 'POST', d);
            done(r.id);
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="dropzone">
          <Upload size={32} />
          <strong>{file ? file.name : 'Choose an invoice PDF'}</strong>
          <span>Text-based PDFs only · up to 10 MB</span>
          <Field label="Invoice PDF">
          <input
            aria-label="Invoice PDF"
            type="file"
            accept="application/pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          </Field>
        </div>
        <ErrorBox error={error} />
        <div className="form-actions">
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy || !file}>
            {busy ? 'Uploading…' : 'Upload and process'}
            <ArrowRight size={16} />
          </button>
        </div>
      </Form>
    </Modal>
  );
}
