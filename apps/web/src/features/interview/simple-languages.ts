import { StreamLanguage, type StreamParser } from "@codemirror/language";

type Spec = {
  keywords: string[];
  /** Words that read as values (true, nil, ...). */
  atoms?: string[];
  lineComments: string[];
  blockComment?: [open: string, close: string];
  /** Characters that open a string; the same character closes it. */
  quotes: string;
  /** Name starts with this character (PHP $var, Ruby @ivar). */
  sigil?: string;
};

type State = { inBlock: boolean; quote: string | null };

/** A small tokenizer for languages without a bundled CodeMirror package: comments, strings, numbers, keywords. */
function parser(spec: Spec): StreamParser<State> {
  const keywords = new Set(spec.keywords);
  const atoms = new Set(spec.atoms ?? []);

  return {
    startState: () => ({ inBlock: false, quote: null }),
    token(stream, state) {
      if (state.inBlock) {
        const close = spec.blockComment![1];

        while (!stream.eol()) {
          if (stream.match(close)) {
            state.inBlock = false;
            break;
          }

          stream.next();
        }

        return "comment";
      }

      if (state.quote) {
        let escaped = false;

        while (!stream.eol()) {
          const ch = stream.next()!;

          if (!escaped && ch === state.quote) {
            state.quote = null;
            break;
          }

          escaped = !escaped && ch === "\\";
        }

        return "string";
      }

      if (stream.eatSpace()) return null;

      for (const prefix of spec.lineComments) {
        if (stream.match(prefix)) {
          stream.skipToEnd();

          return "comment";
        }
      }

      if (spec.blockComment && stream.match(spec.blockComment[0])) {
        state.inBlock = true;

        return "comment";
      }

      const ch = stream.next()!;

      if (spec.quotes.includes(ch)) {
        state.quote = ch;

        return "string";
      }

      if (/\d/.test(ch)) {
        stream.eatWhile(/[\w.]/);

        return "number";
      }

      if (/[A-Za-z_]/.test(ch) || ch === spec.sigil) {
        stream.eatWhile(/[\w]/);
        const word = stream.current();

        if (keywords.has(word)) return "keyword";
        if (atoms.has(word)) return "atom";

        return ch === spec.sigil ? "variableName" : null;
      }

      return null;
    },
    languageData: { commentTokens: { line: spec.lineComments[0] } },
  };
}

export const goLanguage = StreamLanguage.define(
  parser({
    keywords: "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var".split(" "),
    atoms: ["true", "false", "nil", "iota"],
    lineComments: ["//"],
    blockComment: ["/*", "*/"],
    quotes: "\"'`",
  }),
);

export const rustLanguage = StreamLanguage.define(
  parser({
    keywords: "as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while".split(" "),
    atoms: ["true", "false", "None", "Some", "Ok", "Err"],
    lineComments: ["//"],
    blockComment: ["/*", "*/"],
    quotes: "\"",
  }),
);

export const phpLanguage = StreamLanguage.define(
  parser({
    keywords: "abstract and array as break case catch class clone const continue declare default do echo else elseif empty extends final finally fn for foreach function global if implements include instanceof interface isset list match namespace new or print private protected public readonly require return static switch throw trait try unset use var while yield".split(" "),
    atoms: ["true", "false", "null", "TRUE", "FALSE", "NULL"],
    lineComments: ["//", "#"],
    blockComment: ["/*", "*/"],
    quotes: "\"'",
    sigil: "$",
  }),
);

export const rubyLanguage = StreamLanguage.define(
  parser({
    keywords: "alias and begin break case class def defined? do else elsif end ensure for if in module next not or redo rescue retry return self super then undef unless until when while yield".split(" "),
    atoms: ["true", "false", "nil"],
    lineComments: ["#"],
    quotes: "\"'",
    sigil: "@",
  }),
);
