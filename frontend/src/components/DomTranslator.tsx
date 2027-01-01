import { useEffect } from 'react';
import { useLifeline } from '@/store/LifelineContext';
import { translatePhrase } from '@/lib/autoTranslate';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'NOSCRIPT', 'SVG']);

const originalTextMap = new WeakMap<Node, string>();
const appliedTextMap = new WeakMap<Node, string>();
const originalPlaceholderMap = new WeakMap<Element, string>();
const appliedPlaceholderMap = new WeakMap<Element, string>();
const originalAriaMap = new WeakMap<Element, string>();
const appliedAriaMap = new WeakMap<Element, string>();
const originalTitleMap = new WeakMap<Element, string>();
const appliedTitleMap = new WeakMap<Element, string>();

function shouldSkip(node: Node): boolean {
  const el = node.parentElement;
  if (!el) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.isContentEditable) return true;
  if (el.closest('script, style, code, pre, svg')) return true;
  return false;
}

export function DomTranslator() {
  const { state } = useLifeline();
  const lang = state.preferences.language ?? 'en';

  useEffect(() => {
    let applying = false;

    const applyToNode = (root: Node) => {
      if (applying) return;
      applying = true;
      try {
        // 1. Text nodes
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          if (!shouldSkip(node)) {
            const current = node.nodeValue ?? '';
            const lastApplied = appliedTextMap.get(node);
            let orig = originalTextMap.get(node);
            if (orig === undefined || (current !== orig && current !== lastApplied)) {
              orig = current;
              originalTextMap.set(node, orig);
            }
            const next = lang === 'en' ? orig : (translatePhrase(orig, lang) ?? orig);
            if (current !== next) {
              node.nodeValue = next;
            }
            appliedTextMap.set(node, next);
          }
          node = walker.nextNode();
        }

        // 2. Placeholders, aria-labels & titles
        if (root instanceof Element || root === document.body) {
          const scope = root instanceof Element ? root : document.body;

          scope.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
            const current = el.getAttribute('placeholder') ?? '';
            const lastApplied = appliedPlaceholderMap.get(el);
            let orig = originalPlaceholderMap.get(el);
            if (orig === undefined || (current !== orig && current !== lastApplied)) {
              orig = current;
              originalPlaceholderMap.set(el, orig);
            }
            const next = lang === 'en' ? orig : (translatePhrase(orig, lang) ?? orig);
            if (current !== next) el.setAttribute('placeholder', next);
            appliedPlaceholderMap.set(el, next);
          });

          scope.querySelectorAll('[aria-label]').forEach((el) => {
            const current = el.getAttribute('aria-label') ?? '';
            const lastApplied = appliedAriaMap.get(el);
            let orig = originalAriaMap.get(el);
            if (orig === undefined || (current !== orig && current !== lastApplied)) {
              orig = current;
              originalAriaMap.set(el, orig);
            }
            const next = lang === 'en' ? orig : (translatePhrase(orig, lang) ?? orig);
            if (current !== next) el.setAttribute('aria-label', next);
            appliedAriaMap.set(el, next);
          });

          scope.querySelectorAll('[title]').forEach((el) => {
            const current = el.getAttribute('title') ?? '';
            const lastApplied = appliedTitleMap.get(el);
            let orig = originalTitleMap.get(el);
            if (orig === undefined || (current !== orig && current !== lastApplied)) {
              orig = current;
              originalTitleMap.set(el, orig);
            }
            const next = lang === 'en' ? orig : (translatePhrase(orig, lang) ?? orig);
            if (current !== next) el.setAttribute('title', next);
            appliedTitleMap.set(el, next);
          });
        }
      } finally {
        applying = false;
      }
    };

    applyToNode(document.body);

    const observer = new MutationObserver(() => {
      if (applying) return;
      applyToNode(document.body);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
    };
  }, [lang]);

  return null;
}
