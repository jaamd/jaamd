/** The commands the landing offers to copy. Runs in the browser too: no Node imports. */

export const PACKAGE_MANAGERS = ['npm', 'pnpm'] as const

export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

/** A command, split where it starts naming what this choice sets up. */
export interface CommandLine {
    base: string
    choice: string
}

export function isPackageManager(value: unknown): value is PackageManager {
    return PACKAGE_MANAGERS.includes(value as PackageManager)
}

export function commandText(command: CommandLine): string {
    return command.base + command.choice
}

/** One command per package manager. */
export function forEachPackageManager(
    commandFor: (pm: PackageManager) => CommandLine,
): Record<PackageManager, CommandLine> {
    return {
        npm: commandFor('npm'),
        pnpm: commandFor('pnpm'),
    }
}

/** A new project from a template of `@jaamd/create`; npm needs `--` before the options. */
export function createCommand(pm: PackageManager, template: string, dir: string): CommandLine {
    const choice = `--template ${template}`

    if (pm === 'npm') {
        return { base: `npm create @jaamd@latest ${dir} -- `, choice }
    }

    return { base: `pnpm create @jaamd ${dir} `, choice }
}

/** JAAMD added to an Astro site that already exists. */
export function astroAddCommand(pm: PackageManager): CommandLine {
    const runner = pm === 'npm' ? 'npx' : 'pnpm'

    return { base: `${runner} astro add `, choice: '@jaamd/astro' }
}
