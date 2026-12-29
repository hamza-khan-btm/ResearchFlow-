import { Field } from '../../components/ui.jsx';
import WorkItems from '../../components/WorkItems.jsx';

export default function Objectives({ project }) {
  return (
    <WorkItems
      project={project}
      path="objectives"
      title="Objectives"
      noun="objective"
      empty="No objectives yet. The student adds them, then submits each one to the supervisor."
      fields={(item, errors) => (
        <Field label="Objective" as="textarea" rows={4} name="text" required maxLength={1000} defaultValue={item.text} error={errors.text} />
      )}
    >
      {(item) => <p className="whitespace-pre-wrap">{item.text}</p>}
    </WorkItems>
  );
}
