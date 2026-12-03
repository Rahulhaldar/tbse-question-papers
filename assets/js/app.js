(() => {
  const DATA_URL = 'data/papers.json';

  const state = {
    papers: [],
    classFilter: 'All',
    yearFilter: 'All',
    subjectFilter: 'All',
    examTypeFilter: 'All',
    sortBy: 'year-desc',
    viewMode: 'table',
    searchQuery: '',
    activePaper: null,
    pdfDoc: null,
    zoomFactor: 1,
    renderToken: 0
  };

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdfjs/pdf.worker.min.js';
  }

  const els = {
    headerCountText: document.getElementById('headerCountText'),
    totalPapersCount: document.getElementById('totalPapersCount'),
    totalSizeText: document.getElementById('totalSizeText'),
    cardClass10Count: document.getElementById('cardClass10Count'),
    cardClass12Count: document.getElementById('cardClass12Count'),
    yearsListText: document.getElementById('yearsListText'),
    sessionCountText: document.getElementById('sessionCountText'),
    latestYearBadge: document.getElementById('latestYearBadge'),
    latestPapersGrid: document.getElementById('latestPapersGrid'),
    viewLatestAllBtn: document.getElementById('viewLatestAllBtn'),
    papersContainer: document.getElementById('papersContainer'),
    resultsSummary: document.getElementById('resultsSummary'),
    tabAllCount: document.getElementById('tabAllCount'),
    tab10Count: document.getElementById('tab10Count'),
    tab12Count: document.getElementById('tab12Count'),
    searchInput: document.getElementById('searchInput'),
    searchKbdHint: document.getElementById('searchKbdHint'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    yearFilter: document.getElementById('yearFilter'),
    subjectFilter: document.getElementById('subjectFilter'),
    sortFilter: document.getElementById('sortFilter'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    emptyState: document.getElementById('emptyState'),
    emptyStateTitle: document.getElementById('emptyStateTitle'),
    emptyStateMessage: document.getElementById('emptyStateMessage'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    tabButtons: document.querySelectorAll('[data-class-filter]'),
    sessionPills: document.querySelectorAll('[data-exam-filter]'),
    viewButtons: document.querySelectorAll('[data-view-mode]'),
    classRows: document.querySelectorAll('[data-select-class]'),
    navClassLinks: document.querySelectorAll('[data-nav-class]'),
    pdfModal: document.getElementById('pdfModal'),
    pdfFrame: document.getElementById('pdfFrame'),
    pdfStatus: document.getElementById('pdfStatus'),
    pdfPagesContainer: document.getElementById('pdfPagesContainer'),
    viewerPageInfo: document.getElementById('viewerPageInfo'),
    zoomOutBtn: document.getElementById('zoomOutBtn'),
    zoomInBtn: document.getElementById('zoomInBtn'),
    zoomFitBtn: document.getElementById('zoomFitBtn'),
    zoomLabel: document.getElementById('zoomLabel'),
    modalTitle: document.getElementById('modalTitle'),
    modalFilename: document.getElementById('modalFilename'),
    modalBadges: document.getElementById('modalBadges'),
    modalCopyBtn: document.getElementById('modalCopyBtn'),
    modalCopyText: document.getElementById('modalCopyText'),
    modalNewTabBtn: document.getElementById('modalNewTabBtn'),
    modalDownloadBtn: document.getElementById('modalDownloadBtn')
  };

  const ICONS = {
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    external: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    languages: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>',
    book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    math: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>',
    bio: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/></svg>',
    science: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 9V3"/><path d="M14 9V3"/><path d="M5.5 20h13a1.5 1.5 0 0 0 1.28-2.28L14 9H10L4.22 17.72A1.5 1.5 0 0 0 5.5 20Z"/></svg>',
    globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
    cpu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>'
  };

  function subjectIconSvg(subject) {
    const s = String(subject).toLowerCase();
    if (s.includes('math')) return ICONS.math;
    if (s.includes('biology')) return ICONS.bio;
    if (s.includes('physics') || s.includes('chemistry')) return ICONS.science;
    if (s.includes('social')) return ICONS.globe;
    if (s.includes('bengali')) return ICONS.languages;
    if (s.includes('it') || s.includes('vocational') || s.includes('computer')) return ICONS.cpu;
    return ICONS.book;
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatTotalBytes(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function sessionBadgeClass(examType) {
    if (examType === 'Even') return 'session-even';
    if (examType === 'Odd') return 'session-odd';
    return 'session-other';
  }

  function sessionDotClass(examType) {
    if (examType === 'Even') return 'dot-even';
    if (examType === 'Odd') return 'dot-odd';
    return 'dot-other';
  }

  function sessionLabel(paper) {
    if (paper.examType === 'Even') return 'Even';
    if (paper.examType === 'Odd') return 'Odd';
    return paper.examDetail || 'Other';
  }

  function populateDynamicFilters() {
    const years = [...new Set(state.papers.map((p) => p.year))].sort((a, b) => b - a);
    const subjects = [...new Set(state.papers.map((p) => p.subject))].sort((a, b) => a.localeCompare(b));

    els.yearFilter.innerHTML =
      '<option value="All">All Years</option>' +
      years.map((y) => `<option value="${y}">${y}</option>`).join('');

    els.subjectFilter.innerHTML =
      '<option value="All">All Subjects</option>' +
      subjects.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  }

  function renderStats() {
    const total = state.papers.length;
    const c10 = state.papers.filter((p) => p.class === 'Class 10').length;
    const c12 = state.papers.filter((p) => p.class === 'Class 12').length;
    const years = [...new Set(state.papers.map((p) => p.year))].sort((a, b) => a - b);
    const totalBytes = state.papers.reduce((sum, p) => sum + (Number(p.fileSize) || 0), 0);
    const evenCount = state.papers.filter((p) => p.examType === 'Even').length;
    const oddCount = state.papers.filter((p) => p.examType === 'Odd').length;

    els.headerCountText.textContent = `${total} PDFs indexed`;
    els.totalPapersCount.textContent = String(total);
    els.totalSizeText.textContent = formatTotalBytes(totalBytes);
    els.cardClass10Count.textContent = `${c10} ${c10 === 1 ? 'paper' : 'papers'}`;
    els.cardClass12Count.textContent = `${c12} ${c12 === 1 ? 'paper' : 'papers'}`;
    els.yearsListText.textContent = years.length ? years.join(', ') : 'None';
    els.sessionCountText.textContent = `${evenCount} Even · ${oddCount} Odd`;

    els.tabAllCount.textContent = String(total);
    els.tab10Count.textContent = String(c10);
    els.tab12Count.textContent = String(c12);
  }

  function renderLatest() {
    if (state.papers.length === 0) {
      els.latestPapersGrid.innerHTML = '<p class="results-summary">No papers indexed yet.</p>';
      return;
    }

    const latestYear = Math.max(...state.papers.map((p) => Number(p.year) || 0));
    els.latestYearBadge.textContent = `${latestYear} Examination`;

    const latest = state.papers
      .filter((p) => Number(p.year) === latestYear)
      .sort((a, b) => a.subject.localeCompare(b.subject) || String(a.paperCode).localeCompare(String(b.paperCode)))
      .slice(0, 4);

    els.latestPapersGrid.innerHTML = latest
      .map(
        (paper) => `
      <article class="latest-tile">
        <div class="latest-tile-top">
          <div>
            <h3 class="latest-tile-title">${escapeHtml(paper.subject)}</h3>
            <p class="latest-tile-sub">${escapeHtml(paper.subjectNote || `${paper.class} · ${sessionLabel(paper)}`)}${paper.subjectNote ? ` · ${escapeHtml(sessionLabel(paper))}` : ''}</p>
          </div>
          <span class="session-badge ${sessionBadgeClass(paper.examType)}">
            <span class="dot ${sessionDotClass(paper.examType)}" aria-hidden="true"></span>
            ${escapeHtml(sessionLabel(paper))}
          </span>
        </div>
        <div class="latest-tile-bottom">
          <span class="code-chip">${escapeHtml(paper.paperCode ? `Code ${paper.paperCode}` : String(paper.year))}</span>
          <div class="icon-actions">
            <button type="button" class="icon-btn" data-preview-id="${escapeHtml(paper.id)}" aria-label="Preview ${escapeHtml(paper.filename)}" title="Preview PDF">
              ${ICONS.eye}
            </button>
            <a href="${escapeHtml(paper.pdfPath)}" target="_blank" rel="noopener noreferrer" class="icon-btn" aria-label="Open ${escapeHtml(paper.filename)} in new tab" title="Open in new tab">
              ${ICONS.external}
            </a>
            <a href="${escapeHtml(paper.pdfPath)}" download="${escapeHtml(paper.filename)}" class="icon-btn" aria-label="Download ${escapeHtml(paper.filename)}" title="Download PDF">
              ${ICONS.download}
            </a>
          </div>
        </div>
      </article>
    `
      )
      .join('');
  }

  function getFilteredAndSortedPapers() {
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.papers.filter((paper) => {
      if (state.classFilter !== 'All' && paper.class !== state.classFilter) return false;
      if (state.yearFilter !== 'All' && String(paper.year) !== state.yearFilter) return false;
      if (state.subjectFilter !== 'All' && paper.subject !== state.subjectFilter) return false;
      if (state.examTypeFilter !== 'All' && paper.examType !== state.examTypeFilter) return false;

      if (q) {
        const haystack = [
          paper.class,
          paper.year,
          paper.subject,
          paper.subjectNote,
          paper.examType,
          paper.examDetail,
          paper.paperCode,
          paper.filename
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === 'year-asc') {
        return a.year - b.year || a.subject.localeCompare(b.subject);
      }
      if (state.sortBy === 'subject-asc') {
        return a.subject.localeCompare(b.subject) || b.year - a.year;
      }
      if (state.sortBy === 'code-asc') {
        return String(a.paperCode || 'ZZZ').localeCompare(String(b.paperCode || 'ZZZ')) || b.year - a.year;
      }
      return (
        b.year - a.year ||
        a.subject.localeCompare(b.subject) ||
        String(a.paperCode).localeCompare(String(b.paperCode))
      );
    });

    return filtered;
  }

  function hasActiveFilters() {
    return (
      state.classFilter !== 'All' ||
      state.yearFilter !== 'All' ||
      state.subjectFilter !== 'All' ||
      state.examTypeFilter !== 'All' ||
      state.searchQuery.trim() !== ''
    );
  }

  function renderTableHtml(papers) {
    const rows = papers
      .map(
        (paper) => `
      <tr>
        <td>
          <div class="subject-cell">
            <span class="subject-icon-box" aria-hidden="true">${subjectIconSvg(paper.subject)}</span>
            <div>
              <div class="subject-title">${escapeHtml(paper.subject)}</div>
              <div class="subject-sub">${escapeHtml(paper.subjectNote || `${paper.class} Board Paper`)}</div>
              <div class="subject-filename">${escapeHtml(paper.filename)}</div>
            </div>
          </div>
        </td>
        <td data-label="Class">${escapeHtml(paper.class)}</td>
        <td data-label="Year" class="year-cell">${escapeHtml(paper.year)}</td>
        <td data-label="Session">
          <span class="session-badge ${sessionBadgeClass(paper.examType)}">
            <span class="dot ${sessionDotClass(paper.examType)}" aria-hidden="true"></span>
            ${escapeHtml(sessionLabel(paper))}
          </span>
        </td>
        <td data-label="Code" class="mono-cell">${escapeHtml(paper.paperCode || '—')}</td>
        <td data-label="Size" class="mono-cell">${escapeHtml(paper.fileSizeFormatted)}</td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn-table-preview" data-preview-id="${escapeHtml(paper.id)}">
              ${ICONS.eye}
              <span>Preview</span>
            </button>
            <a href="${escapeHtml(paper.pdfPath)}" target="_blank" rel="noopener noreferrer" class="icon-btn" aria-label="Open ${escapeHtml(paper.filename)} in new tab" title="Open in new tab">
              ${ICONS.external}
            </a>
            <a href="${escapeHtml(paper.pdfPath)}" download="${escapeHtml(paper.filename)}" class="icon-btn" aria-label="Download ${escapeHtml(paper.filename)}" title="Download original PDF">
              ${ICONS.download}
            </a>
          </div>
        </td>
      </tr>
    `
      )
      .join('');

    return `
      <div class="ledger-table-wrap">
        <table class="papers-table">
          <thead>
            <tr>
              <th>Subject &amp; File</th>
              <th>Class</th>
              <th>Year</th>
              <th>Session</th>
              <th>Code</th>
              <th>Size</th>
              <th style="text-align:right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderGridHtml(papers) {
    return `
      <div class="papers-grid">
        ${papers
          .map(
            (paper) => `
          <article class="paper-card">
            <div>
              <div class="paper-card-head">
                <span class="subject-icon-box" aria-hidden="true">${subjectIconSvg(paper.subject)}</span>
                <span class="session-badge ${sessionBadgeClass(paper.examType)}">
                  <span class="dot ${sessionDotClass(paper.examType)}" aria-hidden="true"></span>
                  ${escapeHtml(sessionLabel(paper))}
                </span>
              </div>
              <h3 class="paper-card-title">${escapeHtml(paper.subject)}</h3>
              <p class="paper-card-note">${escapeHtml(paper.class)} · ${escapeHtml(paper.year)}${paper.subjectNote ? ` · ${escapeHtml(paper.subjectNote)}` : ''}</p>
              <p class="paper-card-file" title="${escapeHtml(paper.filename)}">${escapeHtml(paper.filename)}</p>
            </div>
            <div class="paper-card-foot">
              <span class="code-chip">${escapeHtml(paper.paperCode ? `Code ${paper.paperCode}` : paper.fileSizeFormatted)}</span>
              <div class="icon-actions">
                <button type="button" class="btn-table-preview" data-preview-id="${escapeHtml(paper.id)}">
                  ${ICONS.eye}
                  <span>Preview</span>
                </button>
                <a href="${escapeHtml(paper.pdfPath)}" download="${escapeHtml(paper.filename)}" class="icon-btn" aria-label="Download ${escapeHtml(paper.filename)}" title="Download PDF">
                  ${ICONS.download}
                </a>
              </div>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;
  }

  function renderLibrary() {
    const filtered = getFilteredAndSortedPapers();
    const total = state.papers.length;

    els.resultsSummary.textContent = `Showing ${filtered.length} of ${total} ${total === 1 ? 'paper' : 'papers'}`;
    els.resetFiltersBtn.hidden = !hasActiveFilters();

    const hasQuery = state.searchQuery.trim() !== '';
    els.clearSearchBtn.hidden = !hasQuery;
    els.searchKbdHint.hidden = hasQuery;

    if (filtered.length === 0) {
      els.papersContainer.innerHTML = '';
      els.emptyState.hidden = false;

      if (state.classFilter === 'Class 12' && state.papers.every((p) => p.class !== 'Class 12')) {
        els.emptyStateTitle.textContent = 'No Class 12 papers uploaded yet';
        els.emptyStateMessage.textContent =
          'Class 12 PDFs have not been added to pdfs/class-12/ yet. Switch to Class 10 or All Papers to browse available exams.';
      } else {
        els.emptyStateTitle.textContent = 'No matching question papers found';
        els.emptyStateMessage.textContent =
          'Try clearing your search query or resetting the active year, subject, or session filters.';
      }
      return;
    }

    els.emptyState.hidden = true;
    els.papersContainer.innerHTML =
      state.viewMode === 'grid' ? renderGridHtml(filtered) : renderTableHtml(filtered);
  }

  function setClassFilter(className) {
    state.classFilter = className;
    els.tabButtons.forEach((btn) => {
      const active = btn.dataset.classFilter === className;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    renderLibrary();
  }

  function setExamTypeFilter(examType) {
    state.examTypeFilter = examType;
    els.sessionPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.examFilter === examType);
    });
    renderLibrary();
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    els.viewButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.viewMode === mode);
    });
    renderLibrary();
  }

  function resetAllFilters() {
    state.classFilter = 'All';
    state.yearFilter = 'All';
    state.subjectFilter = 'All';
    state.examTypeFilter = 'All';
    state.searchQuery = '';

    els.yearFilter.value = 'All';
    els.subjectFilter.value = 'All';
    els.searchInput.value = '';
    setExamTypeFilter('All');
    setClassFilter('All');
  }

  async function renderPdfPages() {
    const pdfDoc = state.pdfDoc;
    if (!pdfDoc) return;

    const token = ++state.renderToken;
    const container = els.pdfPagesContainer;
    container.innerHTML = '';

    const containerWidth = Math.max(container.clientWidth - 24, 260);
    const maxDesktopWidth = Math.min(containerWidth, 920);
    const outputScale = Math.min(window.devicePixelRatio || 1, 2.5);

    els.zoomLabel.textContent = `${Math.round(state.zoomFactor * 100)}%`;
    els.viewerPageInfo.textContent = `${pdfDoc.numPages} ${pdfDoc.numPages === 1 ? 'page' : 'pages'}`;

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      if (token !== state.renderToken) return;

      const page = await pdfDoc.getPage(pageNum);
      if (token !== state.renderToken) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = maxDesktopWidth / baseViewport.width;
      const scale = fitScale * state.zoomFactor;
      const viewport = page.getViewport({ scale });

      const sheet = document.createElement('div');
      sheet.className = 'pdf-page-sheet';

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const label = document.createElement('span');
      label.className = 'pdf-page-label';
      label.textContent = `Page ${pageNum} of ${pdfDoc.numPages}`;

      sheet.appendChild(canvas);
      sheet.appendChild(label);
      container.appendChild(sheet);

      const renderContext = {
        canvasContext: ctx,
        viewport,
        transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null
      };

      await page.render(renderContext).promise;
    }
  }

  async function loadPdfWithPdfJs(pdfPath) {
    const token = ++state.renderToken;
    els.pdfStatus.hidden = false;
    els.pdfFrame.hidden = true;
    els.pdfPagesContainer.hidden = false;
    els.pdfPagesContainer.innerHTML = '';
    els.viewerPageInfo.textContent = 'Loading document...';

    if (!window.pdfjsLib) {
      els.pdfStatus.hidden = true;
      els.pdfPagesContainer.hidden = true;
      els.pdfFrame.hidden = false;
      els.pdfFrame.src = pdfPath;
      els.viewerPageInfo.textContent = 'Browser viewer';
      return;
    }

    try {
      const loadingTask = window.pdfjsLib.getDocument(pdfPath);
      const pdfDoc = await loadingTask.promise;
      if (token !== state.renderToken) {
        pdfDoc.destroy();
        return;
      }
      state.pdfDoc = pdfDoc;
      els.pdfStatus.hidden = true;
      await renderPdfPages();
    } catch {
      if (token !== state.renderToken) return;
      els.pdfStatus.hidden = true;
      els.pdfPagesContainer.hidden = true;
      els.pdfFrame.hidden = false;
      els.pdfFrame.src = pdfPath;
      els.viewerPageInfo.textContent = 'Fallback viewer';
    }
  }

  function openPreview(paperId) {
    const paper = state.papers.find((p) => p.id === paperId);
    if (!paper) return;

    state.activePaper = paper;
    state.zoomFactor = 1;
    els.modalTitle.textContent = `${paper.class} — ${paper.subject} (${paper.year})`;
    els.modalFilename.textContent = `${paper.filename} · Code: ${paper.paperCode || 'N/A'} · ${paper.fileSizeFormatted}`;
    els.modalBadges.innerHTML = `
      <span class="code-chip">${escapeHtml(paper.year)}</span>
      <span class="code-chip">${escapeHtml(paper.class)}</span>
      <span class="session-badge ${sessionBadgeClass(paper.examType)}">
        <span class="dot ${sessionDotClass(paper.examType)}" aria-hidden="true"></span>
        ${escapeHtml(sessionLabel(paper))}
      </span>
    `;
    els.modalNewTabBtn.href = paper.pdfPath;
    els.modalDownloadBtn.href = paper.pdfPath;
    els.modalDownloadBtn.setAttribute('download', paper.filename);
    els.modalCopyText.textContent = 'Copy Link';

    els.pdfModal.hidden = false;
    document.body.style.overflow = 'hidden';
    loadPdfWithPdfJs(paper.pdfPath);
  }

  function closePreview() {
    state.renderToken++;
    if (state.pdfDoc) {
      state.pdfDoc.destroy();
      state.pdfDoc = null;
    }
    els.pdfModal.hidden = true;
    els.pdfPagesContainer.innerHTML = '';
    els.pdfFrame.src = 'about:blank';
    els.pdfFrame.hidden = true;
    state.activePaper = null;
    document.body.style.overflow = '';
  }

  function bindEvents() {
    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderLibrary();
    });

    els.clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      els.searchInput.value = '';
      els.searchInput.focus();
      renderLibrary();
    });

    els.yearFilter.addEventListener('change', (e) => {
      state.yearFilter = e.target.value;
      renderLibrary();
    });

    els.subjectFilter.addEventListener('change', (e) => {
      state.subjectFilter = e.target.value;
      renderLibrary();
    });

    els.sortFilter.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderLibrary();
    });

    els.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => setClassFilter(btn.dataset.classFilter));
    });

    els.sessionPills.forEach((pill) => {
      pill.addEventListener('click', () => setExamTypeFilter(pill.dataset.examFilter));
    });

    els.viewButtons.forEach((btn) => {
      btn.addEventListener('click', () => setViewMode(btn.dataset.viewMode));
    });

    els.classRows.forEach((row) => {
      row.addEventListener('click', () => {
        setClassFilter(row.dataset.selectClass);
        document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
      });
    });

    els.navClassLinks.forEach((link) => {
      link.addEventListener('click', () => {
        setClassFilter(link.dataset.navClass);
      });
    });

    els.viewLatestAllBtn.addEventListener('click', () => {
      if (!state.papers.length) return;
      const latestYear = String(Math.max(...state.papers.map((p) => Number(p.year) || 0)));
      state.yearFilter = latestYear;
      els.yearFilter.value = latestYear;
      renderLibrary();
      document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
    });

    els.modalCopyBtn.addEventListener('click', async () => {
      if (!state.activePaper) return;
      const absoluteUrl = new URL(state.activePaper.pdfPath, window.location.href).href;
      try {
        await navigator.clipboard.writeText(absoluteUrl);
        els.modalCopyText.textContent = 'Copied';
        setTimeout(() => {
          if (state.activePaper) els.modalCopyText.textContent = 'Copy Link';
        }, 1800);
      } catch {
        els.modalCopyText.textContent = 'Copy Link';
      }
    });

    els.resetFiltersBtn.addEventListener('click', resetAllFilters);
    els.emptyResetBtn.addEventListener('click', resetAllFilters);

    els.zoomInBtn.addEventListener('click', () => {
      if (!state.pdfDoc) return;
      state.zoomFactor = Math.min(2.5, Number((state.zoomFactor + 0.25).toFixed(2)));
      renderPdfPages();
    });

    els.zoomOutBtn.addEventListener('click', () => {
      if (!state.pdfDoc) return;
      state.zoomFactor = Math.max(0.5, Number((state.zoomFactor - 0.25).toFixed(2)));
      renderPdfPages();
    });

    els.zoomFitBtn.addEventListener('click', () => {
      if (!state.pdfDoc) return;
      state.zoomFactor = 1;
      renderPdfPages();
    });

    document.addEventListener('click', (e) => {
      const previewBtn = e.target.closest('[data-preview-id]');
      if (previewBtn) {
        openPreview(previewBtn.dataset.previewId);
        return;
      }

      if (e.target.closest('[data-close-modal]')) {
        closePreview();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.pdfModal.hidden) {
        closePreview();
        return;
      }

      if (
        e.key === '/' &&
        els.pdfModal.hidden &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        els.searchInput.focus();
      }
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.papers = Array.isArray(data.papers) ? data.papers : [];
      populateDynamicFilters();
      renderStats();
      renderLatest();
      renderLibrary();
    } catch {
      els.headerCountText.textContent = 'Unavailable';
      els.resultsSummary.textContent = 'Unable to load archive metadata.';
      els.papersContainer.innerHTML = '';
      els.emptyState.hidden = false;
      els.emptyStateTitle.textContent = 'Failed to load question papers';
      els.emptyStateMessage.textContent =
        'Serve the project over HTTP (e.g., python -m http.server) so data/papers.json can be fetched.';
    }
  }

  init();
})();
