for (const container of document.querySelectorAll('[data-filter-set]')) {
  const controls = container.querySelector('[data-controls]');
  const selects = [...controls.querySelectorAll('select')];
  const list = container.querySelector('[data-items]');
  const items = [...list.children].map((element) => ({
    element,
    ...element.dataset,
    styles: JSON.parse(element.dataset.style || '[]')
  }));
  const count = container.querySelector('[data-count]');
  const empty = container.querySelector('[data-empty]');
  const reset = container.querySelector('[data-reset]');
  const more = container.querySelector('[data-more]');
  const pageSize = Number(container.dataset.pageSize) || Infinity;
  const names = new Intl.Collator('en', { sensitivity: 'base' });
  let visibleLimit = pageSize;
  let matches = [];

  function render() {
    const filters = Object.fromEntries(selects.map(({ name, value }) => [name, value]));
    matches = items.filter((item) =>
      (!filters.artist || filters.artist === item.artist) &&
      (!filters.style || item.styles.includes(filters.style)) &&
      (!filters.category || filters.category === item.category)
    );
    if (filters.sort) {
      const direction = filters.sort === 'artist-desc' ? -1 : 1;
      matches.sort((a, b) => direction * names.compare(a.artistName, b.artistName));
    }
    const visible = matches.slice(0, visibleLimit);
    for (const { element } of items) element.hidden = true;
    for (const { element } of visible) {
      element.hidden = false;
      list.append(element);
    }
    reset.hidden = !Object.values(filters).some(Boolean);
    empty.hidden = matches.length > 0;
    if (empty.dataset.emptyAll) {
      empty.textContent = items.length ? 'No products in this category yet.' : empty.dataset.emptyAll;
    } else if (items.length === 0) {
      empty.textContent = 'Tattoo photos are coming soon.';
    } else if (!matches.length && filters.artist && !filters.style) {
      const artist = selects.find(({ name }) => name === 'artist').selectedOptions[0].text;
      empty.textContent = `No tattoos from ${artist} are in the gallery yet.`;
    } else {
      empty.textContent = 'No tattoos match these filters.';
    }
    const productList = 'category' in filters;
    const label = productList ? 'product' : 'tattoo';
    const total = matches.length;
    count.textContent = total
      ? `${visible.length < total ? `Showing ${visible.length} of ` : ''}${total} ${label}${total === 1 ? '' : 's'}`
      : `0 ${label}s`;
    count.classList.toggle('visually-hidden', !total);
    if (more) more.hidden = visible.length >= total;
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    for (const select of selects) {
      const value = params.get(select.name);
      select.value = [...select.options].some((option) => option.value === value) ? value : '';
    }
    visibleLimit = pageSize;
    render();
  }

  function updateUrl() {
    const url = new URL(location.href);
    for (const { name, value } of selects) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    if (location.href !== url.href) history.pushState(null, '', url);
    readUrl();
  }

  controls.addEventListener('change', updateUrl);
  reset.addEventListener('click', () => {
    for (const select of selects) select.value = '';
    updateUrl();
    selects[0].focus();
  });
  more?.addEventListener('click', () => {
    const firstNew = matches[visibleLimit];
    visibleLimit += pageSize;
    render();
    firstNew?.element.querySelector('a')?.focus();
  });
  window.addEventListener('popstate', readUrl);
  readUrl();
  controls.hidden = false;

  const dialog = container.querySelector('[data-dialog]');
  if (typeof dialog?.showModal === 'function') {
    let trigger;
    list.addEventListener('click', (event) => {
      const link = event.target.closest('[data-image]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      const original = link.querySelector('img');
      const enlarged = new Image();
      enlarged.src = link.href;
      enlarged.alt = original.alt;
      dialog.querySelector('[data-enlarged]').replaceChildren(enlarged);
      dialog.querySelector('figcaption').textContent = link.getAttribute('aria-label').replace(/^View /, '');
      dialog.showModal();
    });
    dialog.addEventListener('close', () => trigger?.focus());
  }
}
