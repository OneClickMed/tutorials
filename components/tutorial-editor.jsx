import { ROLE_TITLES } from '../lib/oneclickmed/tutorial-details.js';

function Field({ label, value = '', onChange, multiline = false, ...props }) {
  const Input = multiline ? 'textarea' : 'input';
  return (
    <label className="adm-form__field">
      <span className="adm-form__label">{label}{props.required && <span className="adm-req" aria-hidden="true"> *</span>}</span>
      <Input
        className={multiline ? 'adm-input adm-textarea' : 'adm-input'}
        value={value}
        onChange={onChange && ((event) => onChange(event.target.value))}
        {...props}
      />
    </label>
  );
}

function LinkFields({ title, links = [], onChange, handoff = false }) {
  function updateLink(index, changes) {
    onChange(links.map((link, current) => current === index ? { ...link, ...changes } : link));
  }

  return (
    <fieldset className="tutorial-editor-group">
      <legend>{title}</legend>
      {links.map((link, index) => (
        <div className="tutorial-editor-link" key={index}>
          <div className="tutorial-editor-grid">
            <Field label="Link title" value={link.title} required onChange={(title) => updateLink(index, { title })} />
            <Field label="Link address" value={link.href} required placeholder="/tutorials/… or #step-1"
              onChange={(href) => updateLink(index, { href })} />
            {handoff && (
              <>
                <label className="adm-form__field">
                  <span className="adm-form__label">Handoff role</span>
                  <select className="adm-input" value={link.role || ''} onChange={(event) => updateLink(index, { role: event.target.value })}>
                    <option value="">No role specified</option>
                    {Object.entries(ROLE_TITLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                  </select>
                </label>
                <Field label="Linked tutorial area" value={link.area} onChange={(area) => updateLink(index, { area })} />
              </>
            )}
          </div>
          <button type="button" className="adm-btn-secondary" onClick={() => onChange(links.filter((_, current) => current !== index))}>
            Remove link
          </button>
        </div>
      ))}
      <button type="button" className="adm-btn-secondary" onClick={() => onChange([...links, { title: '', href: '' }])}>
        Add link
      </button>
    </fieldset>
  );
}

export function TutorialRolesEditor({ roles, onChange }) {
  return (
    <fieldset className="adm-form__field adm-form__field--full">
      <legend className="adm-form__label">Applicable roles</legend>
      <div className="tutorial-editor-roles">
        {Object.entries(ROLE_TITLES).map(([role, label]) => (
          <label key={role}>
            <input type="checkbox" checked={roles.includes(role)}
              onChange={(event) => onChange(event.target.checked ? [...roles, role] : roles.filter((value) => value !== role))} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function TutorialEditor({ form, onChange }) {
  function updateStep(id, changes) {
    onChange({ steps: form.steps.map((step) => step.id === id ? { ...step, ...changes } : step) });
  }

  function addStep() {
    onChange({ steps: [...form.steps, { id: 'step-' + Array.from(crypto.getRandomValues(new Uint32Array(2)), (value) => value.toString(36)).join('-'), title: '', instructions: '' }] });
  }

  return (
    <div className="adm-form__field--full tutorial-editor">
      <fieldset className="tutorial-editor-group">
        <legend>Walkthrough</legend>
        {form.steps.length === 0 && <p>Add at least one walkthrough step.</p>}
        {form.steps.map((step, index) => {
          const update = (changes) => updateStep(step.id, changes);
          const screenshot = step.screenshot || {};
          const note = step.note || {};
          return (
            <fieldset key={step.id} className="tutorial-editor-group">
              <legend>Step {index + 1}</legend>
              <Field label="Step title" value={step.title} required onChange={(title) => update({ title })} />
              <Field label="Shared instructions" value={step.instructions} multiline required onChange={(instructions) => update({ instructions })} />
              <details className="tutorial-editor-options">
                <summary>Step options</summary>
                <Field label="Section anchor" value={'#' + step.id} readOnly />
                <Field label="Screenshot URL" value={screenshot.src} onChange={(src) => update({ screenshot: { ...screenshot, src } })} />
                <Field label="Screenshot alternative text" value={screenshot.alt} onChange={(alt) => update({ screenshot: { ...screenshot, alt } })} />
                <Field label="Screenshot caption" value={screenshot.caption} onChange={(caption) => update({ screenshot: { ...screenshot, caption } })} />
                {form.roles.map((role) => (
                  <Field key={role} label={(ROLE_TITLES[role] || role) + ' instructions'} value={step.roleInstructions?.[role]}
                    multiline onChange={(value) => update({ roleInstructions: { ...step.roleInstructions, [role]: value } })} />
                ))}
                <label className="adm-form__field">
                  <span className="adm-form__label">Callout type</span>
                  <select className="adm-input" value={note.type || 'note'} onChange={(event) => update({ note: { ...note, type: event.target.value } })}>
                    <option value="note">Note</option>
                    <option value="tip">Tip</option>
                    <option value="warning">Warning</option>
                  </select>
                </label>
                <Field label="Callout text" value={note.text} multiline onChange={(text) => update({ note: { ...note, text } })} />
                <LinkFields title="Contextual references" links={step.references} onChange={(references) => update({ references })} />
              </details>
              <button type="button" className="adm-btn-secondary" onClick={() => onChange({ steps: form.steps.filter((item) => item.id !== step.id) })}>
                Remove step {index + 1}
              </button>
            </fieldset>
          );
        })}
        <button type="button" className="adm-btn-secondary" onClick={addStep}>Add step</button>
      </fieldset>

      <Field label="Expected result" value={form.expectedResult} multiline onChange={(expectedResult) => onChange({ expectedResult })} />
      <details className="tutorial-editor-options">
        <summary>Optional page sections</summary>
        <Field label="Before you start" value={form.beforeYouStart} multiline onChange={(beforeYouStart) => onChange({ beforeYouStart })} />
        <LinkFields title="Prerequisites" links={form.prerequisites} onChange={(prerequisites) => onChange({ prerequisites })} />
        <LinkFields title="Troubleshooting" links={form.troubleshooting} onChange={(troubleshooting) => onChange({ troubleshooting })} />
        <LinkFields title="Next steps" links={form.nextSteps} handoff onChange={(nextSteps) => onChange({ nextSteps })} />
        <LinkFields title="Related tutorials" links={form.relatedTutorials} onChange={(relatedTutorials) => onChange({ relatedTutorials })} />
        <label className="adm-form__field">
          <span className="adm-form__label">Table of contents</span>
          <select className="adm-input" value={String(form.showTableOfContents)} onChange={(event) => {
            const value = event.target.value;
            onChange({ showTableOfContents: value === 'null' ? null : value === 'true' });
          }}>
            <option value="null">Automatic</option>
            <option value="true">Show</option>
            <option value="false">Hide</option>
          </select>
        </label>
        <label className="tutorial-editor-checkbox">
          <input type="checkbox" checked={form.feedbackEnabled} onChange={(event) => onChange({ feedbackEnabled: event.target.checked })} />
          Show tutorial feedback
        </label>
      </details>
    </div>
  );
}
