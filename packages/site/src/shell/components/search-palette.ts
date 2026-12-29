/** The search palette's element: the dialog, the index it loads on demand,
 *  the results and the keys. */
import {
    getSnippet,
    markWords,
    openingPages,
    queryTerms,
    search,
    type SearchIndex,
    type SearchPage,
} from '../../content/search.ts'

class SiteSearch extends HTMLElement {
    #dialog!: HTMLDialogElement
    #input!: HTMLInputElement
    #filters!: HTMLElement
    #list!: HTMLElement
    #index: SearchIndex | null = null
    #request: Promise<void> | null = null
    #failed = false
    /** The links of the results, in display order. */
    #options: HTMLAnchorElement[] = []
    #selected = 0
    /** The section key results are limited to; empty for all. */
    #section = ''
    /** The persisted header is moved on every navigation, which disconnects
     *  and reconnects it: the children's listeners are bound once. */
    #bound = false

    connectedCallback() {
        document.addEventListener('keydown', this.#onGlobalKey)
        if (this.#bound) {
            return
        }
        this.#bound = true

        this.#dialog = this.querySelector('dialog')!
        this.#input = this.querySelector('[data-input]')!
        this.#filters = this.querySelector('[data-filters]')!
        this.#list = this.querySelector('[data-results]')!

        if (/Mac|iPod|iPhone|iPad/.test(navigator.userAgent)) {
            this.querySelector('[data-shortcut]')!.textContent = '⌘K'
        }

        for (const trigger of this.querySelectorAll('[data-trigger]')) {
            trigger.addEventListener('click', () => {
                void this.#open()
            })
            trigger.addEventListener('mouseenter', () => {
                void this.#loadIndex()
            })
            trigger.addEventListener('focus', () => {
                void this.#loadIndex()
            })
        }

        this.querySelector('[data-close]')!.addEventListener('click', () => {
            this.#dialog.close()
        })
        // A press on the dialog itself is on its backdrop: the panel's content covers the rest.
        this.#dialog.addEventListener('mousedown', (event) => {
            if (event.target === this.#dialog) {
                event.preventDefault()
                this.#dialog.close()
            }
        })

