# Expressive Code

```js title="hello.js" {2}
const hello = 'world'
console.log(hello)
```

:::code-tabs

```bash npm
npm install @jaamd/astro
```

```js Config "jaamd()" {2}
import jaamd from '@jaamd/astro'
export default { integrations: [jaamd()] }
```

```ts title="types.ts"
export type Mode = 'light' | 'dark'
```

:::
