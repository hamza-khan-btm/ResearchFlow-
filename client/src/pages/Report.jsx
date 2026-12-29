import { Icon } from '../components/art.jsx';
import ProgressTable from '../components/ProgressTable.jsx';
import { buttonClass, Loaded, PageTitle } from '../components/ui.jsx';
import { useLoad } from '../hooks.js';

export default function Report() {
  const report = useLoad('/reports/projects');
  return (
    <>
      <PageTitle actions={<a href="/api/reports/projects?format=csv" download className={buttonClass('secondary')}><Icon name="download" className="size-4" />Download CSV</a>}>
        Project report
      </PageTitle>
      <Loaded from={report}>
        {(projects) => <ProgressTable caption="Project report" projects={projects} empty="No projects to report on yet." />}
      </Loaded>
    </>
  );
}
