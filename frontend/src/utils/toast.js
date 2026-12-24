import { createContext, useContext } from 'react';

export const ToastContext = createContext(null);

const noop = () => {};

export function useToast() {
  return useContext(ToastContext) || { success: noop, error: noop, info: noop };
}
