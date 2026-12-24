import type { Labels } from '../../markup.ts'
import { CLASS, ICON, ID, labelled } from '../../markup.ts'

/**
 * Modal `<dialog>` driven by invoker commands: the triggers open it, the close
 * button and a click outside (`closedby="any"`) close it. Escape, focus trap and
 * focus return are the browser's.
 */
function lightbox(labels: Labels): HTMLDialogElement {
    // Looked up each time: View Transitions swap <body>.
    const existing = document.getElementById(ID.lightbox)
    if (existing instanceof HTMLDialogElement) {
        return existing
    }

    const dialog = document.createElement('dialog')
    dialog.id = ID.lightbox
    dialog.className = CLASS.lightbox
    dialog.setAttribute('closedby', 'any')
    dialog.setAttribute('aria-label', labels.lightbox)

    const close = document.createElement('button')
    close.type = 'button'
    close.className = CLASS.lightboxClose
    close.setAttribute('commandfor', ID.lightbox)
    close.setAttribute('command', 'close')
    close.setAttribute('aria-label', labels.lightboxClose)
    close.innerHTML = ICON.close

    const preview = document.createElement('img')
    preview.className = CLASS.lightboxImage
    preview.alt = ''
    dialog.append(close, preview)

    // Fires before the dialog opens: show the image of the trigger that invoked it.
    dialog.addEventListener('command', (e) => {
        const { command, source } = e as CommandEvent
        const img = source?.querySelector('img')
        if (command !== 'show-modal' || !img) {
            return
        }

        preview.src = img.currentSrc || img.src
        preview.alt = img.alt
    })

    document.body.appendChild(dialog)
    return dialog
}

/** Wraps each image in a button. Opt out with `data-no-lightbox`. Linked images
 *  are skipped: a click on `[![alt](src)](href)` must follow the link. */
function wrapImages(root: ParentNode, labels: Labels): void {
    const images = [...root.querySelectorAll<HTMLImageElement>('img')].filter((img) => {
        return !img.hasAttribute('data-no-lightbox') && !img.closest(`a, .${CLASS.lightboxTrigger}`)
    })

    for (const img of images) {
        const trigger = document.createElement('button')
        trigger.type = 'button'
        trigger.className = CLASS.lightboxTrigger
        trigger.setAttribute('aria-label', labelled(labels.lightboxOpen, img.alt))

        // A <source> only applies to an <img> right inside its <picture>: wrap the whole.
        const picture = img.parentElement?.tagName === 'PICTURE' ? img.parentElement : null
        const wrapped = picture ?? img
        wrapped.replaceWith(trigger)
        trigger.appendChild(wrapped)
    }
}

/**
 * Makes the buttons around the images open the lightbox: those the build wrote
 * and, with `wrap`, one around each image that has none. Without invoker
 * commands a button could not open anything: images are left as they are.
 */
export function addImageLightbox(root: ParentNode, labels: Labels, wrap: boolean): void {
    const isSupported = 'command' in HTMLButtonElement.prototype
    if (isSupported && wrap) {
        wrapImages(root, labels)
    }

    const triggers = root.querySelectorAll<HTMLButtonElement>(`.${CLASS.lightboxTrigger}:not([commandfor])`)
    if (!isSupported) {
        triggers.forEach((trigger) => {
            trigger.disabled = true
        })
        return
    }
    if (triggers.length === 0) {
        return
    }

    lightbox(labels)
    triggers.forEach((trigger) => {
        trigger.setAttribute('commandfor', ID.lightbox)
        trigger.setAttribute('command', 'show-modal')
    })
}
