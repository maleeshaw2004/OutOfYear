import { createContext, useContext } from "react";
import { useManagerStore } from "../hooks/useManagerStore";

const Context = createContext(null);
export function ManagerDataProvider({ children }) {
  const store = useManagerStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export function useManagerData() { return useContext(Context); }
