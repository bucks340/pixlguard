/* PixlGuard license & Litecoin checkout page logic.
   Same-origin API only. No cookies, no analytics, no third-party requests.
   QR codes are generated locally by the self-hosted vendor/qrcode-generator.js. */

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  var STORAGE_KEY = 'pxg_active_order';
  var POLL_MS = 12000;

  var state = {
    status: null,
    order: null,
    pollTimer: null,
    clockTimer: null,
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }
  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }
  function show(element, visible) {
    if (element) element.hidden = !visible;
  }
  function showError(element, message) {
    if (!element) return;
    element.textContent = message || '';
    element.hidden = !message;
  }
  function setText(selector, text) {
    $all(selector).forEach(function (element) {
      element.textContent = text;
    });
  }

  async function api(path, options) {
    var opts = options || {};
    var init = { method: opts.method || 'GET', headers: {} };
    if (opts.body !== undefined) {
      init.body = JSON.stringify(opts.body);
      init.headers['content-type'] = 'application/json';
    }
    var response;
    try {
      response = await fetch(path, init);
    } catch (err) {
      return {
        ok: false,
        status: 0,
        data: {
          error: 'NETWORK',
          message: 'Could not reach the licensing server. Check your connection and try again.',
        },
      };
    }
    var data = null;
    try {
      data = await response.json();
    } catch (err) {
      data = null;
    }
    if (!data || typeof data !== 'object') {
      data = { error: 'BAD_RESPONSE', message: 'Unexpected response from the licensing server.' };
    }
    return { ok: response.ok, status: response.status, data: data };
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.className = 'sr-only';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch (err) {
      /* clipboard unavailable — the value stays selectable on the page */
    }
    document.body.removeChild(area);
  }

  function copyWithFeedback(text, button) {
    if (!button) return;
    var label = button.textContent;
    var done = function () {
      button.textContent = 'Copied';
      window.setTimeout(function () {
        button.textContent = label;
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function saveOrderId(id) {
    try {
      if (id) window.localStorage.setItem(STORAGE_KEY, id);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      /* private mode or storage disabled — the order still works in this tab */
    }
  }
  function loadOrderId() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      return null;
    }
  }

  function formatClock(totalSeconds) {
    var seconds = Math.max(0, totalSeconds);
    var minutes = Math.floor(seconds / 60);
    var rest = seconds % 60;
    return minutes + ':' + (rest < 10 ? '0' : '') + rest;
  }

  // -------------------------------------------------------------------------
  // Status / sale state
  // -------------------------------------------------------------------------

  async function loadStatus() {
    var result = await api('/api/status');
    if (!result.ok) return;
    state.status = result.data;
    setText('[data-max-devices]', String(state.status.max_devices));
    setText('[data-paid-max]', String(state.status.max_devices));
    setText('[data-required-confirmations]', String(state.status.required_confirmations));
    var open = Boolean(state.status.sales_open);
    show($('[data-sales-open]'), open);
    show($('[data-sales-closed]'), !open);
    if (!open) {
      // Only mention the missing wallet when sales are otherwise switched on.
      var awaitingWallet = Boolean(state.status.sales_flag_open) && !state.status.payment_configured;
      show($('[data-sales-closed-payment]'), awaitingWallet);
      show($('[data-sales-closed-generic]'), !awaitingWallet);
    }
  }

  // -------------------------------------------------------------------------
  // Checkout
  // -------------------------------------------------------------------------

  function clearPoll() {
    if (state.pollTimer) {
      window.clearTimeout(state.pollTimer);
      state.pollTimer = null;
    }
  }
  function clearClock() {
    if (state.clockTimer) {
      window.clearInterval(state.clockTimer);
      state.clockTimer = null;
    }
  }

  function schedulePoll() {
    clearPoll();
    if (!state.order || state.order.status === 'paid') return;
    state.pollTimer = window.setTimeout(async function () {
      if (document.hidden) {
        schedulePoll();
        return;
      }
      var id = state.order.order_id;
      var result = await api('/api/orders/' + encodeURIComponent(id));
      if (result.ok) {
        renderOrder(result.data);
      } else if (result.status === 404) {
        resetToBuy('That order could not be found any more. Start a new order.');
      } else {
        schedulePoll();
      }
    }, POLL_MS);
  }

  function startClock() {
    clearClock();
    updateClock();
    state.clockTimer = window.setInterval(updateClock, 1000);
  }

  function updateClock() {
    var order = state.order;
    if (!order) return;
    var secondsLeft = order.expires_at - Math.floor(Date.now() / 1000);
    var clock = $('[data-order-clock]');
    if (secondsLeft > 0) {
      if (clock) clock.textContent = formatClock(secondsLeft);
      setText('[data-order-clock-note]', 'Quote locked for this order.');
    } else {
      if (clock) clock.textContent = 'expired';
      setText('[data-order-clock-note]', 'This quote has expired. If you already paid the exact amount, you can still submit the transaction ID for 24 hours after expiry; otherwise start a new order.');
    }
  }

  function renderQr(uri) {
    var image = $('[data-order-qr]');
    if (!image) return;
    try {
      if (typeof window.qrcode !== 'function') {
        show(image.parentElement, false);
        return;
      }
      var qr = window.qrcode(0, 'M');
      qr.addData(uri, 'Byte');
      qr.make();
      image.src = qr.createDataURL(4, 8);
      show(image.parentElement, true);
    } catch (err) {
      show(image.parentElement, false);
    }
  }

  function renderProgress(order) {
    var progress = $('[data-order-progress]');
    var txids = order.txids || [];
    if (!txids.length) {
      show(progress, false);
      return;
    }
    show(progress, true);
    var best = txids.reduce(function (max, tx) {
      return Math.max(max, tx.credited ? order.confirmations_required : tx.confirmations);
    }, 0);
    var required = order.confirmations_required;
    var dots = $('[data-confirm-dots]');
    if (dots) {
      dots.textContent = '';
      var shown = Math.max(required, Math.min(best, required));
      for (var i = 0; i < shown; i++) {
        var dot = document.createElement('span');
        dot.className = 'confirm-dot' + (i < best ? ' is-filled' : '');
        dots.appendChild(dot);
      }
    }
    var text;
    if (order.status === 'paid') {
      text = 'Payment confirmed.';
    } else if (order.paid_sats > 0 && order.remaining_sats > 0) {
      text =
        'Received ' +
        order.paid_ltc +
        ' LTC (' +
        Math.min(best, required) +
        ' of ' +
        required +
        ' confirmations). Still needed: ' +
        order.remaining_ltc +
        ' LTC — send the remaining amount to the same address, then submit that transaction ID.';
    } else if (best >= required) {
      text = 'Confirmed — finalising your license…';
    } else {
      text =
        'Payment seen in the mempool: ' +
        best +
        ' of ' +
        required +
        ' confirmations. Litecoin blocks take about 2.5 minutes; this page updates automatically.';
    }
    setText('[data-order-status-text]', text);
  }

  function renderOrder(order) {
    state.order = order;
    show($('[data-buy-row]'), false);
    show($('[data-closed-for-order]'), true);

    if (order.status === 'paid') {
      clearPoll();
      clearClock();
      show($('[data-order-panel]'), false);
      show($('[data-paid-panel]'), true);
      setText('[data-license-key]', order.license_key || '');
      setText(
        '[data-paid-summary]',
        'Paid ' +
          order.paid_ltc +
          ' LTC (' +
          order.paid_sats.toLocaleString('en-US') +
          ' lites) · €' +
          order.eur +
          ' · Order ' +
          order.order_id.slice(0, 8) +
          '…'
      );
      var keyInput = $('#devices-key');
      if (keyInput && !keyInput.value) keyInput.value = order.license_key || '';
      return;
    }

    show($('[data-paid-panel]'), false);
    show($('[data-order-panel]'), true);

    var uri = 'litecoin:' + order.address + '?amount=' + order.amount_ltc;
    setText('[data-order-amount]', order.amount_ltc);
    setText('[data-order-amount-copy]', order.amount_ltc);
    setText('[data-order-eur]', order.eur);
    setText('[data-order-rate]', Number(order.ltc_eur_rate).toFixed(2));
    setText('[data-order-address]', order.address);
    var walletLink = $('[data-wallet-link]');
    if (walletLink) walletLink.href = uri;
    renderQr(uri);
    renderProgress(order);
    startClock();
    schedulePoll();
  }

  function resetToBuy(message) {
    clearPoll();
    clearClock();
    state.order = null;
    saveOrderId(null);
    show($('[data-order-panel]'), false);
    show($('[data-paid-panel]'), false);
    show($('[data-buy-row]'), true);
    show($('[data-closed-for-order]'), false);
    showError($('[data-error]'), message || '');
  }

  async function createOrder() {
    var button = $('[data-buy-button]');
    var error = $('[data-error]');
    showError(error, '');
    if (button) {
      button.disabled = true;
      button.textContent = 'Creating order…';
    }
    var result = await api('/api/orders', { method: 'POST', body: {} });
    if (button) {
      button.disabled = false;
      button.textContent = 'Buy for €5 with Litecoin';
    }
    if (!result.ok) {
      if (result.data.error === 'SALES_CLOSED' || result.data.error === 'PAYMENT_NOT_CONFIGURED') {
        await loadStatus();
        showError(error, result.data.message);
      } else {
        showError(error, result.data.message || 'Could not create an order. Please try again.');
      }
      return;
    }
    saveOrderId(result.data.order_id);
    renderOrder(result.data);
    var panel = $('[data-order-panel]');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function submitTx(event) {
    event.preventDefault();
    if (!state.order) return;
    var form = event.currentTarget;
    var input = form.querySelector('input[name="txid"]');
    var button = $('[data-tx-submit]');
    var error = $('[data-error]');
    var txid = (input && input.value ? input.value : '').trim().toLowerCase();
    showError(error, '');
    if (!/^[0-9a-f]{64}$/.test(txid)) {
      showError(error, 'A Litecoin transaction ID is 64 characters of letters and numbers (0-9, a-f). Copy it from your wallet and try again.');
      return;
    }
    if (button) {
      button.disabled = true;
      button.textContent = 'Checking the blockchain…';
    }
    var result = await api('/api/orders/' + encodeURIComponent(state.order.order_id) + '/tx', {
      method: 'POST',
      body: { txid: txid },
    });
    if (button) {
      button.disabled = false;
      button.textContent = 'Verify payment';
    }
    if (!result.ok) {
      if (result.data.error === 'ORDER_NOT_FOUND') {
        resetToBuy(result.data.message);
        return;
      }
      showError(error, result.data.message || 'That transaction could not be verified.');
      return;
    }
    if (input) input.value = '';
    renderOrder(result.data);
  }

  // -------------------------------------------------------------------------
  // Device management
  // -------------------------------------------------------------------------

  function renderDevices(data) {
    var result = $('[data-devices-result]');
    var list = $('[data-devices-list]');
    showError($('[data-devices-error]'), '');
    show(result, true);
    setText('[data-devices-count]', data.active_devices + ' of ' + data.max_devices + ' devices active');
    setText('[data-devices-prefix]', 'Key ' + data.key_prefix + '…');
    if (list) {
      list.textContent = '';
      if (!data.devices.length) {
        var empty = document.createElement('li');
        empty.className = 'device-empty';
        empty.textContent = 'No devices are activated on this key yet.';
        list.appendChild(empty);
      }
      data.devices.forEach(function (device) {
        var item = document.createElement('li');
        item.className = 'device-item';
        var info = document.createElement('div');
        info.className = 'device-info';
        var name = document.createElement('strong');
        name.textContent = device.name;
        var meta = document.createElement('span');
        var activated = new Date(device.activated_at * 1000).toLocaleDateString('en-GB', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
        var seen = new Date(device.last_seen_at * 1000).toLocaleDateString('en-GB', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
        meta.textContent =
          device.platform +
          (device.app_version ? ' · app ' + device.app_version : '') +
          ' · activated ' +
          activated +
          ' · last seen ' +
          seen;
        info.appendChild(name);
        info.appendChild(meta);
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'hash-copy device-remove';
        remove.textContent = 'Remove';
        remove.addEventListener('click', function () {
          removeDevice(device.activation_id, device.name, remove);
        });
        item.appendChild(info);
        item.appendChild(remove);
        list.appendChild(item);
      });
    }
    var keyInput = $('#devices-key');
    if (keyInput && !keyInput.value) keyInput.value = state.currentKey || '';
  }

  async function loadDevices(event) {
    event.preventDefault();
    var input = $('#devices-key');
    var button = $('[data-devices-submit]');
    var key = (input && input.value ? input.value : '').trim();
    showError($('[data-devices-error]'), '');
    if (!key) {
      showError($('[data-devices-error]'), 'Enter your license key.');
      return;
    }
    state.currentKey = key;
    if (button) {
      button.disabled = true;
      button.textContent = 'Loading…';
    }
    var result = await api('/api/license/devices', { method: 'POST', body: { key: key } });
    if (button) {
      button.disabled = false;
      button.textContent = 'Show devices';
    }
    if (!result.ok) {
      show($('[data-devices-result]'), false);
      showError($('[data-devices-error]'), result.data.message || 'Could not look up that license key.');
      return;
    }
    renderDevices(result.data);
  }

  async function removeDevice(activationId, name, button) {
    var key = state.currentKey || ($('#devices-key') ? $('#devices-key').value.trim() : '');
    var confirmed = window.confirm('Remove “' + name + '” from this license? It will free one of your device seats.');
    if (!confirmed) return;
    showError($('[data-devices-error]'), '');
    if (button) {
      button.disabled = true;
      button.textContent = 'Removing…';
    }
    var result = await api('/api/license/deactivate', {
      method: 'POST',
      body: { key: key, activation_id: activationId },
    });
    if (!result.ok) {
      if (button) {
        button.disabled = false;
        button.textContent = 'Remove';
      }
      showError($('[data-devices-error]'), result.data.message || 'Could not remove that device.');
      return;
    }
    renderDevices(result.data);
  }

  // -------------------------------------------------------------------------
  // Wiring
  // -------------------------------------------------------------------------

  var buyButton = $('[data-buy-button]');
  if (buyButton) buyButton.addEventListener('click', createOrder);

  $all('[data-new-order]').forEach(function (newOrderButton) {
    newOrderButton.addEventListener('click', function () {
      var confirmed = window.confirm('Start a new order? Only do this if you have not sent Litecoin for the current quote.');
      if (confirmed) resetToBuy('');
    });
  });

  var txForm = $('[data-tx-form]');
  if (txForm) txForm.addEventListener('submit', submitTx);

  var devicesForm = $('[data-devices-form]');
  if (devicesForm) devicesForm.addEventListener('submit', loadDevices);

  $all('[data-copy-target]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!state.order) return;
      var target = button.getAttribute('data-copy-target');
      copyWithFeedback(target === 'amount' ? state.order.amount_ltc : state.order.address, button);
    });
  });

  var copyKeyButton = $('[data-copy-key]');
  if (copyKeyButton) {
    copyKeyButton.addEventListener('click', function () {
      var key = $('[data-license-key]') ? $('[data-license-key]').textContent : '';
      if (key) copyWithFeedback(key, copyKeyButton);
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state.order && state.order.status !== 'paid' && state.pollTimer === null) {
      schedulePoll();
    }
  });

  async function init() {
    await loadStatus();

    var savedId = loadOrderId();
    if (savedId) {
      var result = await api('/api/orders/' + encodeURIComponent(savedId));
      if (result.ok) {
        renderOrder(result.data);
        return;
      }
      saveOrderId(null);
    }
    show($('[data-buy-row]'), Boolean(state.status && state.status.sales_open));
  }

  init();
});
