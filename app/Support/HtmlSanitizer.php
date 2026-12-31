<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

class HtmlSanitizer
{
    /**
     * Allowed HTML tags for rich-text approval notes.
     *
     * @var array<int, string>
     */
    private const ALLOWED_TAGS = [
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
    ];

    /**
     * Sanitize user-submitted rich text HTML against stored XSS using a strict tag/attribute allowlist.
     */
    public static function sanitize(?string $html): ?string
    {
        if ($html === null) {
            return null;
        }

        $trimmed = trim($html);
        if ($trimmed === '') {
            return null;
        }

        // Fast path for plain text without markup
        if (! str_contains($trimmed, '<')) {
            return $trimmed;
        }

        $previousErrors = libxml_use_internal_errors(true);

        $dom = new DOMDocument('1.0', 'UTF-8');
        $dom->loadHTML('<?xml encoding="utf-8" ?><div>'.$trimmed.'</div>');

        libxml_clear_errors();
        libxml_use_internal_errors($previousErrors);

        $body = $dom->getElementsByTagName('body')->item(0);
        $container = $body?->firstChild;
        if (! $container instanceof DOMElement) {
            return e($trimmed);
        }

        self::cleanNode($container);

        $output = '';
        foreach ($container->childNodes as $child) {
            $output .= $dom->saveHTML($child);
        }

        $output = trim($output);

        return $output === '' ? null : $output;
    }

    private static function cleanNode(DOMNode $node): void
    {
        $children = [];
        foreach ($node->childNodes as $child) {
            $children[] = $child;
        }

        foreach ($children as $child) {
            if ($child->nodeType === XML_COMMENT_NODE) {
                $node->removeChild($child);

                continue;
            }

            if ($child instanceof DOMElement) {
                $tag = strtolower($child->tagName);

                // Drop dangerous container elements and their inner content completely
                if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'input', 'textarea', 'button', 'meta', 'link', 'base'], true)) {
                    $node->removeChild($child);

                    continue;
                }

                self::cleanNode($child);

                if (! in_array($tag, self::ALLOWED_TAGS, true)) {
                    // Unwrap disallowed formatting tags while preserving their sanitized text/children
                    while ($child->firstChild) {
                        $node->insertBefore($child->firstChild, $child);
                    }
                    $node->removeChild($child);

                    continue;
                }

                self::cleanAttributes($child, $tag);
            }
        }
    }

    private static function cleanAttributes(DOMElement $element, string $tag): void
    {
        $attrNames = [];
        foreach ($element->attributes as $attr) {
            $attrNames[] = $attr->nodeName;
        }

        foreach ($attrNames as $attrName) {
            if ($tag === 'a' && strtolower($attrName) === 'href') {
                $href = trim($element->getAttribute($attrName));
                if (self::isSafeUrl($href)) {
                    $element->setAttribute('href', $href);
                    $element->setAttribute('rel', 'noopener noreferrer');
                    $element->setAttribute('target', '_blank');

                    continue;
                }
            }

            $element->removeAttribute($attrName);
        }
    }

    private static function isSafeUrl(string $url): bool
    {
        if ($url === '') {
            return false;
        }

        $decoded = html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $normalized = preg_replace('/[\x00-\x20\x7f]+/', '', strtolower($decoded)) ?? '';

        return str_starts_with($normalized, 'https://')
            || str_starts_with($normalized, 'http://')
            || str_starts_with($normalized, 'mailto:');
    }
}
