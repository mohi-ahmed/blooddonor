(() => {
  const STORAGE_KEY = 'donors';
  const list = document.getElementById('donorList');
  const rowTemplate = document.getElementById('donorRow');
  const filter = document.getElementById('filterBloodGroup');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptyHint = document.getElementById('emptyHint');

  function readDonors() {
    let stored;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      throw new Error('Could not read donor records from this browser.', { cause: error });
    }

    if (stored === null) return [];

    let donors;
    try {
      donors = JSON.parse(stored);
    } catch (error) {
      throw new Error('Donor records are invalid. Clear the damaged records to continue.', { cause: error });
    }
    if (!Array.isArray(donors) || donors.some(donor =>
      !donor || typeof donor.name !== 'string' ||
      typeof donor.bloodGroup !== 'string' ||
      typeof donor.lastDonation !== 'string'
    )) {
      throw new Error('Donor records are incomplete. Clear the damaged records to continue.');
    }
    return donors;
  }

  function dayNumber(date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match) return NaN;

    const [, year, month, day] = match.map(Number);
    const timestamp = Date.UTC(year, month - 1, day);
    const parsed = new Date(timestamp);
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day) {
      return NaN;
    }
    return timestamp / 86400000;
  }

  function formatDate(date) {
    const day = dayNumber(date);
    if (!Number.isFinite(day)) return date;
    return new Date(day * 86400000).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function renderDonorList() {
    let donors;
    try {
      donors = readDonors();
    } catch (error) {
      list.replaceChildren();
      filter.disabled = true;
      emptyTitle.textContent = 'Donor list unavailable';
      emptyHint.textContent = error.message;
      return;
    }

    filter.disabled = false;
    const selectedGroup = filter.value;
    const visibleDonors = selectedGroup
      ? donors.filter(donor => donor.bloodGroup === selectedGroup)
      : donors;
    const today = new Date();
    const todayNumber = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000;
    const fragment = document.createDocumentFragment();

    for (const donor of visibleDonors) {
      const row = rowTemplate.content.firstElementChild.cloneNode(true);
      const donorId = donor.id ?? donor.donorId;
      if (donorId !== undefined && donorId !== null) {
        row.dataset.id = String(donorId);
      }
      row.querySelector('.donor-name').textContent = donor.name;
      row.querySelector('.donor-group').textContent = donor.bloodGroup;
      row.querySelector('.donor-date').textContent = formatDate(donor.lastDonation);

      const elapsedDays = todayNumber - dayNumber(donor.lastDonation);
      const canGive = elapsedDays >= 90;
      const status = row.querySelector('.donor-status .status');
      status.textContent = canGive ? 'Can give' : 'Not yet';
      status.classList.add(canGive ? 'can-give' : 'not-yet');
      fragment.append(row);
    }

    list.replaceChildren(fragment);
    if (visibleDonors.length === 0 && donors.length > 0) {
      emptyTitle.textContent = 'No donors in this blood group';
      emptyHint.textContent = 'Choose another blood group or show all donors.';
    } else {
      emptyTitle.textContent = 'No donors yet';
      emptyHint.textContent = 'Add a donor to see them here.';
    }
  }

  filter.addEventListener('change', renderDonorList);
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY || event.key === null) renderDonorList();
  });
  window.addEventListener('donors:updated', renderDonorList);
  window.renderDonorList = renderDonorList;

  document.getElementById('donorForm').addEventListener('submit', () => {
    queueMicrotask(renderDonorList);
  });
  document.getElementById('editForm').addEventListener('submit', () => {
    queueMicrotask(renderDonorList);
  });

  renderDonorList();
})();
