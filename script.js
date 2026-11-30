// M&K BEAUTY - Agendamento e cálculo de orçamento

// MENU MOBILE
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');

if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.textContent = isOpen ? '×' : '☰';
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.textContent = '☰';
    });
  });
}

// ABAS DE SERVIÇOS
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.service-panel');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.target;

    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-selected', String(selected));
    });

    panels.forEach((panel) => {
      const selected = panel.id === target;
      panel.classList.toggle('active', selected);
      panel.hidden = !selected;
    });
  });
});

// ANO DO RODAPÉ
const yearElement = document.getElementById('year');

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

// ELEMENTOS DO AGENDAMENTO
const bookingForm = document.getElementById('bookingForm');
const bookingDate = document.getElementById('bookingDate');
const bookingTime = document.getElementById('bookingTime');
const bookingTotal = document.getElementById('bookingTotal');
const bookingServiceList = document.getElementById('bookingServiceList');

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

// DATA LOCAL
function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// HORÁRIOS DISPONÍVEIS
function populateBookingTimes() {
  if (!bookingDate || !bookingTime) return;

  const selectedDate = bookingDate.value;

  bookingTime.innerHTML = '';
  bookingTime.disabled = true;

  if (!selectedDate) {
    bookingTime.add(new Option('Escolha primeiro a data', ''));
    return;
  }

  if (selectedDate < getLocalDate()) {
    bookingTime.add(new Option('Escolha uma data válida', ''));
    return;
  }

  const [year, month, day] = selectedDate.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay();

  const startHour = weekday === 0 ? 9 : 8;
  const endHour = weekday === 0 ? 16 : 20;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  bookingTime.add(new Option('Selecione um horário', ''));

  for (
    let minutes = startHour * 60;
    minutes + 60 <= endHour * 60;
    minutes += 30
  ) {
    if (
      selectedDate === getLocalDate() &&
      minutes <= currentMinutes
    ) {
      continue;
    }

    const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
    const mins = String(minutes % 60).padStart(2, '0');

    const time = `${hours}:${mins}`;

    bookingTime.add(new Option(time, time));
  }

  if (bookingTime.options.length === 1) {
    bookingTime.innerHTML = '';
    bookingTime.add(
      new Option('Não há horários para solicitar neste dia', '')
    );
  } else {
    bookingTime.disabled = false;
  }
}

if (bookingDate && bookingTime) {
  bookingDate.min = getLocalDate();
  bookingDate.addEventListener('change', populateBookingTimes);
  populateBookingTimes();
}

// PREÇOS FIXOS
const fixedPrices = {
  'Unhas da mão': 40,
  'Unhas do pé': 50,
  'Unhas de gel mão': 90,
  'Unhas de gel pé': 80,
  'Pé na bacia': 70,
  'Spa dos pés': 90,
  'Molde FS': 160,
  'Blindagem': 100,
  'Esmaltação': 20,
  'Banho de gel': 110,
  'Corte': 85,
  'Retoque de raiz': 160
};

// IDENTIFICA SERVIÇOS SELECIONADOS E SEUS PREÇOS
function getSelectedServiceDetails() {
  if (!bookingForm) return [];

  const checked = Array.from(
    bookingForm.querySelectorAll('input[name="services"]:checked')
  );

  return checked.map((input) => {
    const name = input.value;
    const variantId = input.dataset.variantSelect;

    // SERVIÇOS COM COMPRIMENTO OU NÍVEL
    if (variantId) {
      const select = document.getElementById(variantId);
      const option = select?.selectedOptions[0];

      if (!select || !select.value || !option || !option.dataset.price) {
        return {
          name,
          display: `${name} (selecione o comprimento/nível)`,
          min: null,
          max: null,
          incomplete: true
        };
      }

      const min = Number(option.dataset.price);
      const max = Number(option.dataset.priceMax ?? min);

      return {
        name,
        display: `${name} — ${option.textContent.trim()}`,
        min,
        max,
        incomplete: false
      };
    }

    // SERVIÇOS COM PREÇO FIXO OU FAIXA DE PREÇO
    const min = Number(input.dataset.priceMin ?? fixedPrices[name]);
    const max = Number(input.dataset.priceMax ?? min);

    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return {
        name,
        display: `${name} (preço a confirmar)`,
        min: null,
        max: null,
        incomplete: true
      };
    }

    return {
      name,
      display: max !== min
        ? `${name} — ${currency.format(min)} a ${currency.format(max)}`
        : `${name} — ${currency.format(min)}`,
      min,
      max,
      incomplete: false
    };
  });
}

