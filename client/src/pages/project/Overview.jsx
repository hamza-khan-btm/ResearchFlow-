import { Section } from '../../components/ui.jsx';

export default function Overview({ project }) {
  return (
    <Section title="Description">
      <p className="max-w-prose whitespace-pre-wrap break-words">{project.description || 'No description yet.'}</p>
    </Section>
  );
}
