/** The page keeps the menus and the windows of the browser closed: the context menu, the developer tools, the source, save, print and open.
 *  This is only politeness, not protection: the menu of the browser itself opens all of them, and a page cannot change that.
 *  `code` and not `key`: the shortcuts are the same on each keyboard layout. The search in the page stays, readers need it */
const TOOLS = new Set(['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyE', 'KeyM']), WINDOWS = new Set(['KeyU', 'KeyS', 'KeyP', 'KeyO']);

export function quiet(): void {
  addEventListener('keydown', (e) => {
    const main = e.ctrlKey || e.metaKey, tools = e.code === 'F12' || (main && (e.shiftKey || (e.metaKey && e.altKey)) && TOOLS.has(e.code)), windows = main && WINDOWS.has(e.code);
    if (tools || windows) { e.preventDefault(); e.stopPropagation(); }
  }, { capture: true });
  // On a touch screen a long press on a text selects it. Without this event the reader could not copy the address
  addEventListener('contextmenu', (e) => { const finger = (e as PointerEvent).pointerType === 'touch' || (e as PointerEvent).pointerType === 'pen'; if (!finger || !(e.target as Element).closest?.('.say > *, .plate, .sheet, .reading > *')) e.preventDefault(); }, { capture: true });
}