        this.#filters.addEventListener('click', (event) => {
            const button = (event.target as Element).closest<HTMLButtonElement>('[data-filter]')
            if (button) {
                this.#filter(button.dataset.filter ?? '')
            }
        })
        // With a modifier key the result opens elsewhere, and the palette stays.
        this.#list.addEventListener('click', (event) => {
            const opensHere = !event.ctrlKey && !event.metaKey && !event.shiftKey
            if (opensHere && (event.target as Element).closest('a')) {
                this.#dialog.close()
            }
        })

        this.#input.addEventListener('input', () => {
            this.#render()
        })
        this.#input.addEventListener('keydown', (event) => {
            this.#onInputKey(event)
        })
    }

    disconnectedCallback() {
        document.removeEventListener('keydown', this.#onGlobalKey)
    }

    #onGlobalKey = (event: KeyboardEvent) => {
        if (!(event.ctrlKey || event.metaKey) || event.key !== 'k') {
            return
        }

        event.preventDefault()
        if (this.#dialog.open) {
            this.#dialog.close()
        } else {
            void this.#open()
        }
    }

    #onInputKey(event: KeyboardEvent) {
        // Enter also confirms a character being composed with an input method.
        if (event.isComposing) {
            return
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault()
            this.#select(Math.min(this.#selected + 1, this.#options.length - 1))
        } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            this.#select(Math.max(this.#selected - 1, 0))
        } else if (event.key === 'Enter') {
            // The button that opened the palette gets the focus back: the key would press it.
            event.preventDefault()
            this.#options[this.#selected]?.click()
        }
    }

    async #open() {
        this.#input.value = ''
        this.#dialog.showModal()
        this.#render()

        if (!this.#index) {
            await this.#loadIndex()
            this.#render()
        }
    }

    #loadIndex(): Promise<void> {
        this.#request ??= this.#fetchIndex()
        return this.#request
    }

    async #fetchIndex(): Promise<void> {
        const url = this.dataset.indexUrl!
        this.#failed = false

        try {
            const response = await fetch(url)
            if (!response.ok) {
                throw new Error(`${url} answered ${response.status}`)
            }
            const index = (await response.json()) as SearchIndex
            this.#index = index
            this.#renderFilters(index)
        } catch {
            // Dropped, so the next opening asks again.
            this.#request = null
            this.#failed = true
        }
    }

    /** One button per section, after "All"; none with fewer than two. */
    #renderFilters(index: SearchIndex) {
        this.#filters.hidden = index.sections.length < 2
        for (const { key, label } of index.sections) {
            const button = document.createElement('button')
            button.type = 'button'
            button.dataset.filter = key
            button.setAttribute('aria-pressed', 'false')
            button.className = 'site-search-filter'
            button.textContent = label
            this.#filters.append(button)
        }
    }

    #filter(section: string) {
        this.#section = section
        for (const button of this.#filters.querySelectorAll<HTMLElement>('[data-filter]')) {
            button.setAttribute('aria-pressed', String(button.dataset.filter === section))
        }
        this.#render()
        this.#input.focus()
    }

    #select(position: number) {
        this.#selected = position
        for (const [at, option] of this.#options.entries()) {
            option.setAttribute('aria-selected', String(at === position))
        }

        const selected = this.#options[position]
        if (selected) {
            this.#input.setAttribute('aria-activedescendant', selected.id)
            selected.scrollIntoView({ block: 'nearest' })
        }
    }

    #marked(text: string, terms: string[]): (Node | string)[] {
        return markWords(text, terms).map((part) => {
            if (!part.match) {
                return part.text
            }
            const mark = document.createElement('mark')
            mark.className = 'site-search-mark'
            mark.textContent = part.text
            return mark
        })
    }

    #render() {
        this.#list.replaceChildren()
        this.#options = []
        this.#input.removeAttribute('aria-activedescendant')

        if (!this.#index) {
            this.#message(this.#failed ? this.dataset.failed! : this.dataset.loading!)
            return
        }

        const query = this.#input.value
        const terms = queryTerms(query)
        const section = this.#section || undefined

        if (terms.length === 0) {
            for (const group of openingPages(this.#index, section)) {
                if (group.label) {
                    this.#text(group.label, 'site-search-group')
                }
                for (const page of group.pages) {
                    this.#pageOption(page, terms, '')
                }
            }
        } else {
            for (const group of search(this.#index, query, section)) {
                const snippet = group.intro ? getSnippet(group.intro.text, terms) : ''
                this.#pageOption(group.page, terms, snippet)
                for (const { href, entry } of group.hits) {
                    const option = this.#option(href, entry.heading ?? '', terms, getSnippet(entry.text, terms))
                    option.classList.add('site-search-result-heading')
                }
            }
        }

        if (this.#options.length === 0) {
            this.#message(`${this.dataset.empty} “${query}”`)
            return
        }
        this.#select(0)
    }

    #pageOption(page: SearchPage, terms: string[], snippet: string) {
        const option = this.#option(page.href, page.title, terms, snippet)
        if (page.chapter) {
            const badge = document.createElement('span')
            badge.className = 'site-search-result-badge'
            badge.textContent = page.chapter
            option.firstElementChild!.append(badge)
        }
    }

    /** A selectable row: a link, named by its title and the text around the match. */
    #option(href: string, title: string, terms: string[], snippet: string): HTMLAnchorElement {
        const position = this.#options.length
        const option = document.createElement('a')
        option.id = `search-option-${position}`
        option.href = href
        option.tabIndex = -1
        option.setAttribute('role', 'option')
        option.className = 'site-search-result'
        option.addEventListener('mouseenter', () => {
            this.#select(position)
        })

        const head = document.createElement('span')
        head.className = 'site-search-result-head'
        const name = document.createElement('span')
        name.className = 'site-search-result-title'
        name.append(...this.#marked(title, terms))
        head.append(name)
        option.append(head)

        if (snippet) {
            const text = document.createElement('span')
            text.className = 'site-search-result-snippet'
            text.append(...this.#marked(snippet, terms))
            option.append(text)
        }

        this.#list.append(option)
        this.#options.push(option)
        return option
    }

    #message(text: string) {
        this.#text(text, 'site-search-message')
    }

    #text(text: string, className: string) {
        const row = document.createElement('div')
        row.className = className
        row.textContent = text
        this.#list.append(row)
    }
}

/** Registers `<site-search>`. */
export function defineSiteSearch(): void {
    if (!customElements.get('site-search')) {
        customElements.define('site-search', SiteSearch)
    }
}
