import { useEffect, useId, useRef } from 'react';
import { statusNames } from '../format.js';

const buttonStyles = {
  primary: 'bg-cloth text-white hover:bg-cloth-dark',
  secondary: 'border border-line bg-white text-ink hover:border-cloth',
  danger: 'border border-red-800 bg-white text-red-800 hover:bg-red-50',
};

export const buttonClass = (kind = 'primary') =>
  `inline-flex items-center justify-center rounded px-4 py-2 text-sm font-semibold disabled:opacity-60 ${buttonStyles[kind]}`;

export function Button({ kind, busy, children, ...props }) {
  return (
    <button type="button" {...props} disabled={busy || props.disabled} className={buttonClass(kind)}>
      {busy ? 'Please wait…' : children}
    </button>
  );
}

const inputClass = 'mt-1 block w-full rounded border border-stone-400 bg-white px-3 py-2 text-base';

// as: 'input', 'textarea' or 'select'.
export function Field({ label, as: Tag = 'input', error, hint, ...props }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <Tag
        id={id}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...props}
      />
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-red-800' : 'text-muted'}`}>{error || hint}</p>
      )}
    </div>
  );
}

export function ErrorNote({ error, retry }) {
  if (!error) return null;
  return (
    <div role="alert" className="border-l-4 border-red-800 bg-red-50 px-4 py-3 text-sm text-red-900">
      <p>{error.message}</p>
      {retry && <button type="button" onClick={retry} className="mt-1 font-semibold underline">Try again</button>}
    </div>
  );
}

export const Loading = () => <p role="status" className="py-6 text-muted">Loading…</p>;
export const Empty = ({ children }) => <p className="py-6 text-muted">{children}</p>;

// Shows loading and error states until the data of useLoad is there.
export function Loaded({ from, children }) {
  if (from.error) return <ErrorNote error={from.error} retry={from.reload} />;
  if (!from.data) return <Loading />;
  return children(from.data);
}

export function PageTitle({ children, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-3xl break-words">{children}</h1>
      {actions}
    </div>
  );
}

export function Section({ title, actions, children }) {
  return (
    <section className="mb-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b-2 border-cloth pb-2">
        <h2 className="font-serif text-xl">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-full max-w-lg rounded bg-paper p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id={titleId} className="mb-4 font-serif text-2xl">{title}</h2>
      {children}
    </dialog>
  );
}

// A form in a dialog. onSubmit gets the form values as an object.
export function FormDialog({ title, submitLabel, action, onClose, children }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          action.run(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        {children}
        <ErrorNote error={action.error} />
        <div className="flex gap-3">
          <Button type="submit" busy={action.busy}>{submitLabel}</Button>
          <Button kind="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}

// columns: [heading, row => cell][]
export function Table({ caption, columns, rows, empty }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-stone-400">
            {columns.map(([heading]) => <th key={heading} scope="col" className="py-2 pr-4 font-semibold whitespace-nowrap">{heading}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line align-top">
              {columns.map(([heading, cell]) => <td key={heading} className="py-3 pr-4">{cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ConfirmDialog({ title, children, confirmLabel, action, onClose }) {
  return (
    <FormDialog title={title} submitLabel={confirmLabel} action={action} onClose={onClose}>
      <p>{children}</p>
    </FormDialog>
  );
}

// One named text inside a <dl>.
export const Part = ({ name, children }) => (
  <div>
    <dt className="text-sm text-muted">{name}</dt>
    <dd className="whitespace-pre-wrap break-words">{children}</dd>
  </div>
);

export const TextButton = (props) => (
  <button type="button" {...props} className="mr-4 font-semibold text-cloth underline underline-offset-2" />
);

const statusStyles = {
  approved: 'text-green-900',
  changes_requested: 'text-red-800',
  submitted: 'text-amber-900',
  draft: 'text-muted',
};
export const Status = ({ value }) => (
  <span className={`text-sm font-semibold whitespace-nowrap ${statusStyles[value]}`}>{statusNames[value]}</span>
);
