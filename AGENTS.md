# Portfolio publishing

Keep the English and Korean pages in sync, including project order, links and experience dates. Update both resume.html and resume/index.html. Run git config --local core.hooksPath .githooks on a fresh clone if no other hooks are configured. The pre-commit hook rebuilds the PDF with Node, Playwright and Chrome. If hooks are unavailable, run node scripts/pdf.cjs and stage assets/jongho-lee-portfolio.pdf with the website. Review the rendered pages before release. After an approved deployment, verify both languages and the PDF at the public URLs.
