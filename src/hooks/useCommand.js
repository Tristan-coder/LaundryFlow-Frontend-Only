import { useState } from "react";
import { useDispatch } from "../app/providers/LaundryProvider.jsx";
import { ValidationError } from "../domain/validation.js";

// Successful commands return the current state; expected failures stay beside the form.
export function useCommand() {
  const dispatch = useDispatch();
  const [error, setError] = useState("");

  function commit(type, values, successMessage) {
    setError("");
    try {
      return dispatch(type, values, successMessage);
    } catch (failure) {
      setError(
        failure instanceof ValidationError
          ? failure.message
          : "Couldn’t save this change. Try again.",
      );
      return null;
    }
  }

  return { error, commit };
}
