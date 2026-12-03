(() => {
  const DATA_URL = 'data/papers.json';

  const state = {
    papers: [],
    classFilter: 'All',
    yearFilter: 'All',
    subjectFilter: 'All',
    examTypeFilter: 'All',
    searchQuery: ''
  };

  const els = {
    totalPapersCount: document.getElementById('totalPapersCount'),
    class10Count: document.getElementById('class10Count'),
    class12Count: document.getElementById('class12Count'),
    yearsCount: document.getElementById('yearsCount'),
    cardClass10Count: document.getElementById('cardClass10Count'),
    cardClass12Count: document.getElementById('cardClass12Count'),
    latestPapersGrid: document.getElementById('latestPapersGrid'),
    papersGrid: document.getElementById('papersGrid'),
    resultsSummary: document.getElementById('resultsSummary'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    yearFilter: document.getElementById('yearFilter'),
    subjectFilter: document.getElementById('subjectFilter'),
    examTypeFilter: document.getElementById('examTypeFilter'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    emptyState: document.getElementById('emptyState'),
    emptyStateTitle: document.getElementById('emptyStateTitle'),
    emptyStateMessage: document.getElementById('emptyStateMessage'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    tabButtons: document.querySelectorAll('[data-class-filter]'),
    classCards: document.querySelectorAll('[data-select-class]'),
    pdfModal: document.getElementById('pdfModal'),
    pdfFrame: document.getElementById('pdfFrame'),
    modalTitle: document.getElementById('modalTitle'),
    modalFilename: document.getElementById('modalFilename'),
    modalBadges: document.getElementById('modalBadges'),
    modalNewTabBtn: document.getElementById('modalNewTabBtn'),
    modalDownloadBtn: document.getElementById('modalDownloadBtn')
  };

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function examBadgeClass(examType) {
    if (examType === 'Odd') return 'badge-odd';
    if (examType === 'Even') return 'badge-even';
    return 'badge-other';
  }

  function examLabel(paper) {
    if (paper.examType === 'Odd') return 'Odd Exam';
    if (paper.examType === 'Even') return 'Even Exam';
    return paper.examDetail || 'Other Exam';
  }

  function buildPaperCard(paper) {
    const detailText = paper.subjectNote
      ? paper.subjectNote
      : `${paper.class} Board Examination`;

    return `
      <article class="paper-card">
        <div>
          <div class="paper-badges">
            <span class="badge badge-year">${escapeHtml(paper.year)}</span>
            <span class="badge badge-class">${escapeHtml(paper.class)}</span>
            <span class="badge ${examBadgeClass(paper.examType)}">${escapeHtml(examLabel(paper))}</span>
          </div>
          <h3 class="paper-title">${escapeHtml(paper.subject)}</h3>
          <p class="paper-detail">${escapeHtml(detailText)}</p>
          <div class="paper-meta">
            <span>Code: <strong>${escapeHtml(paper.paperCode || 'N/A')}</strong></span>
            <span>Size: <strong>${escapeHtml(paper.fileSizeFormatted)}</strong></span>
          </div>
          <p class="paper-filename" title="${escapeHtml(paper.filename)}">${escapeHtml(paper.filename)}</p>
        </div>
        <div class="paper-actions">
          <button type="button" class="btn btn-secondary" data-preview-id="${escapeHtml(paper.id)}">
            Preview
          </button>
          <a href="${escapeHtml(paper.pdfPath)}" download="${escapeHtml(paper.filename)}" class="btn btn-primary">
            Download
          </a>
        </div>
      </article>
    `;
  }

  function populateDynamicFilters() {
    const years = [...new Set(state.papers.map((p) => p.year))].sort((a, b) => b - a);
    const subjects = [...new Set(state.papers.map((p) => p.subject))].sort((a, b) => a.localeCompare(b));

    els.yearFilter.innerHTML = '<option value="All">All Years</option>' +
      years.map((y) => `<option value="${y}">${y}</option>`).join('');

    els.subjectFilter.innerHTML = '<option value="All">All Subjects</option>' +
      subjects.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  }

  function renderStats() {
    const total = state.papers.length;
    const c10 = state.papers.filter((p) => p.class === 'Class 10').length;
    const c12 = state.papers.filter((p) => p.class === 'Class 12').length;
    const years = new Set(state.papers.map((p) => p.year)).size;

    els.totalPapersCount.textContent = String(total);
    els.class10Count.textContent = String(c10);
    els.class12Count.textContent = String(c12);
    els.yearsCount.textContent = String(years);

    els.cardClass10Count.textContent = `${c10} ${c10 === 1 ? 'paper' : 'papers'}`;
    els.cardClass12Count.textContent = `${c12} ${c12 === 1 ? 'paper' : 'papers'}`;
  }

  function renderLatest() {
    const latest = [...state.papers]
      .sort((a, b) => b.year - a.year || a.subject.localeCompare(b.subject))
      .slice(0, 6);

    if (latest.length === 0) {
      els.latestPapersGrid.innerHTML = '<p class="footer-note">No papers available yet.</p>';
      return;
    }

    els.latestPapersGrid.innerHTML = latest.map(buildPaperCard).join('');
  }

  function getFilteredPapers() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.papers.filter((paper) => {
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

  function renderLibrary() {
    const filtered = getFilteredPapers();
    const total = state.papers.length;

    els.resultsSummary.textContent = `Showing ${filtered.length} of ${total} ${total === 1 ? 'paper' : 'papers'}`;
    els.resetFiltersBtn.hidden = !hasActiveFilters();
    els.clearSearchBtn.hidden = state.searchQuery.trim() === '';

    if (filtered.length === 0) {
      els.papersGrid.innerHTML = '';
      els.emptyState.hidden = false;

      if (state.classFilter === 'Class 12' && state.papers.every((p) => p.class !== 'Class 12')) {
        els.emptyStateTitle.textContent = 'No Class 12 papers available yet';
        els.emptyStateMessage.textContent =
          'Class 12 PDFs have not been added to the repository yet. Switch to Class 10 or All Classes to browse available papers.';
      } else {
        els.emptyStateTitle.textContent = 'No matching question papers found';
        els.emptyStateMessage.textContent =
          'Try clearing your search query or adjusting the selected filters.';
      }
      return;
    }

    els.emptyState.hidden = true;
    els.papersGrid.innerHTML = filtered.map(buildPaperCard).join('');
  }

  function setClassFilter(className) {
    state.classFilter = className;
    els.tabButtons.forEach((btn) => {
      const isMatch = btn.dataset.classFilter === className;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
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
    els.examTypeFilter.value = 'All';
    els.searchInput.value = '';
    setClassFilter('All');
  }

  function openPreview(paperId) {
    const paper = state.papers.find((p) => p.id === paperId);
    if (!paper) return;

    els.modalTitle.textContent = `${paper.class} — ${paper.subject} (${paper.year})`;
    els.modalFilename.textContent = `${paper.filename} • Code: ${paper.paperCode || 'N/A'} • ${paper.fileSizeFormatted}`;
    els.modalBadges.innerHTML = `
      <span class="badge badge-year">${escapeHtml(paper.year)}</span>
      <span class="badge badge-class">${escapeHtml(paper.class)}</span>
      <span class="badge ${examBadgeClass(paper.examType)}">${escapeHtml(examLabel(paper))}</span>
    `;
    els.pdfFrame.src = paper.pdfPath;
    els.modalNewTabBtn.href = paper.pdfPath;
    els.modalDownloadBtn.href = paper.pdfPath;
    els.modalDownloadBtn.setAttribute('download', paper.filename);

    els.pdfModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closePreview() {
    els.pdfModal.hidden = true;
    els.pdfFrame.src = 'about:blank';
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

    els.examTypeFilter.addEventListener('change', (e) => {
      state.examTypeFilter = e.target.value;
      renderLibrary();
    });

    els.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => setClassFilter(btn.dataset.classFilter));
    });

    els.classCards.forEach((card) => {
      card.addEventListener('click', () => {
        setClassFilter(card.dataset.selectClass);
        document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
      });
    });

    els.resetFiltersBtn.addEventListener('click', resetAllFilters);
    els.emptyResetBtn.addEventListener('click', resetAllFilters);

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
    } catch (err) {
      els.resultsSummary.textContent = 'Unable to load papers catalog.';
      els.papersGrid.innerHTML = '';
      els.emptyState.hidden = false;
      els.emptyStateTitle.textContent = 'Failed to load question papers';
      els.emptyStateMessage.textContent =
        'If opening locally via file://, serve the folder over HTTP (e.g., python -m http.server) so data/papers.json can be fetched.';
    }
  }

  init();
})();
