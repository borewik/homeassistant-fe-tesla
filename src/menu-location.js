import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { TeslaBase } from './tesla-base.js';

import { sharedStyles, locationStyles } from './styles.js';
import { ICONS } from './icons.js';

class TeslaMenuLocation extends TeslaBase {

  static get styles() { return [sharedStyles, locationStyles]; }

  constructor() {
    super();
    this._mapCard     = null;
    this._mapEntityId = null;
    this._loadingMap  = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this._ensureMapCard();
  }

  updated(changedProps) {
    if (changedProps.has('hass') || changedProps.has('config')) {
      this._ensureMapCard();
      if (this._mapCard && this.hass) {
        this._mapCard.hass = this.hass;
      }
    }
  }

  async _ensureMapCard() {
    if (!this.config || !this.hass || !window.loadCardHelpers) return;
    const entityId = this._eid(this.E.LOCATION);
    if (!entityId) return;

    if (this._mapCard && this._mapEntityId === entityId) {
      this._mapCard.hass = this.hass;
      return;
    }
    if (this._loadingMap) return;

    this._loadingMap = true;
    try {
      const helpers = await window.loadCardHelpers();
      const el = helpers.createCardElement({
        type: 'map',
        entities: [{ entity: entityId }],
        default_zoom: 15,
        hours_to_show: 0,
        theme_mode: 'dark',
      });
      el.hass = this.hass;
      this._mapEntityId = entityId;
      this._mapCard = el;
      this.requestUpdate();
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    } catch (e) {
      console.error('[tesla-card] failed to load map card', e);
    } finally {
      this._loadingMap = false;
    }
  }

  render() {
    if (!this.config || !this.hass) return html``;

    const locationState = this._val(this.E.LOCATION);
    const hasLocation   = locationState && locationState !== 'unknown' && locationState !== 'unavailable';
    const subtitle      = hasLocation
      ? locationState.charAt(0).toUpperCase() + locationState.slice(1).replace(/_/g, ' ')
      : null;

    return html`
      <div class="location-menu${this.layout === 'landscape' ? ' landscape' : ''}">
        <div class="panel-header">
          <button class="panel-back" @click=${this._close}>
            <span class="icon">${unsafeHTML(ICONS['chevron-left'])}</span>
          </button>
          <div class="panel-title-block">
            <span class="panel-title">Location</span>
            ${subtitle ? html`<span class="panel-subtitle">${subtitle}</span>` : ''}
          </div>
        </div>
        <div class="loc-map-area">
          ${this._mapCard ?? ''}
        </div>
      </div>
    `;
  }
}

customElements.define('tesla-menu-location', TeslaMenuLocation);
