import { useEffect, useId, useRef } from 'react';
import { statusIcons, statusNames } from '../format.js';
import { Boat, Icon, Wave } from './art.jsx';

const buttonStyles = {
  primary: 'bg-sea text-white hover:bg-deep hover:shadow-lift',
  secondary: 'border border-line bg-white text-ink hover:border-lagoon hover:shadow-lift',
  danger: 'border border-coral bg-white text-coral-dark hover:bg-coral/10 hover:shadow-lift',
};

export const buttonClass = (kind = 'primary') =>
  `ripple relative inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition duration-200 not-disabled:hover:-translate-y-0.5 not-disabled:active:translate-y-0 not-disabled:active:scale-97 disabled:opacity-60 ${buttonStyles[kind]}`;

export function Button({ kind, busy, busyLabel = 'Please wait…', icon, wide, children, ...props }) {
  return (
    <button type="button" {...props} disabled={busy || props.disabled} className={`${buttonClass(kind)} ${wide ? 'w-full' : ''}`}>
      {icon && <Icon name={icon} className="size-4" />}
      {busy ? busyLabel : children}
    </button>
  );
}

const inputClass =
  'mt-1.5 block min-h-11 w-full rounded-xl border border-[#7f9a9e] bg-white px-3.5 py-2.5 text-base transition duration-200 hover:border-lagoon focus:border-lagoon focus:ring-4 focus:ring-lagoon/20 focus:outline-none aria-invalid:border-coral-dark aria-invalid:bg-[#fff4f0] aria-invalid:ring-coral/25 file:mr-3 file:rounded-lg file:border-0 file:bg-foam file:px-3 file:py-1 file:font-semibold file:text-sea';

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
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-coral-dark' : 'text-muted'}`}>{error || hint}</p>
      )}
    </div>
  );
}

export function ErrorNote({ error, retry }) {
  if (!error) return null;
  return (
    <div role="alert" className="animate-rise rounded-xl bg-[#ffe9e2] px-4 py-3 text-sm text-[#8a2710]">
      <p>{error.message}</p>
      {retry && <button type="button" onClick={retry} className="mt-1 font-semibold underline">Try again</button>}
    </div>
  );
}

export const Loading = () => (
  <div role="status" className="space-y-3 py-4">
    <span className="sr-only">Loading…</span>
    <div className="skeleton h-5 w-2/3 rounded-lg" />
    <div className="skeleton h-5 w-full rounded-lg" />
    <div className="skeleton h-5 w-1/2 rounded-lg" />
  </div>
);

export const Empty = ({ children }) => (
  <div className="flex items-center gap-4 py-5">
    <span className="relative flex size-16 shrink-0 justify-center overflow-hidden rounded-full bg-lagoon/30 pt-3">
      <Boat className="h-8 animate-bob" />
      <Wave className="bottom-0 h-6 w-[400%] text-lagoon" seconds={14} />
    </span>
    <p className="min-w-0 text-muted">{children}</p>
  </div>
);

// Shows loading and error states until the data of useLoad is there.
export function Loaded({ from, children }) {
  if (from.error) return <ErrorNote error={from.error} retry={from.reload} />;
  if (!from.data) return <Loading />;
  return children(from.data);
}

export function PageTitle({ children, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 text-3xl font-bold break-words md:text-4xl">{children}</h1>
      {actions}
    </div>
  );
}

export function Section({ title, actions, children }) {
  return (
    <section className="surface mb-6 rounded-3xl bg-white p-5 shadow-panel md:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{title}</h2>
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
      className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-3xl bg-white text-ink shadow-2xl backdrop:bg-deep/60"
    >
      {/* The inner part scrolls, so the scrollbar stays inside the round corners. */}
      <div className="max-h-[92dvh] overflow-y-auto p-6 [scrollbar-width:thin] md:p-8">
        <h2 id={titleId} className="mb-5 text-2xl font-bold">{title}</h2>
        {children}
      </div>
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
    <div className="overflow-x-auto rounded-3xl bg-white px-5 py-2 shadow-panel md:px-7 md:py-4 in-[section]:rounded-none! in-[section]:p-0! in-[section]:shadow-none!">
      <table role="table" className="stack w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr role="row" className="border-b border-line text-muted">
            {columns.map(([heading]) => <th key={heading} scope="col" className="py-3 pr-5 font-semibold">{heading}</th>)}
          </tr>
        </thead>
        <tbody className="stagger">
          {rows.map((row) => (
            <tr role="row" key={row.id} className="border-b border-line align-middle transition-colors last:border-0 hover:bg-mist">
              {columns.map(([heading, cell]) => <td role="cell" key={heading} data-label={heading} className="py-3.5 pr-5"><div className="min-w-0 break-words">{cell(row)}</div></td>)}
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

export const TextButton = ({ icon, children, ...props }) => (
  <button type="button" {...props} className="mr-2 -ml-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-sea transition duration-200 hover:bg-foam active:scale-95 disabled:opacity-60">
    {icon && <Icon name={icon} className="size-4" />}
    {children}
  </button>
);

export const linkClass =
  'font-semibold text-sea underline decoration-lagoon/40 decoration-2 underline-offset-4 transition-colors hover:text-lagoon hover:decoration-coral';

const statusStyles = {
  approved: 'text-[#0b6b4f]',
  changes_requested: 'text-coral-dark',
  submitted: 'text-sea',
  draft: 'text-muted',
};
export const Status = ({ value }) => (
  <span className={`inline-flex items-center gap-1.5 self-start text-sm font-semibold whitespace-nowrap ${statusStyles[value]}`}>
    <Icon key={value} name={statusIcons[value]} className="pop size-4" />
    {statusNames[value]}
  </span>
);
