// The names a framework offers to the people who use it: the compatibility
// surface of GLOSSARY.md, read from a stylesheet and from the TypeScript source
// of the plugins. check-bootstrap.ts reads it twice, from Bootstrap 6 and from
// Tabler, and compares the two lists.
//
// One name is one line of text:
//   .btn-sm                          a class
//   --btn-bg                         a custom property, without its prefix
//   --btn-bg on .btn                 … declared on that class (or on :root)
//   export Dialog                    a plugin
//   method Dialog.show()             a public method, also an inherited one
//   static Dialog.getInstance        a public static member
//   option Dialog.backdrop           a key of Default or DefaultType
//   event show.bs.dialog             an event the plugin triggers
//   attribute data-bs-hash           a data attribute the css or the js reads
//   attribute data-bs-toggle="tab"   … with the value that picks a plugin
//
// The JavaScript is read with the TypeScript compiler, not run: the plugins need
// a browser, and a getter typed as a plain record hides its keys from the types.
import postcss, { type Container, type Document, type Rule } from 'postcss'
import ts from 'typescript'
import { definedClasses } from '../../.build/class-reference'

const DATA_ATTRIBUTE = /data-(?:bs|tblr)-([a-z][a-z0-9-]*[a-z0-9])(?:=["']?([\w-]+)["']?)?/g
const PROPERTY = /^--(?:bs|tblr)-/

// The attributes whose value picks a plugin, so the value is a name as well. The
// value of any other attribute is the value of an option.
const NAMING_ATTRIBUTES = ['toggle', 'dismiss', 'spy']

const attribute = (name: string, value?: string): string[] => [`attribute data-bs-${name}`, ...(value && NAMING_ATTRIBUTES.includes(name) ? [`attribute data-bs-${name}="${value}"`] : [])]

const attributesIn = (text: string): string[] => [...text.matchAll(DATA_ATTRIBUTE)].flatMap(([, name, value]) => attribute(name, value))

const isRule = (node: Container | Document | undefined): node is Rule => node?.type === 'rule'

/** Splits at the separators that are not inside brackets. */
function splitOutside(text: string, separator: RegExp): string[] {
  const parts = ['']
  let depth = 0
  for (const char of text) {
    if (char === '(' || char === '[') depth++
    if (char === ')' || char === ']') depth--
    if (depth === 0 && separator.test(char)) parts.push('')
    else parts[parts.length - 1] += char
  }
  return parts.map((part) => part.trim()).filter(Boolean)
}

/**
 * The elements a selector styles: the classes of its last compound, or `:root`.
 * `:is()` and `:where()` are opened, and the other pseudo-classes only narrow
 * the match, so they are dropped.
 */
function subjectsOf(selector: string): string[] {
  return splitOutside(selector, /,/).flatMap((part) => {
    const compound = splitOutside(part, /[\s>+~]/).at(-1) ?? ''
    const inner = [...compound.matchAll(/:(?:is|where)\(((?:[^()]|\([^()]*\))*)\)/g)].flatMap(([, list]) => subjectsOf(list))
    const own = compound.replace(/:[\w-]+\((?:[^()]|\([^()]*\))*\)/g, '')
    const classes = [...definedClasses(`${own || '*'}{}`)].map((name) => `.${name}`)
    return [...classes, ...inner, ...(/:root|:host|\[data-bs-theme/.test(own) ? [':root'] : [])]
  })
}

export function cssSurface(css: string): Set<string> {
  const names = new Set<string>()
  for (const name of definedClasses(css)) names.add(`.${name}`)

  const root = postcss.parse(css)
  root.walkAtRules('property', (rule) => {
    if (PROPERTY.test(rule.params)) names.add(`--${rule.params.replace(PROPERTY, '')}`)
  })
  root.walkRules((rule) => {
    for (const name of attributesIn(rule.selector)) names.add(name)
  })
  root.walkDecls(PROPERTY, (decl) => {
    const name = `--${decl.prop.replace(PROPERTY, '')}`
    names.add(name)
    if (isRule(decl.parent)) for (const subject of subjectsOf(decl.parent.selector)) names.add(`${name} on ${subject}`)
  })
  return names
}

export interface JsSurface {
  names: Set<string>
  /** Event names the code builds in a way this reader does not follow, as `file:line`. */
  unresolved: string[]
}

type ClassNode = ts.ClassLikeDeclaration
type FunctionNode = ts.SignatureDeclaration & { body?: ts.Node }

interface Scope {
  /** The plugin `this` stands for, which is not always the class the code is written in. */
  plugin?: ClassNode
  /** What the parameters of an inlined function hold. */
  args: Map<ts.Node, string[]>
  /** The declarations being read, so a recursive function ends. */
  seen: Set<ts.Node>
}

/** Every string a list of parts can spell. */
const combine = (parts: string[][]): string[] => parts.reduce((all, part) => all.flatMap((start) => part.map((end) => start + end)), [''])

const kebab = (key: string): string => key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)

/** Reads the plugins exported by one TypeScript entry file. `root` is the directory of the source. */
export function jsSurface(entry: string, root: string): JsSurface {
  const program = ts.createProgram([entry], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowJs: true,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    types: [],
  })
  const checker = program.getTypeChecker()
  const entryFile = program.getSourceFile(entry)
  const entrySymbol = entryFile && checker.getSymbolAtLocation(entryFile)
  if (!entrySymbol) throw new Error(`${entry} is not a module`)

  const files = program.getSourceFiles().filter((file) => !file.isDeclarationFile && file.fileName.startsWith(`${root}/`))
  const names = new Set<string>()
  const unresolved: string[] = []

  const declarationOf = (node: ts.Node): ts.Declaration | undefined => {
    let symbol = checker.getSymbolAtLocation(node)
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    return symbol?.valueDeclaration
  }

  // function → the calls to it, to follow a value through a parameter
  const calls = new Map<ts.Node, ts.CallExpression[]>()
  const walk = (node: ts.Node, visit: (node: ts.Node) => void): void => {
    visit(node)
    ts.forEachChild(node, (child) => walk(child, visit))
  }
  const functionOf = (declaration: ts.Node | undefined): FunctionNode | undefined => {
    if (!declaration) return undefined
    if (ts.isFunctionLike(declaration)) return declaration
    if (ts.isVariableDeclaration(declaration) && declaration.initializer && ts.isFunctionLike(declaration.initializer)) return declaration.initializer
    return undefined
  }
  const calleeOf = (call: ts.CallExpression): FunctionNode | undefined => functionOf(declarationOf(ts.isPropertyAccessExpression(call.expression) ? call.expression.name : call.expression))
  for (const file of files) {
    walk(file, (node) => {
      if (!ts.isCallExpression(node)) return
      const callee = calleeOf(node)
      if (callee) calls.set(callee, [...(calls.get(callee) ?? []), node])
    })
  }

  const unwrap = (node: ts.Expression): ts.Expression => (ts.isAsExpression(node) || ts.isParenthesizedExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node) ? unwrap(node.expression) : node)

  /** What a function with no logic returns: `() => x`, `{ return x }`. */
  const returned = (node: FunctionNode): ts.Expression | undefined => {
    if (!node.body) return undefined
    if (!ts.isBlock(node.body)) return node.body as ts.Expression
    const [statement] = node.body.statements
    return node.body.statements.length === 1 && ts.isReturnStatement(statement) ? statement.expression : undefined
  }

  const staticMember = (node: ClassNode, name: string): ts.Declaration | undefined => {
    const symbol = node.name && checker.getSymbolAtLocation(node.name)
    return symbol && checker.getPropertyOfType(checker.getTypeOfSymbol(symbol), name)?.valueDeclaration
  }

  /** The classes an expression can stand for: a class, `this`, or a parameter that is given one. */
  const classesOf = (expression: ts.Expression, scope: Scope): ClassNode[] => {
    const node = unwrap(expression)
    if (node.kind === ts.SyntaxKind.ThisKeyword) return scope.plugin ? [scope.plugin] : []
    if (ts.isPropertyAccessExpression(node) && node.name.text === 'constructor') return classesOf(node.expression, scope)
    if (!ts.isIdentifier(node)) return []
    const declaration = declarationOf(node)
    if (declaration && ts.isClassLike(declaration)) return [declaration]
    if (declaration && ts.isParameter(declaration)) return argumentsFor(declaration).flatMap((argument) => (argument === node ? [] : classesOf(argument, scope)))
    return []
  }

  const argumentsFor = (parameter: ts.ParameterDeclaration): ts.Expression[] => {
    const index = parameter.parent.parameters.indexOf(parameter)
    return (calls.get(parameter.parent) ?? []).flatMap((call) => call.arguments[index] ?? parameter.initializer ?? [])
  }

  /** Every string an expression can be, or undefined when that is only known at runtime. */
  const values = (expression: ts.Expression | undefined, scope: Scope): string[] | undefined => {
    if (!expression) return undefined
    const node = unwrap(expression)
    if (ts.isStringLiteralLike(node)) return [node.text]
    if (ts.isTemplateExpression(node)) {
      const parts: string[][] = [[node.head.text]]
      for (const span of node.templateSpans) {
        const part = values(span.expression, scope)
        if (!part) return undefined
        parts.push(part, [span.literal.text])
      }
      return combine(parts)
    }
    if (ts.isConditionalExpression(node)) return union([node.whenTrue, node.whenFalse], scope)
    if (ts.isIdentifier(node)) return valuesOfName(node, scope)
    if (ts.isPropertyAccessExpression(node)) return valuesOfStatic(node, scope)
    if (ts.isCallExpression(node)) return valuesOfCall(node, scope)
    return undefined
  }

  const union = (expressions: readonly ts.Expression[], scope: Scope): string[] | undefined => {
    const all = expressions.map((expression) => values(expression, scope))
    return all.length > 0 && all.every((part) => part !== undefined) ? [...new Set(all.flat())] : undefined
  }

  const valuesOfName = (node: ts.Identifier, scope: Scope): string[] | undefined => {
    const declaration = declarationOf(node)
    if (!declaration) return undefined
    const bound = scope.args.get(declaration)
    if (bound) return bound
    if (scope.seen.has(declaration)) return undefined
    const inner = { ...scope, seen: new Set([...scope.seen, declaration]) }
    if (ts.isParameter(declaration)) return union(argumentsFor(declaration), inner)
    if (!ts.isVariableDeclaration(declaration)) return undefined
    const loop = declaration.parent.parent
    if (ts.isForOfStatement(loop)) {
      const list = unwrap(loop.expression)
      return ts.isArrayLiteralExpression(list) ? union(list.elements, inner) : undefined
    }
    return values(declaration.initializer, inner)
  }

  /** `Menu.EVENT_KEY`, `this.constructor.NAME`: a static getter, read on the class it is asked for. */
  const valuesOfStatic = (node: ts.PropertyAccessExpression, scope: Scope): string[] | undefined => {
    const all = classesOf(node.expression, scope).map((plugin) => {
      const member = functionOf(staticMember(plugin, node.name.text))
      return member && values(returned(member), { ...scope, plugin })
    })
    return all.length > 0 && all.every((part) => part !== undefined) ? [...new Set(all.flat())] : undefined
  }

  const valuesOfCall = (node: ts.CallExpression, scope: Scope): string[] | undefined => {
    const callee = calleeOf(node)
    const result = callee && returned(callee)
    if (!result || scope.seen.has(callee)) return undefined
    const args = new Map(scope.args)
    callee.parameters.forEach((parameter, index) => {
      const value = values(node.arguments[index], scope)
      if (value) args.set(parameter, value)
    })
    const [plugin = scope.plugin] = ts.isPropertyAccessExpression(node.expression) ? classesOf(node.expression.expression, scope) : []
    return values(result, { plugin, args, seen: new Set([...scope.seen, callee]) })
  }

  /** The keys of an options object, also the ones spread into it. */
  const keysOf = (expression: ts.Expression | undefined): string[] => {
    const node = expression && unwrap(expression)
    if (!node) return []
    if (ts.isIdentifier(node)) {
      const declaration = declarationOf(node)
      return declaration && ts.isVariableDeclaration(declaration) ? keysOf(declaration.initializer) : []
    }
    if (ts.isPropertyAccessExpression(node)) return classesOf(node.expression, { args: new Map(), seen: new Set() }).flatMap((plugin) => optionsOf(plugin, node.name.text))
    if (!ts.isObjectLiteralExpression(node)) return []
    return node.properties.flatMap((property) => {
      if (ts.isSpreadAssignment(property)) return keysOf(property.expression)
      return property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? [property.name.text] : []
    })
  }
  const optionsOf = (plugin: ClassNode, getter: string): string[] => {
    const member = functionOf(staticMember(plugin, getter))
    return member ? keysOf(returned(member)) : []
  }

  const chainOf = (plugin: ClassNode): ClassNode[] => {
    const parent = plugin.heritageClauses?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]
    const declaration = parent && declarationOf(parent.expression)
    return declaration && ts.isClassLike(declaration) ? [plugin, ...chainOf(declaration)] : [plugin]
  }

  const isPublic = (symbol: ts.Symbol): boolean => {
    const declaration = symbol.valueDeclaration
    const hidden = declaration && ts.getCombinedModifierFlags(declaration) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)
    return !hidden && !/^(_|#|prototype$)/.test(symbol.name)
  }

  const isTrigger = (node: ts.Node): node is ts.CallExpression => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'trigger' && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'EventHandler'

  const isMethod = (symbol: ts.Symbol): boolean => Boolean(symbol.flags & ts.SymbolFlags.Method)

  for (const exported of checker.getExportsOfModule(entrySymbol)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
    if (!(symbol.flags & ts.SymbolFlags.Value)) continue
    const name = exported.name
    names.add(`export ${name}`)
    const plugin = symbol.valueDeclaration
    if (!plugin || !ts.isClassLike(plugin)) continue

    for (const member of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol))) {
      if (isPublic(member) && isMethod(member)) names.add(`method ${name}.${member.name}()`)
    }
    for (const member of checker.getPropertiesOfType(checker.getTypeOfSymbol(symbol))) {
      if (isPublic(member)) names.add(`static ${name}.${member.name}`)
    }
    for (const option of [...optionsOf(plugin, 'Default'), ...optionsOf(plugin, 'DefaultType')]) {
      names.add(`option ${name}.${option}`)
      // An option is also read from the attribute of its name
      names.add(`attribute data-bs-${kebab(option)}`)
    }
    for (const file of new Set(chainOf(plugin).map((node) => node.getSourceFile()))) {
      walk(file, (node) => {
        if (!isTrigger(node)) return
        const events = values(node.arguments[1], { plugin, args: new Map(), seen: new Set() })
        // A native event that is sent again, like `input`, has no namespace
        for (const event of events ?? []) if (event.includes('.bs.')) names.add(`event ${event}`)
        if (!events) unresolved.push(`${file.fileName.slice(root.length + 1)}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`)
      })
    }
  }

  const anywhere: Scope = { args: new Map(), seen: new Set() }
  for (const file of files) {
    walk(file, (node) => {
      if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
        for (const text of values(node, anywhere) ?? []) for (const name of attributesIn(text)) names.add(name)
      } else if (ts.isPropertyAccessExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'dataset' && /^bs[A-Z]/.test(node.name.text)) {
        names.add(`attribute data-bs-${kebab(node.name.text.slice(2)).slice(1)}`)
      } else if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.expression.getText() === 'Manipulator') {
        // Manipulator.dataSelector('toggle', 'tab') takes the key first, the other helpers the element
        const isSelector = node.expression.name.text === 'dataSelector'
        for (const key of values(node.arguments[isSelector ? 0 : 1], anywhere) ?? []) {
          const written = (isSelector && values(node.arguments[1], anywhere)) || [undefined]
          for (const value of written) for (const name of attribute(kebab(key), value)) names.add(name)
        }
      }
    })
  }

  return { names, unresolved: [...new Set(unresolved)] }
}

