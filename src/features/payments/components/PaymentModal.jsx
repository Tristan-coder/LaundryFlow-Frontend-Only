import { useState } from "react";
import { newId } from "../../../domain/validation.js";
import { useCommand } from "../../../hooks/useCommand.js";
import { Wallet } from "lucide-react";
import {
  useLaundryState,
  useMoney,
} from "../../../app/providers/LaundryProvider.jsx";
import { balance, METHODS } from "../../../domain/readModels.js";
import {
  Button,
  ErrorText,
  Field,
  Modal,
} from "../../../components/ui/index.js";

export function PaymentModal({ order, onClose }) {
  const state = useLaundryState();
  const money = useMoney();
  const { commit, error } = useCommand();
  const bal = balance(state, order);
  const [requestId] = useState(() => newId("payment"));
  return (
    <Modal title={"Record payment · " + order.id} onClose={onClose}>
      <p className="muted">
        Outstanding: <strong>{money(bal)}</strong>. This records a demo payment
        only.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          if (
            commit(
              "pay",
              { ...fields, id: order.id, requestId },
              "Payment recorded",
            )
          )
            onClose();
        }}
      >
        <div className="fields">
          <Field label="Amount (₱)">
            <input
              required
              type="number"
              name="amount"
              min=".01"
              max={bal / 100}
              step=".01"
              defaultValue={(bal / 100).toFixed(2)}
            />
          </Field>
          <Field label="Payment method">
            <select name="method">
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="form-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button tone="primary" type="submit" icon={Wallet}>
            Record payment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
