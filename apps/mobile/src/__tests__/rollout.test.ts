import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDeviceId, newDeviceId } from '../data/deviceId';
import { bucketOf, versionFor } from '../data/rollout';

const devices = Array.from({ length: 10_000 }, newDeviceId);
const release = (percent: number) => ({
  percent,
  version: { versionId: 'new', layout: 'new' },
  fallback: { versionId: 'old', layout: 'old' },
});
const onNew = (percent: number) =>
  devices.filter((id) => versionFor(id, release(percent)).versionId === 'new');

test('a phone always gets the same answer', () => {
  // Fixed values: changing the hash would move real phones between versions mid-rollout.
  expect(bucketOf('6f1c1d5e-0000-4000-8000-000000000001', 'version-a')).toBe(59);
  expect(bucketOf('6f1c1d5e-0000-4000-8000-000000000001', 'version-b')).toBe(75);
});

test('close to the chosen share of phones get the new version', () => {
  expect(onNew(10).length / devices.length).toBeCloseTo(0.1, 1);
  expect(onNew(50).length / devices.length).toBeCloseTo(0.5, 1);
  expect(onNew(100)).toHaveLength(devices.length);
});

test('widening a rollout never takes the new version away from a phone', () => {
  const wider = new Set(onNew(50));
  expect(onNew(10).every((id) => wider.has(id))).toBe(true);
});

test('each version picks its own phones, so the same people are not always first', () => {
  const early = devices.filter((id) => bucketOf(id, 'a') < 10);
  const both = early.filter((id) => bucketOf(id, 'b') < 10);
  expect(both.length / early.length).toBeLessThan(0.2);
});

test('without a fallback every phone gets the version', () => {
  expect(versionFor('any', { ...release(1), fallback: null }).versionId).toBe('new');
});

test('a phone keeps its id between starts', async () => {
  const first = await getDeviceId(AsyncStorage);
  expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(await getDeviceId(AsyncStorage)).toBe(first);
});

test('storage that fails still gives an id', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  const broken = {
    getItem: () => Promise.reject(new Error('full')),
    setItem: () => Promise.reject(new Error('full')),
  };
  expect(await getDeviceId(broken)).toHaveLength(36);
  jest.restoreAllMocks();
});
