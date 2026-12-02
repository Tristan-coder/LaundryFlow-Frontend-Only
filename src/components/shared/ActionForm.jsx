import { useCommand } from "../../hooks/useCommand.js";
import { Save } from "lucide-react";
import { Button, ErrorText } from "../ui/index.js";
export function ActionForm({
  type,
  id,
  success,
  button = "Save changes",
  onClose,
  readForm = (form) => Object.fromEntries(form),
  children,
}) {
  const { commit, error } = useCommand();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fields = readForm(new FormData(e.currentTarget));
        if (commit(type, { ...fields, id }, success)) onClose?.();
      }}
    >
      <div className="fields">{children}</div>
      <ErrorText>{error}</ErrorText>
      <div className="form-actions">
        {onClose && <Button onClick={onClose}>Cancel</Button>}
        <Button tone="primary" icon={Save} type="submit">
          {button}
        </Button>
      </div>
    </form>
  );
}
