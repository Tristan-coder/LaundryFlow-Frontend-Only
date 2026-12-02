import { useCommand } from "../../../hooks/useCommand.js";
import {
  Button,
  ErrorText,
  Field,
  Modal,
} from "../../../components/ui/index.js";

export function CustomerModal({ customer, onClose, onSaved }) {
  const { commit, error } = useCommand();
  return (
    <Modal
      title={customer ? "Edit customer" : "New customer"}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          const updated = commit(
            "saveCustomer",
            { ...data, id: customer?.id },
            customer ? "Customer updated" : "Customer added",
          );
          if (!updated) return;
          onSaved?.(customer?.id ?? updated.customers[0].id);
          onClose();
        }}
      >
        <div className="fields">
          <Field label="Full name">
            <input
              name="name"
              required
              maxLength="90"
              defaultValue={customer?.name}
            />
          </Field>
          <Field label="Mobile number">
            <input
              name="phone"
              type="tel"
              required
              maxLength="24"
              placeholder="09XX XXX XXXX"
              defaultValue={customer?.phone}
            />
          </Field>
          <Field label="Address (optional)">
            <textarea
              name="address"
              rows="2"
              maxLength="200"
              defaultValue={customer?.address}
            />
          </Field>
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="form-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button tone="primary" type="submit">
            Save customer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
