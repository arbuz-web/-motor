const WA_PHONE = '';

const rubles = new Intl.NumberFormat('ru-RU');
const moscowClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const services = Array.from(document.querySelectorAll('[data-service]'), (card) => ({
  id: card.dataset.service,
  name: card.querySelector('h3').textContent,
  price: Number(card.dataset.price),
}));

const calculator = document.querySelector('#calc-services');
const total = document.querySelector('#calc-total');
const booking = document.querySelector('#booking');
const bookingForm = document.querySelector('#booking-form');
const bookingServices = document.querySelector('#booking-services');
const servicesError = document.querySelector('#services-error');
const dateField = document.querySelector('#booking-date');
const timeField = document.querySelector('#booking-time');
const timeError = document.querySelector('#time-error');
const nameField = document.querySelector('#booking-name');
const submitButton = document.querySelector('#booking-submit');
const result = document.querySelector('#booking-result');
const message = document.querySelector('#booking-message');
const phone = WA_PHONE.replace(/\D/g, '');

function makeOption(service) {
  const label = document.createElement('label');
  label.className = 'option';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = 'service';
  checkbox.value = service.id;

  const name = document.createElement('span');
  name.textContent = service.name;
  const price = document.createElement('span');
  price.className = 'option-price';
  price.textContent = `от ${rubles.format(service.price)} ₽`;

  label.append(checkbox, name, price);
  return label;
}

function selectedServices(container) {
  const ids = new Set(Array.from(container.querySelectorAll('input:checked'), (input) => input.value));
  return services.filter((service) => ids.has(service.id));
}

function updateTotal() {
  const selected = selectedServices(calculator);
  const sum = selected.reduce((amount, service) => amount + service.price, 0);
  total.value = `${selected.length ? 'от ' : ''}${rubles.format(sum)} ₽`;
  const selection = document.querySelector('#calc-selection');
  selection.replaceChildren(...selected.map((service) => {
    const item = document.createElement('li');
    item.textContent = service.name;
    return item;
  }));
  selection.hidden = !selected.length;
  document.querySelector('#calc-empty').hidden = Boolean(selected.length);
  document.querySelector('#calc-clear').hidden = !selected.length;
}

function moscowNow() {
  const parts = Object.fromEntries(moscowClock.formatToParts().map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function updateTimes() {
  const now = moscowNow();
  dateField.min = now.date;
  const chosen = timeField.value;
  timeField.replaceChildren(new Option('Выберите время', ''));

  if (dateField.value && dateField.validity.valid) {
    const cutoff = dateField.value === now.date ? now.minute : -1;
    for (let minute = 9 * 60; minute < 20 * 60; minute += 30) {
      if (minute <= cutoff) continue;
      const hours = String(Math.floor(minute / 60)).padStart(2, '0');
      const minutes = String(minute % 60).padStart(2, '0');
      const time = `${hours}:${minutes}`;
      timeField.add(new Option(time, time));
    }
  }

  timeField.value = chosen;
  if (timeField.selectedIndex < 0) timeField.selectedIndex = 0;
  timeError.hidden = dateField.value !== now.date || timeField.options.length > 1;
}

function openBooking() {
  bookingForm.reset();
  nameField.setCustomValidity('');
  const selected = new Set(selectedServices(calculator).map((service) => service.id));
  bookingServices.querySelectorAll('input').forEach((input) => {
    input.checked = selected.has(input.value);
  });
  servicesError.hidden = true;
  bookingForm.hidden = false;
  result.hidden = true;
  updateTimes();
  booking.showModal();
}

calculator.append(...services.map(makeOption));
bookingServices.append(...services.map(makeOption));
updateTotal();
calculator.addEventListener('change', updateTotal);
const menuToggle = document.querySelector('.menu-toggle');
const siteMenu = document.querySelector('#site-menu');
menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
  menuToggle.setAttribute('aria-label', expanded ? 'Открыть меню' : 'Закрыть меню');
  siteMenu.classList.toggle('is-open', !expanded);
});
siteMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
  siteMenu.classList.remove('is-open');
}));
document.querySelector('#calc-clear').addEventListener('click', () => {
  calculator.querySelectorAll('input:checked').forEach((input) => { input.checked = false; });
  calculator.querySelector('input').focus();
  updateTotal();
});
window.addEventListener('pageshow', updateTotal);

if ('IntersectionObserver' in window && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const revealed = new WeakSet();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add(revealed.has(entry.target) ? 'scroll-reveal-again' : 'scroll-reveal');
        revealed.add(entry.target);
      } else {
        entry.target.classList.remove('scroll-reveal', 'scroll-reveal-again');
      }
    }
  }, { rootMargin: '24px 0px' });
  const sections = document.querySelectorAll(
    '.hero-copy, .section-heading, .service, .why-inner > h2, .reason, .team-card, .contacts-inner > h2, .contact-grid > div'
  );
  sections.forEach((element) => observer.observe(element));
}
document.querySelectorAll('[data-book]').forEach((button) => button.addEventListener('click', openBooking));
booking.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => booking.close()));
dateField.addEventListener('change', updateTimes);
nameField.addEventListener('input', () => nameField.setCustomValidity(''));
bookingServices.addEventListener('change', () => { servicesError.hidden = true; });

if (phone) submitButton.textContent = 'Открыть WhatsApp';

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  updateTimes();
  nameField.setCustomValidity(nameField.value.trim() ? '' : 'Введите имя.');
  if (!bookingForm.reportValidity()) return;

  const selected = selectedServices(bookingServices);
  servicesError.hidden = selected.length > 0;
  if (!selected.length) {
    bookingServices.querySelector('input').focus();
    return;
  }

  if (phone) {
    const formattedDate = dateField.value.split('-').reverse().join('.');
    const request = [
      'Здравствуйте! Хочу записаться в автосервис «МОТОР».',
      `Имя: ${nameField.value.trim()}`,
      `Дата: ${formattedDate}`,
      `Время: ${timeField.value} (Москва)`,
      `Услуги: ${selected.map((service) => service.name).join(', ')}`,
    ].join('\n');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(request)}`, '_blank', 'noopener,noreferrer');
    return;
  }

  bookingForm.hidden = true;
  result.hidden = false;
  message.textContent = 'Заявка принята (демо)';
  message.focus();
});
