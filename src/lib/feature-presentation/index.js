import { driver } from 'driver.js';
import { nextTick } from 'vue';
import { restRepo } from '@/repo/restRepo';
import { FEATURE_PRESENTATIONS } from './features';

let _presenter;
let newFeatures = [];
let featuresToPresent = [];

const getIdFromElement = el => el.split('--')[1];

const init = async () => {
  const seenFeatures = await restRepo.getFeaturePresentations();
  // console.blabla('SEEN FEATURES', seenFeatures);
  newFeatures = FEATURE_PRESENTATIONS
    .filter(({ element }) => !seenFeatures.includes(getIdFromElement(element)));
  if(!newFeatures.length) return;
  _presenter = driver();
};

const storePresentedFeatures = () => {
  // Store in DB
  const ids = featuresToPresent.map(({ element }) => getIdFromElement(element));
  restRepo.saveFeaturePresentationProgress(ids);
  // Also update in memory
  newFeatures = newFeatures
    .filter(({ element }) => !featuresToPresent
      .map(({ element }) => element)
      .includes(element));
  featuresToPresent = [];
};

const prepareForRoute = ({ name }) => {
  if(!_presenter) return;
  _presenter.destroy();

  featuresToPresent = newFeatures
    .filter(({ routeName }) => routeName === name);
  if(!featuresToPresent.length) return;

  const hasMultiple = featuresToPresent.length > 1;

  _presenter.setConfig({
    steps: featuresToPresent,
    onNextClick: (_el, _step, { state }) => {
      if(state.activeIndex === featuresToPresent.length - 1) storePresentedFeatures();
      _presenter.moveNext();
    },
    showProgress: hasMultiple,
    showButtons: [ 'next', 'close', ...(hasMultiple ? [ 'previous' ] : []) ],
    nextBtnText: 'Next',
    prevBtnText: 'Previous',
    doneBtnText: 'Don\'t show again',
    stagePadding: 8,
    stageRadius: 4,
  });
};

const show = () => {
  if(!_presenter || !featuresToPresent.length) return;
  nextTick(_presenter.drive);
};

export const featurePresentation = { init, prepareForRoute, show };
