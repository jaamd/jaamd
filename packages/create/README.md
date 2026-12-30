<h1 align="center">@jaamd/create</h1>
<p align="center">Scaffold a site from folders of Markdown: docs, a blog, or both, with <b>@jaamd/site</b>. Or add them to a repository you already have.</p>

## How to use

```bash
npm create @jaamd@latest
```

It asks what you are building, then where:

| Template    | What you get                                          |
| ----------- | ----------------------------------------------------- |
| `docs`      | A documentation site, with the docs at `/`            |
| `site`      | A local landing page at `/`, with the docs at `/docs` |
| `blog`      | A blog, with its posts at `/`                         |
| `docs-blog` | Docs at `/` and a blog at `/blog`                     |

The `site` template's layout and landing page belong to the application and do
not inherit the layout of the docs.

npm passes options on only after `--`; pnpm, yarn and bun need none:

```bash
npm create @jaamd@latest my-site -- --template docs-blog
pnpm create @jaamd my-site --template docs-blog
```

Every template also writes `AGENTS.md`, a short guide to the project for coding
agents, with `CLAUDE.md` deferring to it.

## A repository you already have

```bash
npm create @jaamd@latest -- --here --template docs
```

Adds the wiring and the dependencies, and leaves everything else alone. Your
`package.json` keeps its name, version, scripts and dependencies. If `docs/` or
`blog/` already has Markdown, no sample page is written there. If the project has a
home page, the `site` template adds neither a landing page nor its layout.

No file is overwritten. `package.json` only gains the scripts and dependencies
it lacks, keeping its order and indentation, and is left alone when it has them
all. The command stops before writing anything, and points to the
[manual steps](https://docs.jaamd.org/site/getting-started/installation#manual-installation),
in a project with an `astro.config.*` or a `src/content.config.*` of its own, or
with a page at `/` where the template has one: only `site` leaves it free.

## Options

|                     |                                                 |
| ------------------- | ----------------------------------------------- |
| `[directory]`       | Create the project in this directory.           |
| `--here`            | Use the current directory instead of a new one. |
| `--template <name>` | `docs`, `site`, `blog` or `docs-blog`.          |
| `--title <title>`   | Set the site title.                             |
| `--install`         | Install dependencies after writing the files.   |
| `--no-install`      | Write the files and stop.                       |

What no option says is asked, with a default: the directory is named after the
template, such as `my-docs` or `my-blog`, and the title after the directory. In CI,
and wherever there is no terminal, nothing is asked: give a directory or `--here`,
and a template. The rest takes its default, and the dependencies are installed
unless `--no-install` says otherwise.

## Documentation

[docs.jaamd.org](https://docs.jaamd.org)

## License

@jaamd/create is released under the [MIT License](https://github.com/jaamd/jaamd/blob/main/packages/create/LICENSE).
