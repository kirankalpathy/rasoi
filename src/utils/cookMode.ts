export const COOK_MODE_HTML_CLASS = 'rasoi-cook-mode';
export const COOK_MODE_EVENT = 'rasoi:cookmode';

export function setCookModeActive(active: boolean): void {
  const root = document.documentElement;
  if (active) root.classList.add(COOK_MODE_HTML_CLASS);
  else root.classList.remove(COOK_MODE_HTML_CLASS);
  window.dispatchEvent(new Event(COOK_MODE_EVENT));
}
