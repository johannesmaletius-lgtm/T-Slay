# T-Slay · P7 – Symbolsatz

16 eigene Schablonensymbole, passend zu `src/ui/art/icons.ts` (64 × 64, dominante Fläche, großzügige Aussparung, genau ein Sonnengelb-Ton). Knochenweiß `#ebe4d3`; Akzent `#f6c21c`; Schwarz entsteht als Negativraum auf dem dunklen HUD. Alle SVG-Dateien haben viewBox 0 0 64 64, ohne eingebettete Schrift, externe Ressourcen oder Rasterbilder.

Für Claude: wenn der Renderer weiterhin den dynamischen `drawings`-Record benutzt, können die inneren SVG-Pfade unverändert übernommen und die beiden Farbangaben durch `currentColor` bzw. `var(--acc,currentColor)` ersetzt werden. Die beigefügten lossless WebPs sind 256 × 256 mit Alpha, kleiner als 3 KB pro Symbol, für einen eventuell dateibasierten Import. Nicht SVG und WebP gleichzeitig an dieselbe UI-Position rendern. IDs sind Vorschläge aus P7, ohne Änderung an Engine oder Gameplay.

`kontaktbogen.webp` zeigt alle Symbole bei 64px und bewusst echten 24px HUD-Format. XML, Palette, ViewBox, Rastermaße, Transparenz und visuelle Unterscheidbarkeit wurden geprüft. `manifest-icons.json` enthält Asset-Prüfsummen.
