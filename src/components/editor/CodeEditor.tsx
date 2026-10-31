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
  onRunShortcut?: () => void;
  language?: EditorLanguage;
  readOnly?: boolean;
  minHeight?: string;
  maxHeight?: string;
  fontSize?: number;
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
  onRunShortcut,
  language = "html",
  readOnly = false,
  minHeight = "200px",
  maxHeight = "480px",
  fontSize = 14,
  id,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRunShortcut);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onRunRef.current = onRunShortcut;
  }, [onRunShortcut]);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
      }
    });

    const runShortcutKeymap = keymap.of([
      {
        key: "Mod-Enter",
        run: () => {
          if (onRunRef.current) {
            onRunRef.current();
            return true;
          }
          return false;
        },
      },
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        runShortcutKeymap,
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
            background: "#0d0f13",
            color: "#e6e2d8",
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
            fontSize: `${fontSize}px`,
            lineHeight: "1.7",
          },
          ".cm-content": {
            minHeight,
            caretColor: "#f25c2a",
            padding: "0.75rem 0",
          },
          ".cm-scroller": { maxHeight, overflow: "auto" },
          ".cm-gutters": {
            background: "#090b0e",
            borderRight: "1px solid #1d222b",
            color: "#555d6d",
            paddingRight: "4px",
          },
          ".cm-activeLineGutter": {
            background: "#141820",
            color: "#f25c2a",
          },
          ".cm-activeLine": { background: "rgba(242, 92, 42, 0.055)" },
          ".cm-selectionBackground, ::selection": {
            background: "rgba(242, 92, 42, 0.22) !important",
          },
          "&.cm-focused": { outline: "none" },
          "&.cm-focused .cm-cursor": {
            borderLeftColor: "#f25c2a",
            borderLeftWidth: "2px",
          },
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
  }, [language, readOnly, fontSize]);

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
      style={{ overflow: "hidden", cursor: "text", minHeight }}
      aria-label={`Editor kode ${language.toUpperCase()}`}
    />
  );
}

export default CodeEditor;
