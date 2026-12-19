// The old key may contain an unconfirmed location from the browser.
const key = "rww:confirmed-job-country";
let temporary: string | undefined;
export function confirmedCountry() {
  try {
    return temporary ?? localStorage.getItem(key) ?? "";
  } catch {
    return temporary ?? "";
  }
}
export function subscribe(fn: () => void) {
  const changed = (event: StorageEvent) => {
    if (event.key === key || event.key === null) fn();
  };
  window.addEventListener(key, fn);
  window.addEventListener("storage", changed);
  return () => {
    window.removeEventListener(key, fn);
    window.removeEventListener("storage", changed);
  };
}
export function setCountry(value: string) {
  try {
    localStorage.setItem(key, value);
    temporary = undefined;
  } catch {
    temporary = value;
  }
  window.dispatchEvent(new Event(key));
}
