import { CLASS } from '../../markup.ts'

const GROUP = `.${CLASS.codeTabs}[data-tabs-init]`
const BUTTON = `.${CLASS.codeTabButton}`
const PANEL = `.${CLASS.codeTabPanel}`

const buttonsOf = (group: Element): HTMLButtonElement[] => {
    return Array.from(group.querySelectorAll<HTMLButtonElement>(BUTTON))
}

/** `aria-selected`, the roving `tabindex` and the panel's `data-active` always
 *  change together (WAI-ARIA tabs pattern). */
function select(group: Element, index: number, moveFocus: boolean): void {
    const buttons = buttonsOf(group)

    buttons.forEach((btn, i) => {
        const selected = i === index
        btn.setAttribute('aria-selected', String(selected))
        btn.tabIndex = selected ? 0 : -1
    })

    group.querySelectorAll<HTMLElement>(PANEL).forEach((panel) => {
        panel.toggleAttribute('data-active', panel.dataset.tabIndex === String(index))
    })

    if (moveFocus) {
        buttons[index]?.focus()
    }
}

/** Opens the tab with the same label in every group with the same `data-sync`. */
function selectInSynced(group: HTMLElement, label: string | null): void {
    document.querySelectorAll<HTMLElement>(GROUP).forEach((other) => {
        if (other === group || other.dataset.sync !== group.dataset.sync) {
            return
        }

        const index = buttonsOf(other).findIndex((btn) => {
            return btn.textContent === label
        })
        // A group without that tab stays as it is.
        if (index !== -1) {
            select(other, index, false)
        }
    })
}

/** What the reader asked for: the tab, and the same one in the synced groups. */
function choose(group: HTMLElement, index: number, moveFocus: boolean): void {
    select(group, index, moveFocus)
    if (!group.dataset.sync) {
        return
    }

    // A panel above can change height: the tab stays under the pointer.
    const before = group.getBoundingClientRect().top
    selectInSynced(group, buttonsOf(group)[index]?.textContent ?? null)
    const moved = group.getBoundingClientRect().top - before
    if (moved !== 0) {
        window.scrollBy({ top: moved, behavior: 'instant' })
    }
}

/** Marks the tablists emitted by the `:::code-tabs` plugin as live. */
export function initCodeTabs(root: ParentNode): void {
    root.querySelectorAll<HTMLElement>(`.${CLASS.codeTabs}`).forEach((group) => {
        const selected = buttonsOf(group).findIndex((b) => {
            return b.getAttribute('aria-selected') === 'true'
        })
        group.dataset.tabsInit = '1'
        // The first one when a framework has taken the selected tab away.
        select(group, Math.max(selected, 0), false)
    })
}

function locate(target: Element): { group: HTMLElement; index: number; last: number } | null {
    const btn = target.closest<HTMLButtonElement>(BUTTON)
    const group = btn?.closest<HTMLElement>(GROUP)
    if (!btn || !group) {
        return null
    }

    const buttons = buttonsOf(group)
    return { group, index: buttons.indexOf(btn), last: buttons.length - 1 }
}

export function onTabClick(target: Element): void {
    const tab = locate(target)
    if (tab) {
        choose(tab.group, tab.index, false)
    }
}

/** Arrow/Home/End move between tabs. */
export function onTabKeydown(target: Element, e: KeyboardEvent): void {
    const tab = locate(target)
    if (!tab) {
        return
    }

    const { index, last } = tab
    let next: number | null = null

    if (e.key === 'ArrowRight') {
        next = index === last ? 0 : index + 1
    } else if (e.key === 'ArrowLeft') {
        next = index === 0 ? last : index - 1
    } else if (e.key === 'Home') {
        next = 0
    } else if (e.key === 'End') {
        next = last
    }

    if (next === null) {
        return
    }
    // Stop the host page treating these as page-level shortcuts.
    e.preventDefault()
    e.stopPropagation()
    choose(tab.group, next, true)
}
