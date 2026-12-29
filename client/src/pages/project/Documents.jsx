import { useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { Icon } from '../../components/art.jsx';
import { FeedbackList, ReviewForm } from '../../components/Review.jsx';
import { Button, Empty, ErrorNote, Field, Dialog, linkClass, Loaded, Section, Status } from '../../components/ui.jsx';
import { documentTypeNames, formatMoment, formatSize } from '../../format.js';
import { useAction, useLoad } from '../../hooks.js';

export default function Documents({ project }) {
  const { role } = useAuth().user;
  const base = `/projects/${project.id}/documents`;
  const documents = useLoad(base);
  const [uploading, setUploading] = useState(null);
  const active = project.status === 'active';
  const student = role === 'student' && active;
  return (
    <Section title="Documents" actions={student && <Button icon="upload" onClick={() => setUploading({})}>Upload document</Button>}>
      <Loaded from={documents}>
        {(rows) =>
          rows.length ? (
            <ul className="stagger divide-y divide-line">
              {rows.map((document) => (
                <li key={document.id} className="py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-foam text-sea"><Icon name="file" /></span>
                      <h3 className="min-w-0 text-lg font-semibold break-words">
                        {document.title} <span className="block text-sm font-normal text-muted">{documentTypeNames[document.type]}</span>
                      </h3>
                    </div>
                    {student && <Button kind="secondary" icon="upload" onClick={() => setUploading(document)}>Upload new version</Button>}
                  </div>
                  <ol className="mt-3 space-y-5">
                    {document.versions.map((version, index) => (
                      <Version
                        key={version.id}
                        version={version}
                        latest={index === 0}
                        path={`${base}/versions/${version.id}`}
                        canReview={role === 'supervisor' && active}
                        reload={documents.reload}
                      />
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No documents yet. The student uploads the proposal, methodology and report here.</Empty>
          )
        }
      </Loaded>
      {uploading && (
        <UploadForm
          document={uploading}
          base={base}
          close={(changed) => {
            setUploading(null);
            if (changed === true) documents.reload();
          }}
        />
      )}
    </Section>
  );
}

function Version({ version, latest, path, canReview, reload }) {
  const replaced = !latest && version.status === 'submitted';
  return (
    <li>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
        <p className="min-w-0 break-words">
          Version {version.version}:{' '}
          <a href={`/api${path}/file`} download className={linkClass}>{version.original_name}</a>
        </p>
        {replaced ? <span className="text-sm text-muted">Replaced by a newer version</span> : <Status value={version.status} />}
      </div>
      <p className="text-sm text-muted">{version.uploaded_by}, {formatMoment(version.created_at)}, {formatSize(version.size)}</p>
      <FeedbackList feedback={version.feedback} />
      {canReview && latest && version.status === 'submitted' && <ReviewForm path={`${path}/review`} onDone={reload} />}
    </li>
  );
}

function UploadForm({ document, base, close }) {
  const action = useAction(async (form) => {
    await api('POST', document.id ? `${base}/${document.id}/versions` : base, new FormData(form));
    close(true);
  });
  return (
    <Dialog title={document.id ? `New version of ${document.title}` : 'Upload document'} onClose={close}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          action.run(event.currentTarget);
        }}
      >
        {!document.id && (
          <>
            <Field label="Title" name="title" required maxLength={200} error={action.fields.title} />
            <Field label="Type" as="select" name="type" error={action.fields.type}>
              {Object.entries(documentTypeNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </Field>
          </>
        )}
        <Field label="File" name="file" type="file" required accept=".pdf,.docx" hint="PDF or DOCX, up to 10 MB." error={action.fields.file} />
        {!action.fields.file && <ErrorNote error={action.error} />}
        <div className="flex gap-3">
          <Button type="submit" busy={action.busy}>Upload</Button>
          <Button kind="secondary" onClick={close}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}
