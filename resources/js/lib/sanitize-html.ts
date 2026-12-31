const ALLOWED_TAGS = new Set([
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'blockquote',
    'code',
    'ul',
    'ol',
    'li',
    'a',
]);

const BLOCKED_CONTAINER_TAGS = new Set([
    'script',
    'style',
    'iframe',
    'object',
    'embed',
    'svg',
    'math',
    'form',
    'input',
    'textarea',
    'button',
    'meta',
    'link',
    'base',
]);

function isSafeHref(raw: string): boolean {
    const normalized = raw.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase();
    return (
        normalized.startsWith('https://') ||
        normalized.startsWith('http://') ||
        normalized.startsWith('mailto:')
    );
}

function sanitizeNode(node: Node, doc: Document): void {
    const children = Array.from(node.childNodes);

    for (const child of children) {
        if (child.nodeType === Node.COMMENT_NODE) {
            node.removeChild(child);
            continue;
        }

        if (child.nodeType === Node.ELEMENT_NODE) {
            const el = child as Element;
            const tag = el.tagName.toLowerCase();

            if (BLOCKED_CONTAINER_TAGS.has(tag)) {
                node.removeChild(el);
                continue;
            }

            sanitizeNode(el, doc);

            if (!ALLOWED_TAGS.has(tag)) {
                while (el.firstChild) {
                    node.insertBefore(el.firstChild, el);
                }
                node.removeChild(el);
                continue;
            }

            const attrs = Array.from(el.attributes);
            for (const attr of attrs) {
                el.removeAttribute(attr.name);
            }

            if (tag === 'a') {
                const originalHref = attrs.find((a) => a.name.toLowerCase() === 'href')?.value?.trim() || '';
                if (isSafeHref(originalHref)) {
                    el.setAttribute('href', originalHref);
                    el.setAttribute('target', '_blank');
                    el.setAttribute('rel', 'noopener noreferrer');
                }
            }
        }
    }
}

/**
 * Sanitize rich-text HTML before rendering with dangerouslySetInnerHTML.
 */
export function sanitizeHtml(dirtyHtml: string | null | undefined): string {
    if (!dirtyHtml) {
        return '';
    }

    if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
        return dirtyHtml.replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'));
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(dirtyHtml, 'text/html');
    sanitizeNode(doc.body, doc);

    return doc.body.innerHTML;
}
