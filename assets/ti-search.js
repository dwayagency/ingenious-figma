/* Trovaincasso search page: categories and pages that match, from Shopify's predictive search. Without them the products stay as they are. */
(async () => {
  const box = document.querySelector('[data-ti-search]');
  if (!box) return;
  let results;
  try {
    const response = await fetch(box.dataset.tiSearch.replace(/\/suggest(?=\?)/, '/suggest.json'), { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    ({ results } = (await response.json()).resources);
  } catch {
    return;
  }
  const groups = {
    collections: (results.collections || []).filter(({ handle }) => !['all', 'frontpage'].includes(handle)),
    pages: [...(results.pages || []), ...(results.articles || [])],
  };
  for (const [name, items] of Object.entries(groups)) {
    const list = document.querySelector(`[data-list="${name}"]`);
    if (!items.length || !list) continue;
    list.replaceChildren(
      ...items.map(({ url, title }) => {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = url;
        link.textContent = title;
        row.append(link);
        return row;
      })
    );
    list.parentElement.hidden = false;
    const tab = box.querySelector(`[data-tab="${name}"]`);
    tab.querySelector('span').textContent = items.length;
    tab.hidden = false;
  }
})();
