import { describe, it, expect, vi } from 'vitest';

// Simple utility test example
describe('Sample test', () => {
  it('1 + 1 = 2', () => {
    expect(1 + 1).toBe(2);
  });

  it('should handle string concat', () => {
    expect('a' + 'b').toBe('ab');
  });
});