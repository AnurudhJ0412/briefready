/**
 * BriefReady — Export & Clipboard Formatting Helpers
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

  function formatFullMarkdown(state) {
    const lines = [];
    lines.push(`# ${state.brief.projectTitle || 'Project Brief Review'}`);
    lines.push('');
    lines.push(`**Readiness:** ${state.readiness.label} (${state.confirmed.length} confirmed, ${state.unclear.length} unclear, ${state.missing.length} missing)`);
    lines.push('');

    lines.push('## Original Request (Quoted)');
    lines.push(quoteBlock(state.originalText));
    lines.push('');

    lines.push('## 1. Confirmed Requirements');
    if (state.confirmed.length === 0) {
      lines.push('- None explicitly confirmed yet — To be confirmed');
    } else {
      state.confirmed.forEach((item) => {
        lines.push(`- **[Confirmed · ${item.category}]** ${item.summary} *(quoted: "${item.quote}")*`);
      });
    }
    lines.push('');

    lines.push('## 2. Unclear Wording & Vague Terms');
    if (state.unclear.length === 0) {
      lines.push('- No vague terms flagged.');
    } else {
      state.unclear.forEach((item) => {
        lines.push(`- **[Unclear · ${item.category}]** "${item.quote}" — ${item.reason}`);
      });
    }
    lines.push('');

    lines.push('## 3. Missing Decisions');
    if (state.missing.length === 0) {
      lines.push('- All core scoping dimensions appear addressed.');
    } else {
      state.missing.forEach((item) => {
        lines.push(`- **[Missing · ${item.category}]** ${item.title} — ${item.impact}`);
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
    lines.push(formatClientMessage(state.questions, true));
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

  function formatClientMessage(questions, includeGreeting) {
    const active = (questions || []).filter((q) => q.included !== false && q.text.trim());
    if (active.length === 0) {
      return 'No client questions selected.';
    }
    const body = active
      .map((q, idx) => `${idx + 1}. [${q.priority}] ${q.text.trim()}`)
      .join('\n');

    if (!includeGreeting) return body;

    return [
      'Thanks for sending over your project request! Before I put together an accurate scope, timeline, and quote, could you clarify a few quick points so we are aligned on every detail?',
      '',
      body,
      '',
      'Once you confirm these items, I can finalize the project brief and share next steps.'
    ].join('\n');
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

  function downloadMarkdown(filename, content) {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.Exporter = {
    formatFullMarkdown,
    formatDraftBriefMarkdown,
    formatChecklistMarkdown,
    formatClientMessage,
    copyToClipboard,
    downloadMarkdown
  };
})(window);
