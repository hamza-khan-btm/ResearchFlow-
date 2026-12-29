import MilestonePath from '../../components/MilestonePath.jsx';
import { Section } from '../../components/ui.jsx';

export default function Overview({ project }) {
  return (
    <>
      <Section title="Way to the final report">
        <MilestonePath projectId={project.id} />
      </Section>
      <Section title="Description">
        <p className="max-w-prose whitespace-pre-wrap break-words">{project.description || 'No description yet.'}</p>
      </Section>
    </>
  );
}