const placed = (name: string): [property: string, place: string] | undefined => {
  const [property, place] = name.split(' on ')
  return name.startsWith('--') && place ? [property, place] : undefined
}

/**
 * The names of the reference that Tabler does not have, sorted by kind.
 *
 * A custom property Tabler has is still missing when it is declared on none of
 * the elements the reference declares it on: setting it there has no effect.
 * One shared element is enough, the rest are states and modifiers.
 */
export function missingNames(reference: ReadonlySet<string>, tabler: ReadonlySet<string>): string[] {
  const shared = new Set<string>()
  for (const name of reference) {
    const place = placed(name)
    if (place && tabler.has(name)) shared.add(place[0])
  }
  const missing = [...reference].filter((name) => {
    if (tabler.has(name)) return false
    const place = placed(name)
    return !place || (tabler.has(place[0]) && !shared.has(place[0]))
  })
  const rank = (name: string): number => KINDS.findIndex(({ prefix }) => name.startsWith(prefix))
  return missing.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1))
}

export const KINDS = [
  { prefix: '.', label: 'classes' },
  { prefix: '--', label: 'custom properties' },
  { prefix: 'export ', label: 'exports' },
  { prefix: 'method ', label: 'methods' },
  { prefix: 'static ', label: 'static members' },
  { prefix: 'option ', label: 'options' },
  { prefix: 'event ', label: 'events' },
  { prefix: 'attribute ', label: 'data attributes' },
]
