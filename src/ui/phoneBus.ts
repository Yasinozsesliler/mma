// Oyunun herhangi bir yerinden telefonu belirli bir uygulamada açma isteği (ör. "Ev bak" → telefonda Emlak).
// Telefon açıksa o uygulamaya geçer; kapalıysa kariyer ekranı telefonu o uygulamayla açar.
import { useEffect, useRef } from 'react';

type Listener = (view: string) => void;
const listeners = new Set<Listener>();
let waiting: string | null = null;

export function openPhoneAt(view: string) {
  waiting = view;
  listeners.forEach((l) => l(view));
}

/** Bekleyen isteği alır ve siler (ekran yeni açıldıysa kaçırdığı isteği yakalar). */
export function takePhoneRequest(): string | null {
  const v = waiting;
  waiting = null;
  return v;
}

export function usePhoneRequest(cb: Listener, enabled = true) {
  const ref = useRef(cb);
  useEffect(() => {
    ref.current = cb;
  });
  useEffect(() => {
    if (!enabled) return;
    const l: Listener = (v) => {
      waiting = null;
      ref.current(v);
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, [enabled]);
}
