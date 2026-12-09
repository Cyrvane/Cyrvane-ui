function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function wrap(token: string, className: string): string {
  return `<span class="${className}">${escapeHtml(token)}</span>`;
}

const TS_KEYWORDS =
  /\b(?:import|export|from|const|let|var|function|class|interface|type|enum|return|if|else|for|while|switch|case|break|continue|new|await|async|typeof|instanceof|extends|implements|public|private|protected|readonly|static|as|of|in|void|null|undefined|true|false)\b/g;

function highlightTypeScript(source: string): string {
  const parts: string[] = [];
  const tokenizer =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b[A-Za-z_$][\w$]*\b)|([{}()[\].,;:=<>!?|&+\-*/%]+)|(\s+)|([\s\S])/g;

  for (const match of source.matchAll(tokenizer)) {
    const token = match[0];
    if (match[1] !== undefined) {
      parts.push(wrap(token, 'tok-comment'));
      continue;
    }
    if (match[2] !== undefined) {
      parts.push(wrap(token, 'tok-string'));
      continue;
    }
    if (match[3] !== undefined) {
      TS_KEYWORDS.lastIndex = 0;
      if (TS_KEYWORDS.test(token)) {
        parts.push(wrap(token, 'tok-keyword'));
      } else if (/^[A-Z]/.test(token)) {
        parts.push(wrap(token, 'tok-type'));
      } else {
        parts.push(wrap(token, 'tok-plain'));
      }
      continue;
    }
    if (match[4] !== undefined) {
      parts.push(wrap(token, 'tok-punct'));
      continue;
    }
    if (match[5] !== undefined) {
      parts.push(escapeHtml(token));
      continue;
    }
    parts.push(wrap(token, 'tok-plain'));
  }

  return parts.join('');
}

// Each tokenizer ends with a single-character case, so text it does not recognize, such as a
// lone slash, is kept instead of skipped.
function highlightHtml(source: string): string {
  const parts: string[] = [];
  const tokenizer =
    /(<\/?)([A-Za-z][\w.-]*)|(\/?>)|(\s+)|(\[?\(?\*?(?:[(.)\w:-]+)?\)?\]?=)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\[?\(?\*?(?:[(.)\w:-]+)?\)?\])|([^\s<>"'=\/]+)|([\s\S])/g;

  for (const match of source.matchAll(tokenizer)) {
    const token = match[0];
    if (match[1] !== undefined && match[2] !== undefined) {
      parts.push(wrap(match[1], 'tok-punct'));
      parts.push(wrap(match[2], 'tok-tag'));
      continue;
    }
    if (match[3] !== undefined) {
      parts.push(wrap(token, 'tok-punct'));
      continue;
    }
    if (match[4] !== undefined) {
      parts.push(escapeHtml(token));
      continue;
    }
    if (match[5] !== undefined) {
      parts.push(wrap(token, 'tok-attr'));
      continue;
    }
    if (match[6] !== undefined) {
      parts.push(wrap(token, 'tok-string'));
      continue;
    }
    if (match[7] !== undefined) {
      parts.push(wrap(token, 'tok-attr'));
      continue;
    }
    parts.push(wrap(token, 'tok-plain'));
  }

  return parts.join('');
}

function highlightBash(source: string): string {
  const parts: string[] = [];
  const lines = source.split('\n');

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line === undefined) {
      continue;
    }
    if (index > 0) {
      parts.push('\n');
    }
    const trimmedStart = line.match(/^\s*/);
    let rest = line;
    if (trimmedStart !== null && trimmedStart[0].length > 0) {
      parts.push(escapeHtml(trimmedStart[0]));
      rest = line.slice(trimmedStart[0].length);
    }
    if (rest.startsWith('#')) {
      parts.push(wrap(rest, 'tok-comment'));
      continue;
    }
    const tokenizer =
      /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:npm|npx|pnpm|yarn|ng|cd|mkdir|rm|cp|mv|sudo|export|echo)\b)|([|&;]+)|(\s+)|([^\s"'|&;]+)|([\s\S])/g;
    let commandSeen = false;
    for (const match of rest.matchAll(tokenizer)) {
      const token = match[0];
      if (match[1] !== undefined) {
        parts.push(wrap(token, 'tok-string'));
        continue;
      }
      if (match[2] !== undefined) {
        parts.push(wrap(token, 'tok-keyword'));
        commandSeen = true;
        continue;
      }
      if (match[3] !== undefined) {
        parts.push(wrap(token, 'tok-punct'));
        commandSeen = false;
        continue;
      }
      if (match[4] !== undefined) {
        parts.push(escapeHtml(token));
        continue;
      }
      if (!commandSeen) {
        parts.push(wrap(token, 'tok-tag'));
        commandSeen = true;
      } else {
        parts.push(wrap(token, 'tok-plain'));
      }
    }
  }

  return parts.join('');
}

function highlightCss(source: string): string {
  const parts: string[] = [];
  const tokenizer =
    /(\/\*[\s\S]*?\*\/)|(@[A-Za-z-]+)|([{}:;,])|([.#][A-Za-z_-][\w-]*)|([A-Za-z_-][\w-]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|([^\s{}:;,/"'#.]+)|(\s+)|([\s\S])/g;

  for (const match of source.matchAll(tokenizer)) {
    const token = match[0];
    if (match[1] !== undefined) {
      parts.push(wrap(token, 'tok-comment'));
      continue;
    }
    if (match[2] !== undefined) {
      parts.push(wrap(token, 'tok-keyword'));
      continue;
    }
    if (match[3] !== undefined) {
      parts.push(wrap(token, 'tok-punct'));
      continue;
    }
    if (match[4] !== undefined) {
      parts.push(wrap(token, 'tok-attr'));
      continue;
    }
    if (match[5] !== undefined) {
      parts.push(wrap(token, 'tok-tag'));
      continue;
    }
    if (match[6] !== undefined) {
      parts.push(wrap(token, 'tok-string'));
      continue;
    }
    if (match[7] !== undefined) {
      parts.push(wrap(token, 'tok-plain'));
      continue;
    }
    parts.push(escapeHtml(token));
  }

  return parts.join('');
}

export function highlightCode(source: string, language: string): string {
  const normalized = language.trim().toLowerCase();
  if (
    normalized === 'ts' ||
    normalized === 'typescript' ||
    normalized === 'js' ||
    normalized === 'javascript'
  ) {
    return highlightTypeScript(source);
  }
  if (normalized === 'html' || normalized === 'angular') {
    return highlightHtml(source);
  }
  if (normalized === 'bash' || normalized === 'shell' || normalized === 'sh') {
    return highlightBash(source);
  }
  if (normalized === 'css' || normalized === 'scss') {
    return highlightCss(source);
  }
  return escapeHtml(source);
}
