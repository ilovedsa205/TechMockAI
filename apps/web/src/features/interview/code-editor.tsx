"use client";

import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import CodeMirror from "@uiw/react-codemirror";
import { useMemo } from "react";

import { goLanguage, phpLanguage, rubyLanguage, rustLanguage } from "@/features/interview/simple-languages";
import type { Language } from "@/types/interview";

const MONO = "var(--font-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** Editor chrome built only from the app's CSS variables, so it follows the page theme. */
const appTheme = EditorView.theme({
  "&": {
    backgroundColor: "transparent",
    color: "var(--foreground)",
    fontSize: "13px",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: MONO, lineHeight: "1.5" },
  ".cm-content": { caretColor: "var(--link)", padding: "8px 0" },
  ".cm-line": { padding: "0 12px 0 8px" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--link)" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
    backgroundColor: "color-mix(in oklch, var(--link) 22%, transparent)",
  },
  ".cm-gutters": {
    backgroundColor: "var(--muted)",
    color: "var(--muted-foreground)",
    border: "none",
    borderRight: "1px solid var(--border)",
  },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px 0 12px", minWidth: "2.5rem" },
  ".cm-activeLine": { backgroundColor: "color-mix(in oklch, var(--muted) 55%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--foreground)" },
  "&.cm-focused .cm-matchingBracket": {
    backgroundColor: "color-mix(in oklch, var(--link) 18%, transparent)",
    outline: "1px solid color-mix(in oklch, var(--link) 45%, transparent)",
  },
  "&.cm-focused .cm-nonmatchingBracket": {
    backgroundColor: "color-mix(in oklch, var(--destructive) 18%, transparent)",
  },
});

const appHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.definitionKeyword, tags.moduleKeyword], color: "var(--link)", fontWeight: "600" },
    { tag: [tags.string, tags.regexp, tags.special(tags.string)], color: "var(--success)" },
    { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--warning)" },
    { tag: [tags.lineComment, tags.blockComment, tags.docComment], color: "var(--muted-foreground)", fontStyle: "italic" },
    { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.definition(tags.variableName)], fontWeight: "600" },
    { tag: [tags.className, tags.typeName], color: "var(--link)" },
    { tag: [tags.punctuation, tags.bracket, tags.operator], color: "var(--muted-foreground)" },
    { tag: tags.invalid, color: "var(--destructive)" },
  ]),
);

const BASIC_SETUP = {
  autocompletion: false,
  foldGutter: false,
  highlightSelectionMatches: false,
  searchKeymap: false,
  tabSize: 2,
} as const;

interface CodeEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  language: Language;
  disabled?: boolean;
  minHeight?: string;
  /** id of the visible <label>; a contenteditable cannot be targeted by htmlFor, so it is named via aria-labelledby. */
  labelledBy?: string;
  describedBy?: string;
}

/** Highlighting for the language; C and C++ share one grammar; Go, Rust, PHP and Ruby use the small tokenizers of simple-languages.ts. */
function languageSupport(language: Language): Extension {
  switch (language) {
    case "python":
      return python();
    case "java":
      return java();
    case "cpp":
    case "c":
      return cpp();
    case "typescript":
      return javascript({ typescript: true });
    case "go":
      return goLanguage;
    case "rust":
      return rustLanguage;
    case "php":
      return phpLanguage;
    case "ruby":
      return rubyLanguage;
    default:
      return javascript();
  }
}

export function CodeEditor({ id, value, onChange, language, disabled = false, minHeight = "18rem", labelledBy, describedBy }: CodeEditorProps) {
  const extensions = useMemo<Extension[]>(
    () => [
      languageSupport(language),
      appTheme,
      appHighlight,
      EditorView.contentAttributes.of({
        id,
        spellcheck: "false",
        autocorrect: "off",
        autocapitalize: "off",
        ...(labelledBy ? { "aria-labelledby": labelledBy } : { "aria-label": "Mã nguồn" }),
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
      }),
    ],
    [language, id, labelledBy, describedBy],
  );

  return (
    <div
      className={`min-w-0 overflow-hidden rounded-md border border-input bg-card focus-within:border-ring focus-within:outline-2 focus-within:outline-ring/40${disabled ? " opacity-60" : ""}`}
      style={{ minHeight }}
    >
      <CodeMirror
        value={value}
        onChange={onChange}
        theme="none"
        extensions={extensions}
        basicSetup={BASIC_SETUP}
        indentWithTab
        readOnly={disabled}
        minHeight={minHeight}
        maxHeight="32rem"
        width="100%"
      />
    </div>
  );
}
