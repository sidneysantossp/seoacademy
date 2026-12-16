(() => {
    const form = document.querySelector('[data-newsletter-form]');

    if (!(form instanceof HTMLFormElement)) {
        return;
    }

    const email = form.elements.namedItem('email');
    const submit = form.querySelector('button[type="submit"]');
    const status = document.getElementById('newsletter-status');

    if (!(email instanceof HTMLInputElement) || !(submit instanceof HTMLButtonElement) || !(status instanceof HTMLElement)) {
        return;
    }

    const clearInvalidState = () => {
        if (!email.validity.valid) {
            return;
        }

        form.classList.remove('is-invalid');
        email.removeAttribute('aria-invalid');

        if (status.dataset.clientMessage === 'invalid') {
            status.textContent = '';
            status.classList.remove('newsletter__status--error');
            delete status.dataset.clientMessage;
        }
    };

    email.addEventListener('input', clearInvalidState);
    email.addEventListener('blur', () => {
        if (email.value !== '' && !email.validity.valid) {
            form.classList.add('is-invalid');
            email.setAttribute('aria-invalid', 'true');
        }
    });

    form.addEventListener('submit', (event) => {
        if (!email.checkValidity()) {
            event.preventDefault();
            form.classList.add('is-invalid');
            email.setAttribute('aria-invalid', 'true');
            status.textContent = 'Informe um e-mail válido para receber atualizações.';
            status.classList.add('newsletter__status--error');
            status.dataset.clientMessage = 'invalid';
            email.focus();
            return;
        }

        form.classList.remove('is-invalid');
        form.setAttribute('aria-busy', 'true');
        submit.disabled = true;
        submit.textContent = 'Inscrevendo…';
    });
})();
