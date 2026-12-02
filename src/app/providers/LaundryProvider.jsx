import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { transact } from "../dispatch.js";
import { peso } from "../../domain/readModels.js";
import {
  createBrowserRepository,
  readDemoRole,
  writeDemoRole,
} from "../../services/storage/browserStorage.js";

const StateContext = createContext(null);
const ActionContext = createContext(null);
const RoleContext = createContext("Admin");
const RoleActionContext = createContext(null);
const MoneyContext = createContext(peso);
const FeedbackContext = createContext(null);

export const useLaundryState = () => useContext(StateContext);
export const useDispatch = () => useContext(ActionContext);
export const useRole = () => useContext(RoleContext);
export const useChangeRole = () => useContext(RoleActionContext);
export const useMoney = () => useContext(MoneyContext);
export const useFeedback = () => useContext(FeedbackContext);

export function LaundryProvider({ children }) {
  const [repository] = useState(createBrowserRepository);
  const [result, setResult] = useState(() => repository.load());
  const current = useRef(result.state);
  const [role, setRole] = useState(readDemoRole);
  const [notice, setNotice] = useState("");
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);
  const notify = useCallback((message) => {
    setNotice(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3300);
  }, []);

  const changeRole = useCallback(
    (nextRole) => {
      setRole(nextRole);
      writeDemoRole(nextRole);
      notify("Switched to " + nextRole + " demo view");
    },
    [notify],
  );

  const dispatch = useCallback(
    (type, data, message = "Saved successfully") => {
      const state = transact(current.current, { type, data }, role);
      if (state === current.current) return state;
      // Keep consecutive edits in one event based on the latest committed state.
      current.current = state;
      const saved = repository.save(state);
      setResult({
        state,
        warning: saved
          ? ""
          : "Browser storage is unavailable. Changes will be lost on reload.",
      });
      notify(message);
      return state;
    },
    [repository, role, notify],
  );

  const currency = result.state.settings.currencyDisplay;
  const money = useCallback(
    (value, showDecimals = true) => peso(value, showDecimals, currency),
    [currency],
  );

  return (
    <StateContext.Provider value={result.state}>
      <ActionContext.Provider value={dispatch}>
        <RoleContext.Provider value={role}>
          <RoleActionContext.Provider value={changeRole}>
            <MoneyContext.Provider value={money}>
              <FeedbackContext.Provider
                value={{ warning: result.warning, notice }}
              >
                {children}
              </FeedbackContext.Provider>
            </MoneyContext.Provider>
          </RoleActionContext.Provider>
        </RoleContext.Provider>
      </ActionContext.Provider>
    </StateContext.Provider>
  );
}
