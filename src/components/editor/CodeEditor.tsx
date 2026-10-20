"use client";

import { useEffect, useRef, useCallback } from "react";
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, indentOnInput, syntaxHighlighting, defaultHighlightStyle } from "@codemirror/language";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { autocompletion, closeBrackets } from "@codemirror/autocomplete";
import { nord } from "@uiw/codemirror-theme-nord";

type EditorLanguage = "html" | "css" | "javascript";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: EditorLanguage;
  readOnly?: boolean;
  minHeight?: string;
  maxHeight?: string;
  id?: string;
}

const languageExtension = (lang: EditorLanguage) => {
  if (lang === "html") return html({ autoCloseTags: true });
  if (lang === "css") return css();
  return javascript();
};

export function CodeEditor({
  value,
  onChange,
  language = "html",
  readOnly = false,
  minHeight = "200px",
  maxHeight = "480px",
  id,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  // Keep latest onChange in a ref to avoid recreating the editor on each render
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
      }
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        nord,
        lineNumbers(),
        highlightActiveLine(),
        drawSelection(),
        bracketMatching(),
        closeBrackets(),
        history(),
        indentOnInput(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        autocompletion(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        languageExtension(language),
        EditorView.editable.of(!readOnly),
        EditorView.lineWrapping,
        updateListener,
        EditorView.theme({
          "&": {
            background: "hsl(222 16% 12%)",
            color: "hsl(220 14% 71%)",
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
            fontSize: "0.875rem",
            lineHeight: "1.7",
          },
          ".cm-content": { minHeight },
          ".cm-scroller": { maxHeight, overflow: "auto" },
          ".cm-gutters": {
            background: "hsl(222 16% 10%)",
            borderRight: "1px solid hsl(222 16% 18%)",
            color: "hsl(220 14% 40%)",
          },
          ".cm-activeLineGutter": { background: "hsl(222 16% 15%)" },
          ".cm-activeLine": { background: "hsl(222 16% 15%)" },
          "&.cm-focused": { outline: "none" },
          "&.cm-focused .cm-cursor": { borderLeftColor: "hsl(265 90% 70%)" },
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly]); // Only recreate on language/readOnly change

  // Sync external value changes without recreating the editor
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  const handleFocus = useCallback(() => {
    viewRef.current?.focus();
  }, []);

  return (
    <div
      ref={containerRef}
      id={id}
      onClick={handleFocus}
      style={{ borderRadius: "0 0 8px 8px", overflow: "hidden", cursor: "text" }}
      aria-label={`Editor kode ${language.toUpperCase()}`}
    />
  );
}
