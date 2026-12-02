/** A group of toggle buttons where one is pressed at a time. Runs in the browser. */

/** Marks pressed the buttons `isPressed` picks, and every other one not. */
export function pressOnly(
    buttons: Iterable<HTMLButtonElement>,
    isPressed: (button: HTMLButtonElement) => boolean,
): void {
    for (const button of buttons) {
        button.setAttribute('aria-pressed', String(isPressed(button)))
    }
}