// ATUALIZA O RESUMO E O TOTAL
function updateBookingTotal() {
  if (!bookingForm) return;

  const details = getSelectedServiceDetails();

  const complete = details.filter(
    (item) => !item.incomplete && item.min !== null
  );

  const hasIncomplete = details.some((item) => item.incomplete);

  const minTotal = complete.reduce(
    (sum, item) => sum + item.min,
    0
  );

  const maxTotal = complete.reduce(
    (sum, item) => sum + item.max,
    0
  );

  if (bookingServiceList) {
    bookingServiceList.innerHTML = details.length
      ? details.map((item) => `<li>${item.display}</li>`).join('')
      : '<li>Nenhum serviço selecionado</li>';
  }

  if (bookingTotal) {
    if (!details.length) {
      bookingTotal.textContent =
        'Selecione seus serviços para calcular o total.';
    } else if (hasIncomplete) {
      bookingTotal.textContent =
        `Subtotal calculado: ${currency.format(minTotal)}. ` +
        'Complete as opções de comprimento/nível.';
    } else if (minTotal === maxTotal) {
      bookingTotal.textContent =
        `Total estimado: ${currency.format(minTotal)}`;
    } else {
      bookingTotal.textContent =
        `Total estimado: ${currency.format(minTotal)} a ${currency.format(maxTotal)}`;
    }
  }

  return {
    details,
    minTotal,
    maxTotal,
    hasIncomplete
  };
}

// ATUALIZAÇÃO QUANDO A CLIENTE MARCA SERVIÇOS
if (bookingForm) {

  const serviceCheckboxes = bookingForm.querySelectorAll(
    'input[name="services"]'
  );

  function sincronizarComprimento(checkbox) {
    const variantId = checkbox.dataset.variantSelect;

    if (!variantId) return;

    const select = document.getElementById(variantId);

    if (!select) return;

    select.disabled = !checkbox.checked;

    if (!checkbox.checked) {
      select.selectedIndex = 0;
    }
  }

  serviceCheckboxes.forEach((checkbox) => {

    sincronizarComprimento(checkbox);

    checkbox.addEventListener('change', () => {
      sincronizarComprimento(checkbox);
      updateBookingTotal();
    });

  });

  bookingForm.querySelectorAll('.service-variant').forEach((select) => {
    select.addEventListener('change', updateBookingTotal);
  });

  updateBookingTotal();
}
// ENVIO DO AGENDAMENTO PELO WHATSAPP
if (bookingForm && bookingDate && bookingTime) {
  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const name =
      document.getElementById('clientName')?.value.trim() || '';

    const date = bookingDate.value;
    const time = bookingTime.value;

    const notes =
      document.getElementById('bookingNotes')?.value.trim() || '';

    const pricing = updateBookingTotal();
    const details = pricing?.details || [];

    if (
      !name ||
      !date ||
      !time ||
      !details.length ||
      bookingTime.disabled
    ) {
      alert(
        'Informe seu nome, escolha pelo menos um serviço, uma data e um horário válido.'
      );
      return;
    }

    if (date < getLocalDate()) {
      alert('Escolha uma data a partir de hoje.');
      return;
    }

    if (pricing.hasIncomplete) {
      alert(
        'Complete o comprimento ou nível dos serviços selecionados.'
      );
      return;
    }

    const [year, month, day] = date.split('-');
    const formattedDate = `${day}/${month}/${year}`;

    const servicesText = details
      .map((item) => `• ${item.display}`)
      .join('\n');

    const totalText = pricing.minTotal === pricing.maxTotal
      ? currency.format(pricing.minTotal)
      : `${currency.format(pricing.minTotal)} a ${currency.format(pricing.maxTotal)}`;

    const message =
      `Olá, tudo bem? Gostaria de solicitar meu agendamento na M&K Beauty.\n\n` +
      `Nome: ${name}\n\n` +
      `Serviços escolhidos:\n${servicesText}\n\n` +
      `Total estimado: ${totalText}\n` +
      `Data: ${formattedDate}\n` +
      `Horário desejado: ${time}\n` +
      (notes ? `Observações: ${notes}\n` : '') +
      `\nAguardo a confirmação do meu horário. Obrigada!`;

    const phone = '5511958679311';

    const whatsappURL =
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.location.href = whatsappURL;
  });
}