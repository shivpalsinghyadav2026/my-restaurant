export const confirmAction = (message, options = {}) =>
  new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent('resto-pos-confirm', {
      detail: { message, resolve, ...options },
    }));
  });

export const promptAction = (message, options = {}) =>
  confirmAction(message, { ...options, input: true });
