import {canonicalTemplate} from './MaraoNames.js';
import {cameraPlaybackKey} from './MaraoCameraOptions.js';

export function preloadCameras(config) {
  const cameras = new Map();
  const visit = card => {
    if (!card || typeof card !== 'object') return;
    const template = canonicalTemplate(card.template);
    if (['custom:marao-popup-card', 'custom:marao-native-popup-card'].includes(card.type) || template === 'md_popup_card') return;
    const entity = card.entity || card.entity_id;
    if ((template === 'md_camera_card' || ['custom:marao-camera-card', 'custom:marao-native-camera-card'].includes(card.type))
      && card.tap_action?.action !== 'fullscreen' && card.variables?.preload_stream === true && /^camera\.[a-z0-9_]+$/.test(entity)) {
      cameras.set(cameraPlaybackKey(entity, card.variables), card.entity === entity ? card : {...card, entity});
    }
    for (const children of [card.cards, card.sections]) if (Array.isArray(children)) children.forEach(visit);
    if (card.card) visit(card.card);
  };
  if (Array.isArray(config?.views)) for (const view of config.views) if (!view?.marao_popup) visit(view);
  return cameras;
}
