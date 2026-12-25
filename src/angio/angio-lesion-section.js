// Lesion picker and lesion card of the angiography studio (hidden while a case runs).

import { CLINICAL_LESIONS, STANDARD_ANGIO_VIEWS } from './angio-data.js';

/**
 * @param {{ isTr: boolean, lesion: object, systemId: string, activeLesionId: string }} p
 * @returns {string} HTML for the picker and, when a lesion is chosen, its card
 */
export function lesionPickerHtml({ isTr, lesion, systemId, activeLesionId }) {
  return `
            <div class="angio-preset-head">
              <span>🩺 ${isTr ? 'Klinik Lezyon & Bifurkasyon Darlığı Simülatörü' : 'Clinical Lesion & Bifurcation Simulator'}</span>
            </div>
            <div class="angio-lesion-picker">
              <label for="angio-lesion-select">${isTr ? 'Simüle Edilecek Koroner Darlık:' : 'Select Coronary Lesion:'}</label>
              <select id="angio-lesion-select" class="angio-select">
                ${CLINICAL_LESIONS.filter(l => l.id === 'none' || l.system === systemId).map(l => `
                  <option value="${l.id}" ${l.id === activeLesionId ? 'selected' : ''}>
                    ${isTr ? l.nameTr : l.nameEn}
                  </option>
                `).join('')}
              </select>
            </div>

            ${lesion.id !== 'none' ? `
              <div class="angio-lesion-card">
                <div class="angio-lesion-head">
                  <strong>${isTr ? lesion.nameTr : lesion.nameEn}</strong>
                  <span class="angio-lesion-pct">-%${lesion.pct}</span>
                </div>
                <p class="angio-lesion-desc">${isTr ? lesion.descTr : lesion.descEn}</p>
                ${lesion.bestViewId ? `
                  <div class="angio-lesion-rec-row">
                    <span>💡 ${isTr ? 'Önerilen Altın Standart Açı:' : 'Recommended Optimal View:'}</span>
                    <button type="button" class="angio-jump-view-btn" data-jump-view="${lesion.bestViewId}">
                      ${STANDARD_ANGIO_VIEWS.find(v => v.id === lesion.bestViewId)?.name || lesion.bestViewId}
                    </button>
                  </div>
                ` : ''}
              </div>
            ` : ''}`;
}
