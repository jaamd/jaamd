import type { Labels } from '../../markup.ts'
import { CLASS, ICON, ID } from '../../markup.ts'

const RESET_MS = 2000

/** Adds a copy button to each code block that has none. */
export function addCopyButtons(root: ParentNode, labels: Labels): void {
    root.querySelectorAll<HTMLElement>('pre').forEach((pre) => {
        if (pre.querySelector(`.${CLASS.copyButton}`)) {
            return
        }
        // Expressive Code's frames have a button of their own.
        if (!pre.querySelector('code') || pre.closest('.expressive-code')) {
            return
        }

        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = CLASS.copyButton
        btn.title = labels.copy
        btn.setAttribute('aria-label', labels.copy)
        // Both icons: `data-copied` picks one in CSS.
        btn.innerHTML = ICON.copy + ICON.copied

        let reset: ReturnType<typeof setTimeout> | undefined
        btn.addEventListener('click', async () => {
            const copied = await copyCode(pre)
            btn.dataset.copied = copied ? 'true' : 'manual'
            announce(copied ? labels.copied : labels.copySelected)

            // Restart on every click.
            clearTimeout(reset)
            reset = setTimeout(() => {
                delete btn.dataset.copied
            }, RESET_MS)
        })

        pre.appendChild(btn)
    })
}

/** Copies the code of a block, or selects it where there is no clipboard:
 *  non-secure context, denied, blocked. Returns whether it was copied. */
async function copyCode(pre: HTMLElement): Promise<boolean> {
    const code = pre.querySelector('code') ?? pre
    try {
        await navigator.clipboard.writeText(code.textContent)
        return true
    } catch {
        getSelection()?.selectAllChildren(code)
        return false
    }
}

/** One polite live region. Looked up each time: View Transitions swap <body>. */
function announce(message: string): void {
    let live = document.getElementById(ID.live)
    if (!live) {
        live = document.createElement('div')
        live.id = ID.live
        live.className = CLASS.live
        live.setAttribute('role', 'status')
        document.body.appendChild(live)
    }
    // Cleared first, so the same message is announced again.
    live.textContent = ''
    requestAnimationFrame(() => {
        live.textContent = message
    })
}
