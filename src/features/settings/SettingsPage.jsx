import { useState } from "react";
import { RotateCcw, ShieldCheck } from "lucide-react";
import {
  useDispatch,
  useLaundryState,
} from "../../app/providers/LaundryProvider.jsx";
import {
  Button,
  Confirm,
  Field,
  Page,
  Panel,
} from "../../components/ui/index.js";
import { ActionForm } from "../../components/shared/ActionForm.jsx";
export default function SettingsPage() {
  const state = useLaundryState(),
    dispatch = useDispatch(),
    [reset, setReset] = useState(false),
    [formKey, setFormKey] = useState(0),
    s = state.settings;
  return (
    <Page
      label="SYSTEM"
      title="Settings"
      subtitle="Configure your workspace and reset the local demonstration."
    >
      <div className="form-grid">
        <Panel title="Business preferences">
          <div className="padded">
            <ActionForm
              key={formKey}
              type="saveSettings"
              success="Settings saved"
            >
              <Field label="Business name">
                <input
                  name="business"
                  required
                  maxLength="70"
                  defaultValue={s.business}
                />
              </Field>
              <Field label="Contact number">
                <input name="contact" type="tel" defaultValue={s.contact} />
              </Field>
              <Field label="Business address">
                <textarea name="address" rows="2" defaultValue={s.address} />
              </Field>
              <div className="field-grid">
                <Field label="Opens">
                  <input
                    required
                    type="time"
                    name="opens"
                    defaultValue={s.opens}
                  />
                </Field>
                <Field label="Closes">
                  <input
                    required
                    type="time"
                    name="closes"
                    defaultValue={s.closes}
                  />
                </Field>
              </div>
              <div className="field-grid">
                <Field label="Express fee (₱)">
                  <input
                    required
                    name="express"
                    type="number"
                    min="0"
                    step=".01"
                    defaultValue={s.express / 100}
                  />
                </Field>
                <Field label="Currency display">
                  <select
                    name="currencyDisplay"
                    defaultValue={s.currencyDisplay}
                  >
                    <option value="symbol">₱ symbol</option>
                    <option value="code">PHP code</option>
                  </select>
                </Field>
              </div>
              <Field label="Default service">
                <select name="defaultService" defaultValue={s.defaultService}>
                  <option value="">No default</option>
                  {state.services
                    .filter((s) => s.available)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </Field>
            </ActionForm>
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Frontend simulation">
            <div className="padded muted">
              <ShieldCheck size={22} />
              <p>
                Demo roles change what you see, but are not secure
                authentication. Data is saved in this browser, not shared across
                devices.
              </p>
            </div>
          </Panel>
          <Panel title="Reset demo data">
            <div className="padded">
              <p className="muted">
                Replace this browser’s records with the original sample data.
              </p>
              <Button
                tone="danger"
                icon={RotateCcw}
                onClick={() => setReset(true)}
              >
                Reset demo data
              </Button>
            </div>
          </Panel>
        </div>
      </div>
      {reset && (
        <Confirm
          title="Reset all demo records?"
          description="Your orders, customers and settings in this browser will be replaced with the sample records. This cannot be undone."
          label="Reset demo data"
          onClose={() => setReset(false)}
          onConfirm={() => {
            dispatch("reset", {}, "Sample records restored");
            setFormKey((x) => x + 1);
          }}
        />
      )}
    </Page>
  );
}
