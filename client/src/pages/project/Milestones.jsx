import { Field } from '../../components/ui.jsx';
import WorkItems from '../../components/WorkItems.jsx';
import { formatDay, today } from '../../format.js';

export default function Milestones({ project }) {
  return (
    <WorkItems
      project={project}
      path="milestones"
      title="Milestones"
      noun="milestone"
      empty="No milestones yet. The student adds them with a due date and submits each one when it is reached."
      fields={(item, errors) => (
        <>
          <Field label="Title" name="title" required maxLength={200} defaultValue={item.title} error={errors.title} />
          <Field label="Description" as="textarea" rows={3} name="description" maxLength={2000} defaultValue={item.description} error={errors.description} />
          <Field label="Due date" name="due_date" type="date" required defaultValue={item.due_date} error={errors.due_date} />
        </>
      )}
    >
      {(item) => (
        <>
          <h3 className="font-semibold">{item.title}</h3>
          <p className="text-sm text-muted">
            Due {formatDay(item.due_date)}
            {item.status !== 'approved' && item.due_date < today() && <strong className="text-coral-dark"> (overdue)</strong>}
          </p>
          {item.description && <p className="mt-1 whitespace-pre-wrap">{item.description}</p>}
        </>
      )}
    </WorkItems>
  );
}
