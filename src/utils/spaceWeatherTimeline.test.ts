import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeTimelineState,
  getStageFromProgress,
  STAGE_ANCHORS,
} from './spaceWeatherTimeline.ts';

describe('spaceWeatherTimeline', () => {
  it('starts in Stage 1 with zero dashboard UI and calm baseline space weather', () => {
    const state = computeTimelineState(0);
    assert.equal(state.stage, 1);
    assert.equal(state.flareReach, 0);
    assert.equal(state.solarSpotlightOpacity, 0);
    assert.equal(state.dashboardOpacity, 0);
    assert.equal(state.cardsOpacity, 0);
    assert.equal(state.chartsOpacity, 0);
  });

  it('activates solar flare progression in Stage 2 without showing dashboard UI', () => {
    const state = computeTimelineState(STAGE_ANCHORS[2]);
    assert.equal(state.stage, 2);
    assert.ok(state.flareReach > 0.25 && state.flareReach < 0.85);
    assert.ok(state.flareIntensity > 0.3);
    assert.equal(state.dashboardOpacity, 0);
    assert.equal(state.solarSpotlightOpacity, 0);
  });

  it('reaches magnetospheric impact climax in Stage 3', () => {
    const state = computeTimelineState(STAGE_ANCHORS[3]);
    assert.equal(state.stage, 3);
    assert.ok(state.flareReach > 0.9);
    assert.ok(state.magnetosphereStress > 0.85);
    assert.ok(state.earthAuroraGlow > 0.85);
    assert.equal(state.dashboardOpacity, 0);
  });

  it('introduces prominent Solar Activity spotlight in Stage 4 before full dashboard', () => {
    const state = computeTimelineState(STAGE_ANCHORS[4]);
    assert.equal(state.stage, 4);
    assert.ok(state.solarSpotlightOpacity > 0.7);
    assert.equal(state.dashboardOpacity, 0);
  });

  it('transitions from Normal to Elevated dashboard telemetry inside Stage 5', () => {
    const normalDash = computeTimelineState(0.79);
    assert.equal(normalDash.stage, 5);
    assert.equal(normalDash.activityLevel, 'normal');
    assert.equal(normalDash.flareClass, 'C4.2');
    assert.equal(normalDash.gScale, 'G1');
    assert.equal(normalDash.impactTiles[0].status, 'Low');
    assert.equal(normalDash.impactTiles[2].status, 'Normal');
    assert.ok(normalDash.dashboardOpacity > 0.9);

    const elevatedDash = computeTimelineState(0.95);
    assert.equal(elevatedDash.stage, 5);
    assert.equal(elevatedDash.activityLevel, 'elevated');
    assert.equal(elevatedDash.flareClass, 'M2.3');
    assert.equal(elevatedDash.gScale, 'G2');
    assert.equal(elevatedDash.impactTiles[0].status, 'Possible');
    assert.equal(elevatedDash.impactTiles[2].status, 'Caution');
    assert.ok(elevatedDash.solarWindSpeed > 600);
    assert.ok(elevatedDash.flareReach > 0.95);
  });

  it('smoothly reverses sequence when progress decreases', () => {
    const high = computeTimelineState(0.96);
    const backToNormal = computeTimelineState(0.78);
    const backToStage1 = computeTimelineState(0.05);

    assert.equal(high.activityLevel, 'elevated');
    assert.equal(backToNormal.activityLevel, 'normal');
    assert.ok(backToNormal.solarWindSpeed < high.solarWindSpeed);
    assert.equal(backToStage1.stage, 1);
    assert.equal(backToStage1.dashboardOpacity, 0);
  });

  it('clamps out-of-range inputs safely', () => {
    assert.equal(getStageFromProgress(-2), 1);
    assert.equal(getStageFromProgress(5), 5);
    assert.equal(computeTimelineState(Number.NaN).progress, 0);
  });
});
