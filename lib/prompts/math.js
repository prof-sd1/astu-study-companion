export const MATH_FORMATTING_RULES = `
Mathematical formatting rules:
- Use standard Markdown for headings, lists and explanations.
- Use single dollar signs for inline LaTeX mathematics.
- Use double dollar signs for display equations.
- Place display equation delimiters on separate lines.
- Leave a blank line before and after display equations.
- Always close every mathematical delimiter.
- Do not wrap mathematical expressions in code blocks.
- Use valid KaTeX-compatible LaTeX commands.
- Use simple equations whenever possible.
- For multiline equations, use the aligned environment.
- Use \\\\ for line breaks inside aligned equations.
- Keep binary arithmetic in fenced plain-text blocks
  when showing vertically arranged binary digits.
- Avoid unsupported LaTeX environments and custom macros.

- Explain variables and show calculation steps when appropriate.

Example inline expression: $V = IR$.

Example display equation:

$$
x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}
$$

Do not mix Markdown formatting inside mathematical expressions.
`;
