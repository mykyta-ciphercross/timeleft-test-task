import { onboardingStep, ONBOARDING_STEPS } from '../components/OnboardingLayout';

describe('onboardingStep (the fixed progress bar in the onboarding layout)', () => {
  it.each([
    ['/onboarding/welcome', 1],
    ['/onboarding/location', 2],
    ['/onboarding/city', 3],
    ['/onboarding/city/', 3],
    ['/onboarding', 1],
    ['/somewhere-else', 1],
  ])('%s → step %i', (path, step) => {
    expect(onboardingStep(path)).toBe(step);
  });

  it('ends on the last step', () => {
    expect(onboardingStep('/onboarding/city')).toBe(ONBOARDING_STEPS);
  });
});
