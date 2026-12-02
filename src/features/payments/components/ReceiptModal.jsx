import { Receipt } from "lucide-react";
import {
  useLaundryState,
  useMoney,
} from "../../../app/providers/LaundryProvider.jsx";
import { displayDate, lookup } from "../../../domain/readModels.js";
import { Button, Modal } from "../../../components/ui/index.js";

export function ReceiptModal({ payment, onClose }) {
  const state = useLaundryState(),
    money = useMoney(),
    o = lookup(state.orders, payment.orderId),
    c = lookup(state.customers, o?.customerId);
  return (
    <Modal title="Payment receipt" onClose={onClose}>
      <div className="receipt">
        <h3>{state.settings.business}</h3>
        <p>Demo receipt • Not a tax document</p>
        <dl className="breakdown">
          <div>
            <dt>Reference</dt>
            <dd>{payment.id.slice(0, 18)}</dd>
          </div>
          <div>
            <dt>Order</dt>
            <dd>{o?.id}</dd>
          </div>
          <div>
            <dt>Customer</dt>
            <dd>{c?.name}</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{displayDate(payment.day)}</dd>
          </div>
          <div>
            <dt>Method</dt>
            <dd>{payment.method}</dd>
          </div>
          <div className="total">
            <dt>Amount paid</dt>
            <dd>{money(payment.amount)}</dd>
          </div>
        </dl>
      </div>
      <div className="form-actions">
        <Button tone="primary" icon={Receipt} onClick={() => window.print()}>
          Print receipt
        </Button>
      </div>
    </Modal>
  );
}
