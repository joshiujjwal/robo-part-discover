import { describe, expect, it } from 'vitest';
import {
  compareArchitectures,
  getQuestions,
  getSubsystems,
} from '../../src/discovery/planner.js';
import { BRIEF } from '../fixtures/builds.js';

describe('goal-first discovery', () => {
  it('asks purpose and morphology before choosing parts for a humanoid', () => {
    const questions = getQuestions({
      ...BRIEF,
      description: 'humanoid',
      purpose: 'unknown',
      morphology: 'unknown',
      mobility: 'unknown',
      capabilities: [],
    });
    expect(questions.slice(0, 2).map((question) => question.field)).toEqual([
      'purpose',
      'morphology',
    ]);
    expect(questions.map((question) => question.field)).not.toContain(
      'microcontroller',
    );
  });

  it('does not recommend wheeled or stationary forms when walking is required', () => {
    const options = compareArchitectures({
      ...BRIEF,
      mobility: 'walking',
      capabilities: ['walking'],
    });
    expect(
      options.find((option) => option.id === 'biped')?.fitsRequirements,
    ).toBe(true);
    expect(
      options
        .filter((option) => option.id !== 'biped')
        .every((option) => !option.fitsRequirements),
    ).toBe(true);
    expect(options.find((option) => option.id === 'biped')?.support).toBe(
      'exploration-only',
    );
  });

  it('keeps payload questions out of an interaction-only project', () => {
    const questions = getQuestions({
      ...BRIEF,
      capabilities: ['speech', 'gestures'],
    });
    expect(questions.map((question) => question.field)).not.toContain(
      'payloadKg',
    );
    expect(
      getQuestions({ ...BRIEF, capabilities: ['grasping'] }).map(
        (question) => question.field,
      ),
    ).toContain('payloadKg');
  });

  it('offers stationary interaction and respects required humanoid morphology', () => {
    const options = compareArchitectures({
      ...BRIEF,
      morphology: 'humanoid',
      morphologyStrength: 'required',
      mobility: 'stationary',
      capabilities: ['speech', 'gestures'],
    });
    expect(
      options.find((option) => option.id === 'torso')?.fitsRequirements,
    ).toBe(true);
    expect(
      options.find((option) => option.id === 'wheeled')?.fitsRequirements,
    ).toBe(false);
    expect(
      getSubsystems('torso', ['speech', 'gestures']).some(
        (subsystem) => subsystem.id === 'actuation',
      ),
    ).toBe(true);
  });
});
