/**
 * BriefReady — Export, Clipboard & Standalone Client Form Helpers
 */
(function (global) {
  'use strict';

  function quoteBlock(text) {
    if (!text) return '> (No original request provided)';
    return text
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n');
  }

  function formatFullMarkdown(state, senderProfile) {
    const lines = [];
    lines.push(`# ${state.brief.projectTitle || 'Project Brief Review'}`);
    lines.push('');
    if (senderProfile && senderProfile.name && senderProfile.name !== 'Guest User') {
      const studioPart = senderProfile.studio ? ` (${senderProfile.studio})` : '';
      lines.push(`**Prepared by:** ${senderProfile.name}${studioPart}`);
    }
    lines.push(
      `**Completeness & Risk:** ${state.readiness.label} ` +
      `(${state.confirmed.length} confirmed, ${state.unclear.length} unclear, ${state.missing.length} missing)`
    );
    lines.push('');

    lines.push('## Original Request (Quoted)');
    lines.push(quoteBlock(state.originalText));
    lines.push('');

    if (state.threadDiffs && state.threadDiffs.length > 0) {
      lines.push('## Thread Revision Diffs');
      state.threadDiffs.forEach((d) => {
        lines.push(`- **[${d.type.toUpperCase()} · Msg #${d.messageIndex}]** ${d.title} — ${d.detail}`);
      });
      lines.push('');
    }

    lines.push('## 1. Confirmed Requirements');
    if (state.confirmed.length === 0) {
      lines.push('- None explicitly confirmed yet — To be confirmed');
    } else {
      state.confirmed.forEach((item) => {
        const src = item.messageIndex ? ` · Msg #${item.messageIndex}` : '';
        lines.push(`- **[Confirmed · ${item.category}${src}]** ${item.summary} *(quoted: "${item.quote}")*`);
      });
    }
    lines.push('');

    lines.push('## 2. Unclear Wording & Vague Terms');
    if (state.unclear.length === 0) {
      lines.push('- No vague terms flagged.');
    } else {
      state.unclear.forEach((item) => {
        const src = item.messageIndex ? ` · Msg #${item.messageIndex}` : '';
        lines.push(`- **[Unclear · ${item.category}${src}]** "${item.quote}" — ${item.reason}`);
      });
    }
    lines.push('');

    lines.push('## 3. Missing Decisions');
    if (state.missing.length === 0) {
      lines.push('- All core scoping dimensions appear addressed.');
    } else {
      state.missing.forEach((item) => {
        lines.push(`- **[Missing · ${item.risk || 'Medium'} Risk · ${item.category}]** ${item.title} — ${item.impact}`);
      });
    }
    lines.push('');

    lines.push('## 4. Draft Project Brief');
    lines.push(`- **Overview:** ${state.brief.overview}`);
    lines.push(`- **Deliverables & Pages:**\n  ${indentLines(state.brief.deliverablesAndPages)}`);
    lines.push(`- **Confirmed Features:**\n  ${indentLines(state.brief.confirmedFeatures)}`);
    lines.push(`- **Timeline & Milestones:**\n  ${indentLines(state.brief.timelineAndMilestones)}`);
    lines.push(`- **Budget & Commercials:**\n  ${indentLines(state.brief.budgetAndCommercials)}`);
    lines.push(`- **Responsibilities & Assets:**\n  ${indentLines(state.brief.responsibilitiesAndAssets)}`);
    lines.push(`- **Technical & Hosting Constraints:**\n  ${indentLines(state.brief.technicalConstraints)}`);
    lines.push(`- **Definition of Done:**\n  ${indentLines(state.brief.definitionOfDone)}`);
    lines.push('');

    lines.push('## 5. Deliverables Checklist');
    lines.push(formatChecklistMarkdown(state.checklist));
    lines.push('');

    lines.push('## 6. Questions for the Client');
    lines.push(formatClientMessage(state.questions, true, 'plain'));
    lines.push('');

    return lines.join('\n');
  }

  function formatDraftBriefMarkdown(state) {
    const b = state.brief;
    return [
      `# ${b.projectTitle}`,
      '',
      b.overview,
      '',
      '### Deliverables & Pages',
      b.deliverablesAndPages,
      '',
      '### Confirmed Features',
      b.confirmedFeatures,
      '',
      '### Timeline & Milestones',
      b.timelineAndMilestones,
      '',
      '### Budget & Commercials',
      b.budgetAndCommercials,
      '',
      '### Responsibilities & Assets',
      b.responsibilitiesAndAssets,
      '',
      '### Technical & Hosting Constraints',
      b.technicalConstraints,
      '',
      '### Definition of Done',
      b.definitionOfDone,
      '',
      '### Original Client Request (Quoted)',
      quoteBlock(state.originalText)
    ].join('\n');
  }

  function formatChecklistMarkdown(checklist) {
    if (!checklist || checklist.length === 0) return '- [ ] To be confirmed';
    return checklist
      .map((item) => `- [${item.checked ? 'x' : ' '}] [${item.status}] ${item.text}`)
      .join('\n');
  }

  function formatClientMessage(questions, includeGreeting, formatMode, senderProfile) {
    const active = (questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
    if (active.length === 0) {
      return 'No open client questions selected.';
    }
    const isMd = formatMode === 'markdown';
    const body = active
      .map((q, idx) => {
        const tag = isMd ? `**[${q.priority}]**` : `[${q.priority}]`;
        return `${idx + 1}. ${tag} ${q.text.trim()}`;
      })
      .join('\n');

    if (!includeGreeting) return body;

    const sigParts = [];
    if (senderProfile && senderProfile.name && senderProfile.name !== 'Guest User') sigParts.push(senderProfile.name);
    if (senderProfile && senderProfile.studio) sigParts.push(senderProfile.studio);
    const signOff = sigParts.length > 0 ? `\nBest regards,\n${sigParts.join(' · ')}` : '';

    return [
      'Thanks for sending over your project request! Before I lock in the final scope, timeline, and quote, could you confirm these quick details?',
      '',
      body,
      '',
      'You can reply with numbered answers (1, 2, 3...) and I will update the project brief right away.' + (signOff ? `\n${signOff}` : '')
    ].join('\n');
  }

  function generateStandaloneClientFormHtml(payload) {
    const safeTitle = escapeHtml(payload.title || 'Project Clarification Form');
    const safeQuote = escapeHtml(payload.quote || '');
    const questionsHtml = (payload.q || []).map((q, idx) => `
      <div class="q-card">
        <div class="q-meta"><span class="badge">${escapeHtml(q.p || 'P2')}</span> Question ${idx + 1}</div>
        <label class="q-label" for="ans-${idx}">${escapeHtml(q.t)}</label>
        <textarea id="ans-${idx}" data-num="${idx + 1}" rows="2" placeholder="Type your answer here..."></textarea>
      </div>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle} — Client Clarification</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f4f3ef; color: #17202a; margin: 0; padding: 24px; line-height: 1.5; }
  .wrap { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e2dfd7; border-radius: 12px; padding: 24px; }
  h1 { margin: 0 0 6px; font-size: 20px; }
  .sub { color: #525d6b; font-size: 13.5px; margin: 0 0 16px; }
  blockquote { margin: 0 0 20px; padding: 10px 14px; background: #faf9f6; border-left: 4px solid #17202a; border-radius: 6px; font-size: 13px; white-space: pre-wrap; }
  .q-card { border: 1px solid #e2dfd7; border-radius: 8px; padding: 12px; margin-bottom: 12px; background: #faf9f6; }
  .q-meta { font-size: 12px; font-weight: 700; color: #525d6b; margin-bottom: 4px; }
  .badge { background: #fee2e2; color: #991b1b; padding: 1px 6px; border-radius: 4px; margin-right: 6px; }
  .q-label { display: block; font-weight: 600; margin-bottom: 6px; font-size: 14px; }
  textarea { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid #cbc6ba; border-radius: 6px; font: inherit; }
  button { background: #1d4ed8; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 14px; }
  pre { background: #f1f5f9; padding: 12px; border-radius: 8px; white-space: pre-wrap; font-size: 13px; display: none; margin-top: 14px; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${safeTitle}</h1>
    <p class="sub">Please answer the open "To be confirmed" items below, then click <strong>Generate &amp; Copy Reply</strong> and send it back.</p>
    ${safeQuote ? `<blockquote>${safeQuote}</blockquote>` : ''}
    ${questionsHtml}
    <button type="button" onclick="generateReply()">Generate &amp; Copy Reply</button>
    <span id="status" style="margin-left: 10px; font-size: 13px; color: #065f46;"></span>
    <pre id="out"></pre>
  </div>
  <script>
    function generateReply() {
      var areas = document.querySelectorAll('textarea[data-num]');
      var lines = ['Here are our answers to your clarification questions:', ''];
      areas.forEach(function (el) {
        var val = (el.value || '').trim();
        if (val) lines.push(el.dataset.num + '. ' + val);
      });
      var text = lines.join('\\n');
      var out = document.getElementById('out');
      out.textContent = text;
      out.style.display = 'block';
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
          document.getElementById('status').textContent = 'Copied to clipboard!';
        }).catch(function () {});
      }
    }
  <\/script>
</body>
</html>`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function indentLines(text) {
    return (text || 'To be confirmed').replace(/\n/g, '\n  ');
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below
      }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadMarkdown(filename, content) {
    downloadFile(filename, content, 'text/markdown;charset=utf-8');
  }

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.Exporter = {
    formatFullMarkdown,
    formatDraftBriefMarkdown,
    formatChecklistMarkdown,
    formatClientMessage,
    generateStandaloneClientFormHtml,
    copyToClipboard,
    downloadFile,
    downloadMarkdown
  };
})(window);
