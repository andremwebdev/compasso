import { useLayoutEffect, useMemo, useRef } from "preact/hooks";
import { watchOverflow } from "../testo/overflow";
import { renderRichText } from "../testo/render";

interface RichTextProps {
  /** Markdown con formule tra $...$ e rimandi tra [[...]]. */
  text: string;
  /** Se vero il testo sta in riga, senza paragrafi (titoli, opzioni, etichette). */
  inline?: boolean;
  /** Il testo può contenere pezzi scritti da Andrea (i motivi del parser): niente HTML fuori dalle formule. */
  untrusted?: boolean;
  class?: string;
}

/** Mostra un testo ricco dell'app. Le formule si disegnano quando il testo compare, non prima. */
export function RichText({ text, inline = false, untrusted = false, class: className }: RichTextProps) {
  const html = useMemo(() => renderRichText(text, { inline, untrusted }), [text, inline, untrusted]);
  const classes = className ? `rich ${className}` : "rich";
  const block = useRef<HTMLDivElement>(null);
  // Prima che la pagina si veda: i segni sulle formule troppo larghe non la spostano dopo.
  useLayoutEffect(() => (block.current ? watchOverflow(block.current) : undefined), [html]);
  if (inline) return <span class={classes} dangerouslySetInnerHTML={{ __html: html }} />;
  return <div ref={block} class={classes} dangerouslySetInnerHTML={{ __html: html }} />;
}
