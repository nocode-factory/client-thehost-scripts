(function () {
  'use strict';

  // ─── Google Fonts ────────────────────────────────────────────────────────────
  if (!document.querySelector('link[href*="Libre+Baskerville"]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital@0;1&family=Inter:wght@400;500;600&display=swap';
    document.head.appendChild(l);
  }

  // ─── CSS overrides for elements moved into searchbar overlays ────────────────
  (function () {
    var s = document.createElement('style');
    s.textContent =
      '.sb-dest-input-wrap input{' +
        'font-size:16px!important;border:none!important;background:transparent!important;' +
        'outline:none!important;box-shadow:none!important;' +
        'flex:1;min-width:0;width:100%;padding:0!important;color:#363535!important;' +
      '}' +
      '.sb-dest-input-wrap input::placeholder{color:#363535!important;opacity:1;}' +
      '.sb-overlay-body .fs-select_list-block-6{display:block!important;}' +
      '.sb-overlay-body .adresse-results{position:relative!important;width:100%;}' +
      '.w-input[disabled]:not(.w-input-disabled),.w-select[disabled]:not(.w-input-disabled),' +
      '.w-input[readonly],.w-select[readonly],' +
      'fieldset[disabled]:not(.w-input-disabled) .w-input,' +
      'fieldset[disabled]:not(.w-input-disabled) .w-select{background-color:transparent!important;}' +
      '[cross-clear]{display:none!important;}' +
      '.dp-mob-scroll::-webkit-scrollbar{width:2px!important;}' +
      '.dp-mob-scroll::-webkit-scrollbar-thumb{background:rgba(54,53,53,0.3)!important;border-radius:1px!important;}' +
      '.dp-mob-scroll::-webkit-scrollbar-track{background:transparent!important;}';
    document.head.appendChild(s);
  }());

  // ═══════════════════════════════════════════════════════════════════════════════
  // DATE PICKER
  // ═══════════════════════════════════════════════════════════════════════════════

  var I18N = {
    fr: {
      months: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
      monthsShort: ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],
      dow: ['L','M','M','J','V','S','D'],
      when: 'Sélectionnez vos dates', departure: 'Départ', flexDay: 'j',
      pills: [['exact','Dates exactes'],['1','± 1 jour'],['2','± 2 jours'],['3','± 3 jours'],['7','± 7 jours'],['14','± 14 jours']],
      title: 'Dates', clear: 'Effacer', search: 'Valider', loadMore: 'Afficher plus de dates',
    },
    en: {
      months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
      monthsShort: ['Jan.','Feb.','Mar.','Apr.','May','Jun.','Jul.','Aug.','Sep.','Oct.','Nov.','Dec.'],
      dow: ['M','T','W','T','F','S','S'],
      when: 'Select your dates', departure: 'Departure', flexDay: 'd',
      pills: [['exact','Exact dates'],['1','± 1 day'],['2','± 2 days'],['3','± 3 days'],['7','± 7 days'],['14','± 14 days']],
      title: 'Dates', clear: 'Clear', search: 'Next', loadMore: 'Show more dates',
    },
  };

  function getLang() {
    var lang = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
    if (typeof Weglot !== 'undefined' && Weglot.getCurrentLang) lang = Weglot.getCurrentLang().slice(0, 2).toLowerCase();
    return I18N[lang] ? lang : 'fr';
  }

  function fmtDate(ts, t, short) {
    var d = new Date(ts);
    var tr = t || I18N.fr;
    var month = short ? tr.monthsShort[d.getMonth()] : tr.months[d.getMonth()].toLowerCase();
    return d.getDate() + ' ' + month + ' ' + d.getFullYear();
  }

  function shiftMonths(y, m, delta) {
    const d = new Date(y, m + delta, 1);
    return [d.getFullYear(), d.getMonth()];
  }

  function dpPalette(theme, accent) {
    if (theme === 'dark') {
      return {
        popBg: '#363535', popShadow: 'rgba(0,0,0,0.30)',
        calText: '#f3efe5', calMuted: 'rgba(243,239,229,0.5)',
        selBg: '#f3efe5', selText: '#363535',
        band: 'rgba(243,239,229,0.25)', faded: 'rgba(243,239,229,0.32)',
        hover: 'rgba(243,239,229,0.12)',
        pillBorder: 'rgba(243,239,229,0.35)', pillActive: '#f3efe5',
        navColor: '#f3efe5',
        mobSearchBg: accent,
      };
    }
    return {
      popBg: '#f7f3e6', popShadow: 'rgba(0,0,0,0.18)',
      calText: '#363535', calMuted: 'rgba(54,53,53,0.45)',
      selBg: accent, selText: '#f7f5ee',
      band: 'rgba(0,0,0,0.20)', faded: 'rgba(54,53,53,0.28)',
      hover: 'rgba(54,53,53,0.08)',
      pillBorder: 'rgba(54,53,53,0.25)', pillActive: accent,
      navColor: '#363535',
      mobSearchBg: accent,
    };
  }

  class DatePickerWidget {
    constructor(trigger, theme, accent, opts) {
      this.trigger = trigger;
      this.theme = (theme === 'dark') ? 'dark' : 'light';
      this.accent = accent || '#363535';
      this._deskMonths = (opts && opts.singleMonth) ? 1 : 2;
      this.labelEl = trigger.querySelector('[date-picker-label]');
      if (this.labelEl) {
        this.labelEl.classList.add('heading-style-h6', 'is-inter');
        if (this.labelEl.tagName === 'INPUT') {
          this.labelEl.style.pointerEvents = 'none';
          this.labelEl.readOnly = true;
        }
      }

      const now = new Date();
      now.setHours(0, 0, 0, 0);
      this.todayTs = now.getTime();
      this.baseY = now.getFullYear();
      this.baseM = now.getMonth();

      this.state = { start: null, end: null, flex: 'exact', offset: 0 };
      this._flexEls = [];
      this._mobMonths = 4;

      const params = new URLSearchParams(window.location.search);
      const checkin = params.get('start_date');
      const checkout = params.get('end_date');
      if (checkin) {
        const ts = this._parseIso(checkin);
        if (!isNaN(ts)) this.state.start = ts;
      }
      if (checkout) {
        const ts = this._parseIso(checkout);
        if (!isNaN(ts) && this.state.start && ts > this.state.start) this.state.end = ts;
      }

      this._buildPopover();
      this._buildMobile();
      this._attachTrigger();
      this.updateLabel();
      // Webflow/Finsweet reset form inputs after DOMContentLoaded : re-apply on load
      window.addEventListener('load', () => this.updateLabel());
    }

    pal() { return dpPalette(this.theme, this.accent); }
    t() { return I18N[getLang()]; }

    label() {
      const t = this.t();
      const { start, end, flex } = this.state;
      if (!start) return t.when;
      const short = window.innerWidth > 991;
      let s = fmtDate(start, t, short);
      s += end ? ' – ' + fmtDate(end, t, short) : ' – ' + t.departure;
      if (flex !== 'exact') s += ' · ± ' + flex + ' ' + t.flexDay;
      return s;
    }

    updateLabel() {
      const txt = this.label();
      const hasValue = !!this.state.start;
      const onMob = window.innerWidth <= BREAK;
      if (this.labelEl) {
        this.labelEl.classList.toggle('is-filled', hasValue);
        if (this.labelEl.tagName === 'INPUT') {
          if (hasValue) {
            this.labelEl.value = txt;
            this.labelEl.placeholder = '';
            const col = this.theme === 'dark' ? (onMob ? '#363535' : '#333333') : '#ffffff';
            this.labelEl.style.setProperty('color', col, 'important');
          } else {
            this.labelEl.value = '';
            this.labelEl.placeholder = txt;
            if (this.theme === 'dark') this.labelEl.style.setProperty('color', onMob ? '#363535' : '#333333', 'important');
            else this.labelEl.style.removeProperty('color');
          }
        } else {
          this.labelEl.textContent = txt;
          if (this.theme === 'dark') {
            this.labelEl.style.setProperty('color', onMob ? '#363535' : '#333333', 'important');
          } else if (hasValue) {
            this.labelEl.style.setProperty('color', '#ffffff', 'important');
          } else {
            this.labelEl.style.removeProperty('color');
          }
        }
      }
      if (this._mobLabelEl) {
        this._mobLabelEl.textContent = txt;
        this._mobLabelEl.style.setProperty('color', '#363535', 'important');
      }
    }

    buildMonth(y, m) {
      const { start, end } = this.state;
      const dow = (new Date(y, m, 1).getDay() + 6) % 7;
      const days = new Date(y, m + 1, 0).getDate();
      const cells = [];
      for (let i = 0; i < dow; i++) cells.push({ blank: true });
      for (let d = 1; d <= days; d++) {
        const ts = new Date(y, m, d).getTime();
        cells.push({
          blank: false, day: d, ts,
          isStart: !!start && ts === start,
          isEnd: !!end && ts === end,
          inRange: !!start && !!end && ts > start && ts < end,
          faded: ts < this.todayTs,
          hasEnd: !!end,
        });
      }
      return { title: this.t().months[m] + ' ' + y, cells };
    }

    renderCells(cells, container, palOverride) {
      const pal = palOverride || this.pal();
      container.innerHTML = '';
      cells.forEach(c => {
        if (c.blank) {
          const el = document.createElement('div');
          el.style.cssText = 'height:44px;visibility:hidden;';
          container.appendChild(el);
          return;
        }
        const band = document.createElement('div');
        band.className = 'dp-band';
        if (c.isStart && c.hasEnd && !c.isEnd) band.style.background = `linear-gradient(90deg,transparent 50%,${pal.band} 50%)`;
        else if (c.isEnd && c.hasEnd) band.style.background = `linear-gradient(90deg,${pal.band} 50%,transparent 50%)`;
        else if (c.inRange) band.style.background = pal.band;

        const btn = document.createElement('button');
        btn.className = 'dp-day';
        btn.textContent = String(c.day);

        if (c.faded) {
          btn.style.setProperty('color', pal.faded, 'important');
          btn.disabled = true;
        } else if (c.isStart || c.isEnd) {
          btn.setAttribute('style', 'background:' + pal.selBg + '!important;color:' + pal.selText + '!important;font-weight:600!important;');
        } else {
          btn.style.setProperty('color', pal.calText, 'important');
          btn.addEventListener('mouseenter', () => { btn.style.background = pal.hover; });
          btn.addEventListener('mouseleave', () => { btn.style.background = 'transparent'; });
          btn.addEventListener('click', () => this.pick(c.ts));
        }
        band.appendChild(btn);
        container.appendChild(band);
      });
    }

    pick(ts) {
      const { start, end } = this.state;
      if (!start || (start && end)) { this.state.start = ts; this.state.end = null; }
      else if (ts < start) { this.state.start = ts; this.state.end = null; }
      else { this.state.end = ts; }
      this.update();
      if (this.state.end && window.innerWidth > BREAK) this.closeDesk();
    }

    update() {
      this.updateLabel();
      this.renderDesk();
      if (this._mobScroll) this.renderMob();
      this._syncUrl();
    }

    _parseIso(str) {
      const p = str.split('-').map(Number);
      return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]).getTime() : NaN;
    }

    _isoDate(ts) {
      const d = new Date(ts);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + m + '-' + day;
    }

    _syncUrl() {
      const params = new URLSearchParams(window.location.search);
      if (this.state.start) { params.set('start_date', this._isoDate(this.state.start)); }
      else { params.delete('start_date'); }
      if (this.state.end) { params.set('end_date', this._isoDate(this.state.end)); }
      else { params.delete('end_date'); }
      const qs = params.toString();
      history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
    }

    renderDesk() {
      if (!this._monthEls) return;
      const pal = this.pal();
      this._monthEls.forEach((el, i) => {
        const [y, m] = shiftMonths(this.baseY, this.baseM, this.state.offset + i);
        const month = this.buildMonth(y, m);
        el.querySelector('.dp-mtitle').textContent = month.title;
        const existingDow = el.querySelector('.dp-dow-row');
        if (existingDow) existingDow.parentNode.replaceChild(this._dow(pal.calMuted), existingDow);
        this.renderCells(month.cells, el.querySelector('.dp-cells'));
      });
    }

    renderMob() {
      const t = this.t();
      const mobPal = dpPalette('light', this.accent);

      const existingMobDow = this._mob.querySelector('.dp-dow-row');
      if (existingMobDow) {
        const newDow = this._dow(mobPal.calMuted);
        newDow.style.cssText = existingMobDow.style.cssText;
        existingMobDow.parentNode.replaceChild(newDow, existingMobDow);
      }

      if (this._mobLabelEl) this._mobLabelEl.textContent = this.label();
      if (this._mobTitleEl) this._mobTitleEl.textContent = t.title;
      if (this._mobResetBtn) this._mobResetBtn.textContent = t.clear;
      if (this._mobSearchBtn) this._mobSearchBtn.textContent = t.search;

      this._mobScroll.innerHTML = '';
      for (let k = 0; k < this._mobMonths; k++) {
        const [y, m] = shiftMonths(this.baseY, this.baseM, k);
        const month = this.buildMonth(y, m);
        const wrap = document.createElement('div');
        wrap.className = 'dp-mob-month';
        const title = document.createElement('div');
        title.className = 'dp-mob-mtitle';
        title.style.cssText = 'color:' + mobPal.calText + '!important;font-family:Inter,sans-serif!important;font-size:11px!important;font-weight:300!important;font-style:normal!important;text-transform:uppercase!important;letter-spacing:1.5px!important;text-align:center!important;width:100%!important;';
        title.textContent = month.title;
        wrap.appendChild(title);
        const cells = document.createElement('div');
        cells.className = 'dp-cells';
        this.renderCells(month.cells, cells, mobPal);
        wrap.appendChild(cells);
        this._mobScroll.appendChild(wrap);
      }
      const loadBtn = document.createElement('button');
      loadBtn.className = 'dp-mob-load-more';
      loadBtn.style.setProperty('color', mobPal.calText, 'important');
      loadBtn.style.setProperty('background', 'transparent', 'important');
      loadBtn.textContent = t.loadMore;
      loadBtn.addEventListener('click', () => { this._mobMonths += 3; this.renderMob(); });
      this._mobScroll.appendChild(loadBtn);
    }

    renderPills() {
      const pal = this.pal();
      const opts = this.t().pills;
      this._flexEls.forEach(row => {
        row.innerHTML = '';
        opts.forEach(([v, lbl]) => {
          const on = this.state.flex === v;
          const btn = document.createElement('button');
          btn.className = 'dp-pill';
          btn.textContent = lbl;
          btn.style.cssText = `color:${pal.calText};border-color:${on ? pal.pillActive : pal.pillBorder};font-weight:${on ? '600' : '400'};${on ? 'box-shadow:inset 0 0 0 1px ' + pal.pillActive + ';' : ''}`;
          btn.addEventListener('click', () => { this.state.flex = v; this.update(); });
          row.appendChild(btn);
        });
      });
    }

    _dow(color) {
      const row = document.createElement('div');
      row.className = 'dp-dow-row';
      this.t().dow.forEach(d => {
        const el = document.createElement('div');
        el.className = 'dp-dow';
        el.style.setProperty('color', color, 'important');
        el.textContent = d;
        row.appendChild(el);
      });
      return row;
    }

    _buildPopover() {
      const pal = this.pal();
      const popover = document.createElement('div');
      popover.className = 'dp-popover';
      popover.style.cssText = `background:${pal.popBg};box-shadow:0 30px 70px ${pal.popShadow};`;
      this._popover = popover;

      const monthsRow = document.createElement('div');
      monthsRow.className = 'dp-months';
      if (this._deskMonths === 1) monthsRow.style.width = '100%';
      this._monthEls = [];

      for (let k = 0; k < this._deskMonths; k++) {
        const [y, m] = shiftMonths(this.baseY, this.baseM, this.state.offset + k);
        const month = this.buildMonth(y, m);

        const mEl = document.createElement('div');
        mEl.className = 'dp-month';
        if (this._deskMonths === 1) mEl.style.width = '100%';

        const hdr = document.createElement('div');
        hdr.className = 'dp-mhdr';

        const prevNav = document.createElement('div');
        prevNav.className = 'dp-mnav prev';
        if (k === 0) {
          const b = document.createElement('button');
          b.className = 'dp-mnav-btn';
          b.style.color = pal.navColor;
          b.textContent = '‹';
          b.addEventListener('click', e => {
            e.stopPropagation();
            this.state.offset--;
            this.renderDesk();
          });
          prevNav.appendChild(b);
        }

        const title = document.createElement('div');
        title.className = 'dp-mtitle';
        title.style.cssText = 'color:' + pal.calText + ';font-family:Inter,sans-serif;font-size:15px;font-weight:300;font-style:normal;text-transform:uppercase;letter-spacing:0px;';
        title.textContent = month.title;

        const nextNav = document.createElement('div');
        nextNav.className = 'dp-mnav next';
        if (k === this._deskMonths - 1) {
          const b = document.createElement('button');
          b.className = 'dp-mnav-btn';
          b.style.color = pal.navColor;
          b.textContent = '›';
          b.addEventListener('click', e => {
            e.stopPropagation();
            this.state.offset++;
            this.renderDesk();
          });
          nextNav.appendChild(b);
        }

        hdr.appendChild(prevNav);
        hdr.appendChild(title);
        hdr.appendChild(nextNav);
        mEl.appendChild(hdr);
        mEl.appendChild(this._dow(pal.calMuted));

        const cells = document.createElement('div');
        cells.className = 'dp-cells';
        this.renderCells(month.cells, cells);
        mEl.appendChild(cells);

        this._monthEls.push(mEl);
        monthsRow.appendChild(mEl);
      }

      popover.appendChild(monthsRow);

      popover.addEventListener('click', e => e.stopPropagation());
      document.body.appendChild(popover);
    }

    _buildMobile() {
      const pal = dpPalette('light', this.accent);
      const mob = document.createElement('div');
      mob.className = 'dp-mob';
      mob.style.setProperty('background', pal.popBg, 'important');
      this._mob = mob;

      const closeBtn = mkCloseBtn(() => this.closeMobile());
      mob.appendChild(closeBtn);

      const mobHdr = document.createElement('div');
      mobHdr.className = 'dp-mob-hdr';
      mobHdr.style.cssText =
        'display:flex;flex-direction:column;align-items:center;justify-content:center;' +
        'padding:20px 20px 20px;flex:none;';

      const mobTitle = document.createElement('div');
      mobTitle.className = 'dp-mob-title';
      mobTitle.style.cssText =
        'font-family:Inter,sans-serif!important;font-size:24px!important;font-weight:600!important;font-style:normal!important;' +
        'text-transform:uppercase!important;color:' + pal.calText + '!important;text-align:center!important;';
      mobTitle.textContent = this.t().title;
      this._mobTitleEl = mobTitle;
      mobHdr.appendChild(mobTitle);

      const mobDLabel = document.createElement('div');
      mobDLabel.className = 'dp-mob-dlabel';
      mobDLabel.style.cssText =
        'margin-top:8px;color:#363535!important;' +
        'font-size:14px!important;font-family:Inter,sans-serif!important;text-align:center!important;';
      mobDLabel.textContent = this.label();
      this._mobLabelEl = mobDLabel;
      mobHdr.appendChild(mobDLabel);
      mob.appendChild(mobHdr);

      const dowRow = this._dow(pal.calMuted);
      dowRow.style.cssText = (dowRow.style.cssText || '') +
        'flex:none;' +
        'border-top:1px solid rgba(54,53,53,0.15);border-bottom:1px solid rgba(54,53,53,0.15);' +
        'padding:10px 20px;';

      mob.appendChild(dowRow);

      const mobScroll = document.createElement('div');
      mobScroll.className = 'dp-mob-scroll';
      this._mobScroll = mobScroll;
      mob.appendChild(mobScroll);

      const mobFoot = document.createElement('div');
      mobFoot.className = 'dp-mob-foot';
      mobFoot.style.borderTop = 'none';

      const actions = document.createElement('div');
      actions.className = 'dp-mob-actions';

      const resetBtn = document.createElement('button');
      resetBtn.className = 'dp-mob-reset';
      resetBtn.setAttribute('type', 'button');
      resetBtn.textContent = this.t().clear;
      resetBtn.style.cssText =
        'border:none!important;background:transparent!important;cursor:pointer;font-size:13px!important;font-weight:400!important;' +
        'font-family:Inter,sans-serif!important;color:' + pal.calText + '!important;padding:0!important;text-decoration:none!important;';
      resetBtn.addEventListener('click', () => {
        this.state.start = null;
        this.state.end = null;
        this.state.flex = 'exact';
        this.update();
      });
      this._mobResetBtn = resetBtn;

      const mobSearch = document.createElement('button');
      mobSearch.className = 'dp-mob-search';
      mobSearch.setAttribute('type', 'button');
      mobSearch.textContent = this.t().search;
      mobSearch.style.cssText = `background:${pal.mobSearchBg}!important;color:#f7f5ee!important;border:none!important;`;
      mobSearch.addEventListener('click', () => this.closeMobile());
      this._mobSearchBtn = mobSearch;

      actions.appendChild(resetBtn);
      actions.appendChild(mobSearch);
      mobFoot.appendChild(actions);
      mob.appendChild(mobFoot);

      document.body.appendChild(mob);
    }

    _position() {
      var rect = this.trigger.getBoundingClientRect();
      this._popover.style.top = (rect.bottom + window.scrollY + 12) + 'px';
      if (this._deskMonths === 1) {
        this._popover.style.left      = (rect.left + window.scrollX) + 'px';
        this._popover.style.transform = 'none';
        this._popover.style.width     = rect.width + 'px';
      } else {
        this._popover.style.left      = (rect.left + window.scrollX + rect.width / 2) + 'px';
        this._popover.style.transform = '';
        this._popover.style.width     = '';
      }
    }

    openDesk() { this._position(); this._popover.classList.add('is-open'); this.renderDesk(); }
    closeDesk() { this._popover.classList.remove('is-open'); }
    openMobile() { this._mob.classList.add('is-open'); document.body.style.overflow = 'hidden'; this.renderMob(); setNavbarMob(true); }
    closeMobile() { this._mob.classList.remove('is-open'); document.body.style.overflow = ''; setNavbarMob(false); }

    _attachTrigger() {
      this.trigger.style.cursor = 'pointer';
      this.trigger.addEventListener('click', e => {
        e.stopPropagation();
        if (window.innerWidth < 768) { this.openMobile(); }
        else { this._popover.classList.contains('is-open') ? this.closeDesk() : this.openDesk(); }
      });
      document.addEventListener('click', e => {
        if (!this.trigger.contains(e.target) && !this._popover.contains(e.target)) {
          this.closeDesk();
        }
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // SEARCHBAR MOBILE OVERLAYS
  // ═══════════════════════════════════════════════════════════════════════════════

  var BREAK = 991;

  function isMob() { return window.innerWidth <= BREAK; }

  function setNavbarMob(hidden) {
    if (!isMob()) return;
    var nav = document.querySelector('.navbar_wrapper');
    if (!nav) return;
    nav.style.display = hidden ? 'none' : '';
  }

  var CLOSE_SVG =
    '<svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M14.3706 0.297332C13.9409 -0.112856 13.2597 -0.0964894 12.8495 0.333134L7.46386 5.97859L1.8184 0.592954C1.38878 0.181743 0.70752 0.19811 0.297332 0.628756C-0.112856 1.0594 -0.0964894 1.73964 0.333134 2.14983L5.97859 7.53547L0.592954 13.1809C0.182766 13.6105 0.199133 14.2918 0.628756 14.702C1.05838 15.1122 1.73964 15.0958 2.14983 14.6662L7.53547 9.02074L13.1809 14.4064C13.6105 14.8166 14.2918 14.8002 14.702 14.3706C15.1122 13.9409 15.0958 13.2597 14.6662 12.8495L9.02074 7.46386L14.4064 1.8184C14.8166 1.38878 14.8002 0.70752 14.3706 0.297332Z" fill="#363535"/>' +
    '</svg>';

  function mkCloseBtn(onClick) {
    var btn = document.createElement('button');
    btn.setAttribute('type', 'button');
    btn.style.cssText =
      'position:absolute!important;top:1.5rem!important;left:1.5rem!important;' +
      'background:transparent!important;border:none!important;padding:8px!important;' +
      'cursor:pointer!important;z-index:1!important;line-height:0!important;';
    btn.innerHTML = CLOSE_SVG;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function sbPalette(theme) {
    if (theme === 'dark') {
      return {
        bg: '#363535', text: '#f3efe5',
        border: 'rgba(243,239,229,0.12)', footBg: '#2e2d2d',
        inputBg: 'rgba(243,239,229,0.06)',
        searchBg: '#f3efe5', searchText: '#363535', clearText: '#f3efe5',
      };
    }
    return {
      bg: '#f7f3e6', text: '#363535',
      border: 'rgba(54,53,53,0.10)', footBg: '#fbfaf6',
      inputBg: 'rgba(54,53,53,0.05)',
      searchBg: '#363535', searchText: '#f7f5ee', clearText: '#363535',
    };
  }

  function SBMobile(root) {
    this.root  = root;
    this.theme = root.getAttribute('search-bar') === 'dark' ? 'dark' : 'light';
    this.p     = sbPalette('light');

    this._destOpen        = false;
    this._destInpEl       = null;
    this._dateLblEl       = null;
    this._savedInput      = null;
    this._savedInputStyle = null;
    this._savedListStyle  = null;
    this._savedResStyle   = null;
    this._savedDropdown   = null;
    this._destListEl      = null;
    this._savedDropdownStyle = null;
    this._destInjected    = null;
    this._destObserver    = null;
    this._savedVoyBlock   = null;
    this._savedResClickHandler = null;

    var voyTglId      = root.getAttribute('data-voy-toggle') || 'w-dropdown-toggle-1';
    this._voyTglId    = voyTglId;
    this._voyListId   = voyTglId.replace('-toggle-', '-list-');
    this._destListId  = root.getAttribute('data-dest-list') || 'w-dropdown-list-0';

    this._voy = this._mkOverlay('Voyageur', 'voy');
    document.body.appendChild(this._voy.el);

    this._intercept();
    this._esc();
  }

  SBMobile.prototype._mkOverlay = function (title, type) {
    var self = this, p = this.p;
    var t = I18N[getLang()];

    var el = document.createElement('div');
    el.style.cssText =
      'position:fixed!important;inset:0!important;z-index:9999!important;display:none;flex-direction:column!important;' +
      'max-height:none!important;max-width:none!important;width:auto!important;height:auto!important;' +
      'background:' + p.bg + '!important;';

    var hdr = document.createElement('div');
    hdr.style.cssText =
      'display:flex;align-items:center;justify-content:center;' +
      'padding:20px 20px 16px;flex:none;';

    var titleEl = document.createElement('div');
    titleEl.textContent = title;
    titleEl.style.cssText =
      'font-family:Inter,sans-serif!important;font-size:24px!important;font-weight:600!important;font-style:normal!important;' +
      'text-transform:uppercase!important;color:' + p.text + '!important;text-align:center!important;';

    el.appendChild(mkCloseBtn(function () { self._close(type); }));

    hdr.appendChild(titleEl);
    el.appendChild(hdr);

    var body = document.createElement('div');
    body.className = 'sb-overlay-body';
    body.style.cssText = 'flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;';
    el.appendChild(body);

    var foot = document.createElement('div');
    foot.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;' +
      'padding:14px 30px;' +
      'background:' + p.footBg + '!important;flex:none;';

    var clrBtn = document.createElement('button');
    clrBtn.setAttribute('type', 'button');
    clrBtn.textContent = t.clear;
    clrBtn.style.cssText =
      'border:none!important;background:transparent!important;cursor:pointer;font-size:13px!important;font-weight:400!important;' +
      'font-family:Inter,sans-serif!important;color:' + p.clearText + '!important;padding:0!important;';
    clrBtn.addEventListener('click', function () { self._clear(type); });

    var srchBtn = document.createElement('button');
    srchBtn.setAttribute('type', 'button');
    srchBtn.textContent = t.search;
    srchBtn.style.cssText =
      'border:none!important;cursor:pointer;font-size:13px!important;font-weight:400!important;font-family:Inter,sans-serif!important;' +
      'background:' + p.searchBg + '!important;color:' + p.searchText + '!important;' +
      'padding:0px 20px!important;border-radius:100px!important;height:32px!important;';
    srchBtn.addEventListener('click', function () { self._close(type); });

    foot.appendChild(clrBtn);
    foot.appendChild(srchBtn);
    el.appendChild(foot);

    return { el: el, body: body, clrBtn: clrBtn, srchBtn: srchBtn };
  };

  SBMobile.prototype._intercept = function () {
    var self = this;
    document.addEventListener('click', function (e) {
      if (!isMob()) return;

      var dt = document.getElementById('destination-toggle');
      if (dt && dt.contains(e.target)) {
        e.stopImmediatePropagation();
        if (!self._destOpen) self._openDest();
        return;
      }

      var ph = document.querySelector('[data-placeholder-voyageurs]');
      var vt = (ph && ph.closest('.w-dropdown-toggle')) || document.getElementById(self._voyTglId);
      if (vt && vt.contains(e.target)) {
        e.stopImmediatePropagation();
        self._openVoy();
      }
    }, true);
  };

  SBMobile.prototype._esc = function () {
    var self = this;
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (self._destOpen) self._close('dest');
      if (self._voy.el.style.display !== 'none') self._close('voy');
    });
  };

  SBMobile.prototype._openDest = function () {
    if (this._destOpen) return;

    var self     = this;
    var inp      = document.getElementById('adresse-input');
    var dropdown = document.getElementById('destination-dropdown');
    var list     = (dropdown && dropdown.querySelector('.w-dropdown-list')) || document.getElementById(this._destListId);
    if (!inp || !list || !dropdown) return;
    this._destListEl = list;

    var p = this.p;
    var t = I18N[getLang()];
    this._destOpen  = true;
    this._destInpEl = inp;

    this._savedInput      = { parent: inp.parentNode, next: inp.nextSibling };
    this._savedInputStyle = inp.getAttribute('style');
    this._savedListStyle  = list.getAttribute('style');
    this._savedDropdown   = { parent: dropdown.parentNode, next: dropdown.nextSibling };

    var dateLbl = document.querySelector('[date-picker-label]');
    if (dateLbl && dateLbl !== inp && dateLbl.id === 'adresse-input') {
      dateLbl.removeAttribute('id');
      this._dateLblEl = dateLbl;
    }

    var hdr = document.createElement('div');
    hdr.style.cssText =
      'display:flex;align-items:center;justify-content:center;' +
      'padding:20px 20px 16px;flex:none;';
    var titleEl = document.createElement('div');
    titleEl.textContent = 'Destination';
    titleEl.style.cssText =
      'font-family:Inter,sans-serif!important;font-size:24px!important;font-weight:600!important;' +
      'font-style:normal!important;text-transform:uppercase!important;' +
      'color:' + p.text + '!important;text-align:center!important;';
    hdr.appendChild(titleEl);

    var wrap = document.createElement('div');
    wrap.className = 'sb-dest-input-wrap';
    wrap.style.cssText =
      'display:flex;align-items:center;flex:none;' +
      'border:1px solid #363535!important;border-radius:50px!important;' +
      'padding:12px 16px!important;background:#F7F3E6!important;margin:16px 32px 8px;';
    wrap.appendChild(inp);

    var foot = document.createElement('div');
    foot.style.cssText =
      'position:absolute;bottom:0;left:0;right:0;z-index:1;' +
      'display:flex;align-items:center;justify-content:space-between;' +
      'padding:14px 30px;' +
      'background:' + p.footBg + '!important;';
    var clrBtn = document.createElement('button');
    clrBtn.setAttribute('type', 'button');
    clrBtn.textContent = t.clear;
    clrBtn.style.cssText =
      'border:none!important;background:transparent!important;cursor:pointer;font-size:13px!important;font-weight:400!important;' +
      'font-family:Inter,sans-serif!important;color:' + p.clearText + '!important;padding:0!important;';
    clrBtn.addEventListener('click', function (e) { e.stopPropagation(); self._clear('dest'); });
    var srchBtn = document.createElement('button');
    srchBtn.setAttribute('type', 'button');
    srchBtn.textContent = t.search;
    srchBtn.style.cssText =
      'border:none!important;cursor:pointer;font-size:13px!important;font-weight:400!important;font-family:Inter,sans-serif!important;' +
      'background:' + p.searchBg + '!important;color:' + p.searchText + '!important;padding:0px 20px!important;border-radius:100px!important;height:32px!important;';
    srchBtn.addEventListener('click', function (e) { e.stopPropagation(); self._close('dest'); });
    foot.appendChild(clrBtn); foot.appendChild(srchBtn);

    var destCloseBtn = mkCloseBtn(function (e) { e.stopPropagation(); self._close('dest'); });
    list.insertBefore(destCloseBtn, list.firstChild);
    list.insertBefore(hdr,  list.children[1]);
    list.insertBefore(wrap, list.children[2]);
    list.appendChild(foot);
    this._destInjected = { closeBtn: destCloseBtn, hdr: hdr, wrap: wrap, foot: foot };

    var res = document.getElementById('adresse-results');
    if (res) {
      this._savedResStyle = res.getAttribute('style');
      res.style.cssText = 'position:relative!important;width:100%;flex:1;overflow-y:auto;' +
        '-webkit-overflow-scrolling:touch;padding:0 20px 80px;';
      var applyLight = function (el) {
        if (el.nodeType !== 1) return;
        el.style.setProperty('color', '#363535', 'important');
        el.style.setProperty('background-color', 'transparent', 'important');
      };
      Array.from(res.children).forEach(applyLight);
      var obs = new MutationObserver(function (muts) {
        muts.forEach(function (m) { m.addedNodes.forEach(applyLight); });
      });
      obs.observe(res, { childList: true });
      this._destObserver = obs;
      this._savedResClickHandler = function () {
        if (inp) { inp.blur(); setTimeout(function () { inp.blur(); }, 50); }
      };
      res.addEventListener('pointerdown', this._savedResClickHandler);
    }

    document.body.appendChild(dropdown);
    this._savedDropdownStyle = dropdown.getAttribute('style');
    dropdown.style.cssText =
      'position:fixed!important;inset:0!important;z-index:9999!important;' +
      'background:transparent!important;' +
      'max-height:none!important;max-width:none!important;width:auto!important;height:auto!important;' +
      'overflow:visible!important;transform:none!important;';

    list.style.cssText =
      'position:fixed!important;inset:0!important;z-index:9999!important;' +
      'display:flex!important;flex-direction:column!important;' +
      'background:' + p.bg + '!important;overflow:hidden!important;' +
      'border-radius:0!important;padding:0!important;margin:0!important;' +
      'max-height:none!important;max-width:none!important;width:auto!important;height:auto!important;' +
      'min-width:0!important;min-height:0!important;';

    document.body.style.overflow = 'hidden';
    setNavbarMob(true);
    inp.focus();
  };

  SBMobile.prototype._openVoy = function () {
    if (this._voy.el.style.getPropertyValue('display') === 'flex') return;

    var t = I18N[getLang()];
    this._voy.clrBtn.textContent = t.clear;
    this._voy.srchBtn.textContent = t.search;

    var ph = document.querySelector('[data-placeholder-voyageurs]');
    var voyDropdown = ph ? ph.closest('.w-dropdown') : null;
    var list = (voyDropdown && voyDropdown.querySelector('.w-dropdown-list')) || document.getElementById(this._voyListId);
    if (!list) return;
    var block = list.querySelector('.fs-select_list-block-6');
    if (!block) return;

    this._savedVoyBlock = { parent: block.parentNode, next: block.nextSibling };
    var body = this._voy.body;
    body.innerHTML = '';
    body.appendChild(block);

    body.style.setProperty('padding-top', '16px', 'important');
    block.style.setProperty('background-color', 'transparent', 'important');
    block.querySelectorAll('*').forEach(function (el) {
      el.style.setProperty('color', '#363535', 'important');
      el.style.setProperty('background-color', 'transparent', 'important');
      if (el.tagName === 'BUTTON') el.style.setProperty('border-color', 'rgba(54,53,53,0.25)', 'important');
    });

    this._voy.el.style.setProperty('display', 'flex', 'important');
    document.body.style.overflow = 'hidden';
    setNavbarMob(true);
  };

  SBMobile.prototype._close = function (type) {
    if (type === 'dest') {
      this._restoreDest();
    } else {
      this._voy.el.style.setProperty('display', 'none', 'important');
      this._restoreVoy();
    }
    if (!this._destOpen && this._voy.el.style.display === 'none') {
      document.body.style.overflow = '';
      setNavbarMob(false);
    }
  };

  SBMobile.prototype._restoreDest = function () {
    var dropdown = document.getElementById('destination-dropdown');
    var list     = this._destListEl || document.getElementById(this._destListId);
    var inp      = this._destInpEl;
    var res      = document.getElementById('adresse-results');

    if (inp && this._savedInput) {
      if (this._savedInputStyle) inp.setAttribute('style', this._savedInputStyle);
      else inp.removeAttribute('style');
      this._savedInput.parent.insertBefore(inp, this._savedInput.next);
    }
    this._destInpEl = null; this._savedInput = null; this._savedInputStyle = null;

    if (this._destInjected) {
      var di = this._destInjected;
      [di.closeBtn, di.hdr, di.wrap, di.foot].forEach(function (el) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
      this._destInjected = null;
    }

    if (list) {
      if (this._savedListStyle) list.setAttribute('style', this._savedListStyle);
      else list.removeAttribute('style');
    }
    this._savedListStyle = null;

    if (this._destObserver) { this._destObserver.disconnect(); this._destObserver = null; }
    if (res && this._savedResClickHandler) {
      res.removeEventListener('pointerdown', this._savedResClickHandler);
      this._savedResClickHandler = null;
    }
    if (res) {
      if (this._savedResStyle) res.setAttribute('style', this._savedResStyle);
      else res.removeAttribute('style');
    }
    this._savedResStyle = null;

    if (this._dateLblEl) {
      this._dateLblEl.id = 'adresse-input';
      this._dateLblEl = null;
    }

    if (dropdown) {
      if (this._savedDropdownStyle) dropdown.setAttribute('style', this._savedDropdownStyle);
      else dropdown.removeAttribute('style');
    }
    this._savedDropdownStyle = null;
    if (dropdown && this._savedDropdown) {
      this._savedDropdown.parent.insertBefore(dropdown, this._savedDropdown.next);
    }
    this._savedDropdown = null;
    this._destListEl = null;

    this._destOpen = false;
  };

  SBMobile.prototype._restoreVoy = function () {
    if (!this._savedVoyBlock) return;
    var block = this._voy.body.querySelector('.fs-select_list-block-6');
    if (block) {
      block.style.removeProperty('background-color');
      block.querySelectorAll('*').forEach(function (el) {
        el.style.removeProperty('color');
        el.style.removeProperty('background-color');
        el.style.removeProperty('border-color');
      });
      this._savedVoyBlock.parent.insertBefore(block, this._savedVoyBlock.next);
    }
    this._voy.body.style.removeProperty('padding-top');
    this._savedVoyBlock = null;
  };

  SBMobile.prototype._clear = function (type) {
    var params = new URLSearchParams(window.location.search);
    if (type === 'dest') {
      var inp = this._destInpEl;
      if (!inp) return;
      inp.value = '';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.focus();
      ['region', 'ville', 'pays', 'bien', 'zoom', 'lat', 'lon'].forEach(function (k) { params.delete(k); });
    } else {
      this._voy.body.querySelectorAll('input[type="number"]').forEach(function (inp) {
        var min = parseInt(inp.getAttribute('min'), 10);
        inp.value = String(isNaN(min) ? 0 : min);
        inp.dispatchEvent(new Event('input',  { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      });
      if (typeof window.updateVoyageursPlaceholder === 'function') window.updateVoyageursPlaceholder();
      ['adult', 'total_traveler', 'children', 'baby', 'animaux'].forEach(function (k) { params.delete(k); });
    }
    var qs = params.toString();
    history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
  };

  // ═══════════════════════════════════════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════════════════════════════════════

  function init() {
    var _ccOpen = { destination: false, date: false, voyageur: false };

    function showCrossClear(type) {
      document.querySelectorAll('[cross-clear="' + type + '"]').forEach(function (el) {
        el.style.setProperty('display', 'block', 'important');
      });
    }
    function hideCrossClear(type) {
      document.querySelectorAll('[cross-clear="' + type + '"]').forEach(function (el) {
        el.style.removeProperty('display');
      });
    }
    function checkAndShowCrossClear(type) {
      if (!_ccOpen[type]) { hideCrossClear(type); return; }
      var show = false;
      if (type === 'destination') {
        var inp = document.getElementById('adresse-input');
        var val = inp ? inp.value.trim() : '';
        var p = new URLSearchParams(window.location.search);
        show = val.length > 0 || ['region', 'ville', 'pays', 'bien'].some(function (k) { return p.has(k); });
      } else if (type === 'date') {
        document.querySelectorAll('[date-picker], .fs-select-6').forEach(function (el) {
          if (el._dp && el._dp.state.start) show = true;
        });
      } else if (type === 'voyageur') {
        var pv = new URLSearchParams(window.location.search);
        show = parseInt(pv.get('total_traveler'), 10) > 0;
        if (!show) {
          document.querySelectorAll('.fs-select_list-block-6 input[type="number"]').forEach(function (inp) {
            if (parseInt(inp.value, 10) > (parseInt(inp.getAttribute('min'), 10) || 0)) show = true;
          });
        }
        if (!show) {
          var vEl = document.querySelector('[data-placeholder-voyageurs]');
          if (vEl && vEl.classList.contains('is-filled')) show = true;
        }
      }
      show ? showCrossClear(type) : hideCrossClear(type);
    }

    function _patchDp(dp) {
      var oOpenDesk   = dp.openDesk.bind(dp);
      var oCloseDesk  = dp.closeDesk.bind(dp);
      var oOpenMob    = dp.openMobile.bind(dp);
      var oCloseMob   = dp.closeMobile.bind(dp);
      var oUpdate     = dp.update.bind(dp);
      dp.openDesk    = function () { oOpenDesk();  _ccOpen.date = true;  checkAndShowCrossClear('date'); };
      dp.closeDesk   = function () { oCloseDesk(); _ccOpen.date = false; hideCrossClear('date'); };
      dp.openMobile  = function () { oOpenMob();   _ccOpen.date = true;  checkAndShowCrossClear('date'); };
      dp.closeMobile = function () { oCloseMob();  _ccOpen.date = false; hideCrossClear('date'); };
      dp.update      = function () { oUpdate();    checkAndShowCrossClear('date'); };
    }

    var _firstSbEl  = document.querySelector('[search-bar]');
    var _voyTglId   = (_firstSbEl && _firstSbEl.getAttribute('data-voy-toggle'))  || 'w-dropdown-toggle-1';
    var _destListId = (_firstSbEl && _firstSbEl.getAttribute('data-dest-list'))   || 'w-dropdown-list-0';
    var _voyListId  = _voyTglId.replace('-toggle-', '-list-');

    document.addEventListener('click', function (e) {
      if (e.target.closest('[cross-clear]')) return;
      var dt = document.getElementById('destination-toggle');
      if (dt && dt.contains(e.target)) { _ccOpen.destination = true; checkAndShowCrossClear('destination'); }
      var _ph = document.querySelector('[data-placeholder-voyageurs]');
      var vt = (_ph && _ph.closest('.w-dropdown-toggle')) || document.getElementById(_voyTglId);
      if (vt && vt.contains(e.target)) { _ccOpen.voyageur = true; checkAndShowCrossClear('voyageur'); }
    }, true);

    document.querySelectorAll('[search-bar]').forEach(function (el) {
      if (el._sbm) return;
      var theme = el.getAttribute('search-bar') || 'light';
      var dpTheme      = (theme === 'dark' || theme === 'dark-short') ? 'dark' : 'light';
      var singleMonth  = theme === 'dark-short';

      var dpLabel   = el.querySelector('[date-picker-label]');
      var dpTrigger = dpLabel ? dpLabel.closest('.fs-select-6') : null;
      if (dpTrigger && !dpTrigger._dp) {
        var accent = dpTrigger.getAttribute('date-picker-accent') || '#363535';
        dpTrigger._dp = new DatePickerWidget(dpTrigger, dpTheme, accent, { singleMonth: singleMonth });
        _patchDp(dpTrigger._dp);
      }

      el._sbm = new SBMobile(el);

      ;(function (sbm) {
        var oRestoreDest = sbm._restoreDest.bind(sbm);
        var oClose       = sbm._close.bind(sbm);
        sbm._restoreDest = function () { oRestoreDest(); _ccOpen.destination = false; hideCrossClear('destination'); };
        sbm._close       = function (type) {
          oClose(type);
          if (type === 'voy') { _ccOpen.voyageur = false; hideCrossClear('voyageur'); }
        };
      }(el._sbm));

      // ── dark-short guided flow ─────────────────────────────────────────────
      if (theme === 'dark-short' && dpTrigger && dpTrigger._dp) {
        (function (_dp, _sbm) {
          function isVoyFilled() {
            var vEl = document.querySelector('[data-placeholder-voyageurs]');
            if (vEl && vEl.classList.contains('is-filled')) return true;
            var pv = new URLSearchParams(window.location.search);
            if (parseInt(pv.get('total_traveler'), 10) > 0) return true;
            var filled = false;
            document.querySelectorAll('.fs-select_list-block-6 input[type="number"]').forEach(function (inp) {
              if (parseInt(inp.value, 10) > (parseInt(inp.getAttribute('min'), 10) || 0)) filled = true;
            });
            return filled;
          }
          function isDateFilled() {
            return !!(_dp && _dp.state && _dp.state.start);
          }
          function activateChoiceStep() {
            var btn = document.querySelector('[resa="open-resa"]');
            if (btn) setTimeout(function () { btn.click(); }, 0);
          }

          // Valider date → ouvre voyageurs si pas rempli, sinon active le panel
          if (_dp._mobSearchBtn) {
            _dp._mobSearchBtn.addEventListener('click', function () {
              if (!isMob()) return;
              if (!isVoyFilled()) { _sbm._openVoy(); }
              else { activateChoiceStep(); }
            });
          }

          // Valider voyageurs → ouvre date si pas rempli, sinon active le panel
          if (_sbm._voy && _sbm._voy.srchBtn) {
            _sbm._voy.srchBtn.addEventListener('click', function () {
              if (!isMob()) return;
              if (!isDateFilled()) { _dp.openMobile(); }
              else { activateChoiceStep(); }
            });
          }
        }(dpTrigger._dp, el._sbm));
      }
    });

    document.querySelectorAll('[date-picker]').forEach(function (el) {
      if (el._dp) return;
      var theme  = el.getAttribute('date-picker') || 'light';
      var accent = el.getAttribute('date-picker-accent') || '#363535';
      el._dp = new DatePickerWidget(el, theme, accent);
      _patchDp(el._dp);
    });

    document.addEventListener('click', function (e) {
      if (isMob()) return;
      var dt = document.getElementById('destination-toggle');
      var dl = document.getElementById(_destListId);
      if ((!dt || !dt.contains(e.target)) && (!dl || !dl.contains(e.target))) {
        if (_ccOpen.destination) { _ccOpen.destination = false; hideCrossClear('destination'); }
      }
      var _ph2 = document.querySelector('[data-placeholder-voyageurs]');
      var vt = (_ph2 && _ph2.closest('.w-dropdown-toggle')) || document.getElementById(_voyTglId);
      var voyDrop = _ph2 ? _ph2.closest('.w-dropdown') : null;
      var vl = (voyDrop && voyDrop.querySelector('.w-dropdown-list')) || document.getElementById(_voyListId);
      if ((!vt || !vt.contains(e.target)) && (!vl || !vl.contains(e.target))) {
        if (_ccOpen.voyageur) { _ccOpen.voyageur = false; hideCrossClear('voyageur'); }
      }
    });

    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'adresse-input') checkAndShowCrossClear('destination');
    }, true);

    var _voyPlaceholder = document.querySelector('[data-placeholder-voyageurs]');
    if (_voyPlaceholder) {
      new MutationObserver(function () {
        checkAndShowCrossClear('voyageur');
      }).observe(_voyPlaceholder, { attributes: true, attributeFilter: ['class'] });
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[open-date-picker]');
      if (!btn) return;
      e.preventDefault();
      var lbl = document.querySelector('[date-picker-label]');
      if (!lbl) return;
      var dpTrigger = lbl.closest('.fs-select-6') || lbl.closest('[date-picker]');
      if (!dpTrigger || !dpTrigger._dp) return;
      var dp = dpTrigger._dp;
      var remPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
      var top = dpTrigger.getBoundingClientRect().top + window.scrollY - 5 * remPx;
      window.scrollTo({ top: top, behavior: 'smooth' });
      setTimeout(function () {
        if (window.innerWidth < 768) { dp.openMobile(); }
        else { dp.openDesk(); }
      }, 350);
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('#clear-all')) return;
      document.querySelectorAll('[date-picker], .fs-select-6')
        .forEach(function (el) {
          var dp = el._dp;
          if (!dp) return;
          dp.state.start = null;
          dp.state.end   = null;
          dp.state.flex  = 'exact';
          dp.update();
        });
    });

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[cross-clear]');
      if (!btn) return;
      e.stopImmediatePropagation();
      e.stopPropagation();
      e.preventDefault();
      var type   = btn.getAttribute('cross-clear');
      var params = new URLSearchParams(window.location.search);

      if (type === 'destination') {
        var inp = document.getElementById('adresse-input');
        if (inp) {
          inp.value = '';
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
        ['region', 'ville', 'pays', 'bien', 'zoom', 'lat', 'lon'].forEach(function (k) { params.delete(k); });
        history.replaceState(null, '', window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash);

      } else if (type === 'voyageur') {
        document.querySelectorAll('.fs-select_list-block-6 input[type="number"]').forEach(function (inp) {
          var min = parseInt(inp.getAttribute('min'), 10);
          inp.value = String(isNaN(min) ? 0 : min);
          inp.dispatchEvent(new Event('input',  { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        });
        if (typeof window.updateVoyageursPlaceholder === 'function') window.updateVoyageursPlaceholder();
        ['adult', 'total_traveler', 'children', 'baby', 'animaux'].forEach(function (k) { params.delete(k); });
        history.replaceState(null, '', window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash);

      } else if (type === 'date') {
        document.querySelectorAll('[date-picker], .fs-select-6').forEach(function (el) {
          var dp = el._dp;
          if (!dp) return;
          dp.state.start = null;
          dp.state.end   = null;
          dp.state.flex  = 'exact';
          dp.update();
        });
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
