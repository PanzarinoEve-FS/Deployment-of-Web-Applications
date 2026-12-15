/**
 * Asks "Are you sure?" before something that can't be undone, like a delete.
 * Resolves to true when OK is pressed.
 *
 * React Native's Alert does nothing on the web, so the browser's own confirm box is used,
 * like the CRUD app's window.confirm.
 */
export function confirmDelete(_title: string, message: string): Promise<boolean> {
  return Promise.resolve(window.confirm(message));
}
