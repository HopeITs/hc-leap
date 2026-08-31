import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../src/utils/escapeHtml';

test('profile names cannot terminate the print document title or create markup', () => {
  const malicious = '</title><script>alert("test")</script><title>';
  const escaped = escapeHtml(malicious);
  assert.equal(escaped, '&lt;/title&gt;&lt;script&gt;alert(&quot;test&quot;)&lt;/script&gt;&lt;title&gt;');
  assert.equal(escaped.includes('<'),false);
});
test('print titles preserve Arabic and encode ampersands without introducing entities', () => {
  assert.equal(escapeHtml("يوسف & Friends' <Notes>"), 'يوسف &amp; Friends&#39; &lt;Notes&gt;');
  assert.equal(escapeHtml('&lt;/title&gt;'), '&amp;lt;/title&amp;gt;');
});
