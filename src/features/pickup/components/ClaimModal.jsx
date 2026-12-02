import {
  useDispatch,
  useLaundryState,
  useMoney,
} from "../../../app/providers/LaundryProvider.jsx";
import { balance } from "../../../domain/readModels.js";
import { Confirm } from "../../../components/ui/index.js";

export function ClaimModal({ order, onClose }) {
  const state = useLaundryState(),
    dispatch = useDispatch(),
    money = useMoney(),
    bal = balance(state, order);
  return (
    <Confirm
      title={"Mark " + order.id + " as claimed?"}
      description={
        bal
          ? "There is still " +
            money(bal) +
            " outstanding. Continue only if you intend to release the laundry before full payment."
          : "Record collection today and close this order."
      }
      label="Mark as claimed"
      tone="primary"
      onClose={onClose}
      onConfirm={() =>
        dispatch(
          "claim",
          { id: order.id, confirmed: true },
          "Order marked as claimed",
        )
      }
    />
  );
}
