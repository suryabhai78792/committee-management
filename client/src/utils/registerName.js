const segments = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('hi', {granularity:'grapheme'}) : null;

export function registerName(name) {
    // Preserve the complete name on engines without Unicode segmentation.
    if (!segments) return name;
    let count = 0;
    for (const {index} of segments.segment(name)) {
        if (++count > 12) return name.slice(0,index) + '...';
    }
    return name;
}
