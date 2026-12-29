import { useState } from 'react';
import { useAuth } from '../../auth.jsx';
import { Button, Empty, Field, Loaded, Part, Section, TextButton } from '../../components/ui.jsx';
import { DeleteItem, ItemForm } from '../../components/WorkItems.jsx';
import { formatDay, today } from '../../format.js';
import { useLoad } from '../../hooks.js';

export default function Experiments({ project }) {
  const { user } = useAuth();
  const base = `/projects/${project.id}/experiments`;
  const experiments = useLoad(base);
  const [open, setOpen] = useState(null);
  const student = user.role === 'student' && project.status === 'active';
  const close = (changed) => {
    setOpen(null);
    if (changed === true) experiments.reload();
  };
  return (
    <Section title="Experiments" actions={student && <Button icon="plus" onClick={() => setOpen({ edit: {} })}>Add experiment</Button>}>
      <Loaded from={experiments}>
        {(rows) =>
          rows.length ? (
            <ul className="stagger divide-y divide-line">
              {rows.map((experiment) => (
                <li key={experiment.id} className="py-4">
                  <h3 className="font-semibold break-words">{experiment.title}</h3>
                  <p className="text-sm text-muted">{formatDay(experiment.performed_on)}, {experiment.author}</p>
                  <dl className="mt-2 max-w-prose space-y-2">
                    <Part name="Method">{experiment.method}</Part>
                    <Part name="Result">{experiment.result || 'None recorded'}</Part>
                    <Part name="Conclusion">{experiment.conclusion || 'None recorded'}</Part>
                  </dl>
                  {student && experiment.author_id === user.id && (
                    <p className="mt-3 text-sm">
                      <TextButton icon="pencil" onClick={() => setOpen({ edit: experiment })}>Edit</TextButton>
                      <TextButton icon="trash" onClick={() => setOpen({ remove: experiment })}>Delete</TextButton>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No experiments yet. Students record what they tried and what came out.</Empty>
          )
        }
      </Loaded>
      {open?.edit && <ItemForm item={open.edit} noun="experiment" base={base} fields={fields} close={close} />}
      {open?.remove && <DeleteItem item={open.remove} noun="experiment" base={base} close={close} />}
    </Section>
  );
}

const fields = (item, errors) => (
  <>
    <Field label="Title" name="title" required maxLength={200} defaultValue={item.title} error={errors.title} />
    <Field label="Date" name="performed_on" type="date" required max={today()} defaultValue={item.performed_on ?? today()} error={errors.performed_on} />
    <Field label="Method" as="textarea" rows={4} name="method" required maxLength={5000} defaultValue={item.method} hint="What was tried, with which data and settings." error={errors.method} />
    <Field label="Result" as="textarea" rows={3} name="result" maxLength={5000} defaultValue={item.result} error={errors.result} />
    <Field label="Conclusion" as="textarea" rows={2} name="conclusion" maxLength={2000} defaultValue={item.conclusion} error={errors.conclusion} />
  </>
);
