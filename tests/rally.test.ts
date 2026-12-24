import { describe, expect, it } from 'vitest';
import {
  HIT_HEIGHT,
  RALLY_TIMING,
  STRIKE_HEIGHT,
  feedArc,
  feedFlightMs,
  judgeSwing,
  returnArc,
  ringRadius,
  inSwingWindow,
  RING_TARGET,
} from '../src/game/minigames/tennis/rally';

describe('tennis rally rules', () => {
  it('accepts a generous window around the moment the ball arrives', () => {
    expect(judgeSwing(0)).toBe('great');
    expect(judgeSwing(-RALLY_TIMING.great)).toBe('great');
    expect(judgeSwing(RALLY_TIMING.great)).toBe('great');
    expect(judgeSwing(-RALLY_TIMING.early)).toBe('good');
    expect(judgeSwing(RALLY_TIMING.late)).toBe('good');
    expect(judgeSwing(-RALLY_TIMING.early - 1)).toBe('early');
    expect(judgeSwing(RALLY_TIMING.late + 1)).toBe('late');
    // At least half a second to hit each ball.
    expect(RALLY_TIMING.early + RALLY_TIMING.late).toBeGreaterThanOrEqual(500);
  });

  it('feeds the first balls slowest, never faster than a comfortable pace', () => {
    const flights = Array.from({ length: 10 }, (_, ball) => feedFlightMs(ball));
    expect(flights[0]).toBe(1500);
    for (let i = 1; i < flights.length; i++) {
      expect(flights[i]).toBeLessThanOrEqual(flights[i - 1]!);
      expect(flights[i]).toBeGreaterThanOrEqual(1150);
    }
  });

  it('flies a fed ball from his racket, bounces it once and meets her racket', () => {
    const from = { x: 100, y: 100 };
    const to = { x: 120, y: 280 };
    expect(feedArc(from, to, 0)).toEqual({ ...from, height: STRIKE_HEIGHT });
    expect(feedArc(from, to, 1)).toEqual({ ...to, height: HIT_HEIGHT });
    // Over the net the ball is well above it.
    expect(feedArc(from, to, 0.3).height).toBeGreaterThan(25);
    // One bounce: the height touches the floor exactly once on the way.
    const heights = Array.from({ length: 101 }, (_, i) => feedArc(from, to, i / 100).height);
    expect(heights.filter((height) => height < 0.5).length).toBeGreaterThan(0);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
    const bounce = heights.findIndex((height) => height < 0.5);
    expect(heights.slice(bounce + 3).every((height) => height > 0.5)).toBe(true);
    // Past her, a missed ball keeps going and comes down.
    const past = feedArc(from, to, 1.4);
    expect(past.y).toBeGreaterThan(to.y);
    expect(past.height).toBeGreaterThanOrEqual(0);
  });

  it('sends a return back in one high arc', () => {
    const from = { x: 120, y: 280 };
    const to = { x: 90, y: 90 };
    expect(returnArc(from, to, 0)).toEqual({ ...from, height: HIT_HEIGHT });
    expect(returnArc(from, to, 1)).toEqual({ ...to, height: 0 });
    expect(returnArc(from, to, 0.5).height).toBeGreaterThan(40);
  });

  it('closes the timing ring onto the ball as it arrives', () => {
    expect(ringRadius(0)).toBe(0);
    expect(ringRadius(1.01)).toBe(0);
    const radii = [0.3, 0.5, 0.7, 0.9, 1].map(ringRadius);
    for (let i = 1; i < radii.length; i++) expect(radii[i]).toBeLessThan(radii[i - 1]!);
    expect(radii.at(-1)).toBeGreaterThan(0);
    expect(radii.at(-1)).toBeLessThanOrEqual(8);
  });
});

describe('the swing window on the ring', () => {
  it('shows the whole time a swing returns the ball, not only the last instant', () => {
    const flight = 1100;
    expect(inSwingWindow(flight - RALLY_TIMING.early - 1, flight)).toBe(false);
    expect(inSwingWindow(flight - RALLY_TIMING.early, flight)).toBe(true);
    expect(inSwingWindow(flight, flight)).toBe(true);
    expect(inSwingWindow(flight + RALLY_TIMING.late, flight)).toBe(true);
    expect(inSwingWindow(flight + RALLY_TIMING.late + 1, flight)).toBe(false);
    // The closing ring ends on the mark.
    expect(ringRadius(1)).toBe(RING_TARGET);
  });
});
