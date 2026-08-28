import { languages } from "rangi/languages";
import type { ShjLanguageComponent, ShjLanguageDefinition } from "rangi";

/**
 * A rangi grammar for MDC — Markdown plus the `{…}` attribute bags the board
 * document uses. Copied from unjs/undocs (`src/server/content/grammars/mdc.ts`),
 * which bases it on comarkdown's TextMate grammar.
 *
 * Nested blocks use `:{2,}`; `.class` and `#id` are valueless attributes; slots
 * are whole `#name` lines. Rangi has no begin/end state, so delimiters are
 * line-anchored and YAML scope uses lookbehind.
 */

// Bundled grammars use numeric token references, hence the local narrowing cast.
const md = languages.md as ShjLanguageDefinition;

const NAME = String.raw`\w[\w-]*`;

/**
 * Prop bag branches match one character at a time to avoid catastrophic
 * backtracking on an unfinished `{`; excluding newlines prevents cross-line capture.
 */
const ATTRS = String.raw`\{(?:[^{}'"\n]|'[^'\n]*'|"[^"\n]*")*\}`;

const ATTR_RULES: ShjLanguageComponent[] = [
  [/^\{|\}$/g, "oper"],
  // Match assignment as a unit while retokenizing `=` as an operator.
  [/=\s*("[^"\n]*"?|'[^'\n]*'?|[^\s{}'"]+)/g, "str", [[/^=/g, "oper"]]],
  // Comark treats `.class` and `#id` as valueless attribute names.
  [/[^\s{}=]+/g, "class"],
];

const attrs: ShjLanguageComponent = [RegExp(ATTRS, "g"), undefined, ATTR_RULES];

/**
 * Require YAML's opening `---` directly after a component or at document start;
 * otherwise unrelated thematic breaks can retokenize intervening prose as YAML.
 */
const PROPS: ShjLanguageComponent = [
  RegExp(
    String.raw`(?:(?<![^])|(?<=^[ \t]*:{2,}[^\n]*\n))[ \t]*---[ \t]*\n[^]*?\n[ \t]*---[ \t]*$`,
    "gm",
  ),
  undefined,
  [
    [/---/g, "oper"],
    [/(?<=---[ \t]*\n)[^]*(?=\n[ \t]*---)/g, undefined, "yaml"],
  ],
];

const BLOCK_OPEN: ShjLanguageComponent = [
  RegExp(String.raw`^[ \t]*:{2,}${NAME}(?:[ \t]*${ATTRS})?[ \t]*$`, "gm"),
  "kwd",
  [[/^[ \t]*:{2,}/g, "oper"], attrs],
];

const BLOCK_CLOSE: ShjLanguageComponent = [/^[ \t]*:{2,}[ \t]*$/gm, "oper"];

// Whole-line anchoring distinguishes `#slot` from ATX headings independently of rule order.

const SLOT: ShjLanguageComponent = [
  RegExp(String.raw`^[ \t]*#${NAME}[ \t]*$`, "gm"),
  "class",
  [[/^[ \t]*#/g, "oper"]],
];

// Override flat Markdown heading tokens to preserve operator hashes and trailing props.

const HEADING: ShjLanguageComponent = [
  /^[ \t]{0,3}#{1,6}[ \t]+[^\n]*/gm,
  "section",
  [[/^[ \t]*#{1,6}/g, "oper"], attrs],
];

const BRACKET_RULES: ShjLanguageComponent[] = [[/^\[|\]$/g, "oper"]];

const bracketed: ShjLanguageComponent = [/\[[^\]]*\]/g, "str", BRACKET_RULES];

// Whitespace/start lookbehind excludes prose colons and the second colon of block openers.

const INLINE: ShjLanguageComponent = [
  RegExp(String.raw`(?<=^|\s):${NAME}(?:\[[^\]\n]*\])?(?:${ATTRS})?(?:\[[^\]\n]*\])?`, "gm"),
  "kwd",
  [[/^:/g, "oper"], attrs, bracketed],
];

const SPAN: ShjLanguageComponent = [
  RegExp(String.raw`\[[^\]\n]*\]${ATTRS}`, "g"),
  undefined,
  [[/^\[[^\]]*\]/g, "str", BRACKET_RULES], attrs],
];

const BINDING: ShjLanguageComponent = [
  /\{\{[^{}\n]*\}\}/g,
  undefined,
  [
    [/^\{\{|\}\}$/g, "oper"],
    [/\|\|/g, "oper"],
    [/(?<=\|\|)[^}]*/g, "str"],
    [/[^\s|]+/g, "var"],
  ],
];

// Attached props require an adjacent non-space and run last to avoid stealing owned bags.

const ATTRS_ATTACHED: ShjLanguageComponent = [
  RegExp(String.raw`(?<=\S)${ATTRS}`, "g"),
  undefined,
  ATTR_RULES,
];

// MDC rules precede Markdown so they win equal-index matches for prop blocks and spans.

export const mdc: ShjLanguageDefinition = [
  PROPS,
  BLOCK_OPEN,
  BLOCK_CLOSE,
  SLOT,
  HEADING,
  INLINE,
  SPAN,
  BINDING,
  ATTRS_ATTACHED,
  ...md,
];
