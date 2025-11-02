export function processHtml(entry, assets = {}) {
  const { styles = [], scripts = [] } = assets;

  // Inline styles
  const styleTags = styles.map((content) => `<style>${content}</style>`).join("\n");

  // Inline scripts
  const scriptTags = scripts.map((content) => `<script>${content}</script>`).join("\n");

  return {
    styles: styleTags,
    scripts: scriptTags,
    body: entry,
  };
}
