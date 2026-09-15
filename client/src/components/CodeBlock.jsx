export default function CodeBlock({ code }) {
  if (!code?.trim()) return null;

  const lines = code.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');

  return (
    <figure className="code-block">
      <pre className="code-block-pre" tabIndex={0}>
        <code>
          {lines.map((line, index) => (
            <span className="code-line" key={`${index}-${line.slice(0, 12)}`}>
              <span className="code-gutter" aria-hidden="true">
                {index + 1}
              </span>
              <span className="code-content">{line || ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

/** Use asCode only for questions that include a code snippet */
export function OptionText({ text, asCode = false }) {
  const value = text ?? '';

  if (asCode || value.includes('\n')) {
    return <span className="option-code">{value}</span>;
  }

  return <span>{value}</span>;
}
