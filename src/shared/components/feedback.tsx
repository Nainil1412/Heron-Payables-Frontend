import { Files, AlertTriangle } from 'lucide-react';
export function Badge({ value }: { value: string }) {
  return (
    <span className={'badge ' + value?.toLowerCase().replaceAll(' ', '-')}>
      <span />
      {value}
    </span>
  );
}

export function ErrorBox({ error }: { error: string }) {
  return error ? (
    <div className="error" role="alert">
      <AlertTriangle size={17} />
      {error}
    </div>
  ) : null;
}

export function Empty({
  title = 'Nothing here yet',
  text = 'New items will appear here.',
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="empty">
      <Files size={32} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
