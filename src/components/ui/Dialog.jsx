import { ErrorText } from "./Fields.jsx";
import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "./Actions.jsx";
export function Modal({ title, children, onClose }) {
  const ref = useRef();
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-inner">
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <Button
            icon={X}
            aria-label="Close dialog"
            tone="ghost"
            onClick={onClose}
          />
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
export function Confirm({
  title,
  description,
  label = "Confirm",
  tone = "danger",
  onConfirm,
  onClose,
}) {
  const [error, setError] = useState("");
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted">{description}</p>
      <ErrorText>{error}</ErrorText>
      <div className="form-actions">
        <Button onClick={onClose}>Go back</Button>
        <Button
          tone={tone}
          onClick={() => {
            try {
              onConfirm();
              onClose();
            } catch (e) {
              setError(e.message);
            }
          }}
        >
          {label}
        </Button>
      </div>
    </Modal>
  );
}
