import { describe, expect, it } from 'vitest';
import { sequenceReferenceGraph } from '../../src/editor/sequenceReferenceGraph';

describe('Sequence Reference Graph', () => {
  const modelId = 'model-c';

  const generate = (processAlgebra: string) =>
    JSON.parse(sequenceReferenceGraph({
      name: 'ProcessOrder',
      processAlgebra,
    }, modelId));

  it('generates sequential states', () => {
    const graph = generate('i1 >> i2 >> C');

    expect(graph.nodes).toHaveLength(3);
    expect(graph.edges).toHaveLength(2);
    expect(graph.edges[0].label).toBe('i1');
    expect(graph.edges[1].label).toBe('i2');
  });

  it('preserves model ID and reference name', () => {
    const graph = generate('i1 >> C');

    expect(graph.metadata.modelId).toBe(modelId);
    expect(graph.metadata.referenceName).toBe('ProcessOrder');
  });

  it('generates nested references', () => {
    const graph = generate('i1 >> ref ValidateOrder >> C');

    expect(graph.edges[1].augmentedInteraction.behavior.definition)
      .toEqual({
        kind: 'reference',
        value: 'ValidateOrder',
      });
  });

  it('connects states in the correct order', () => {
    const graph = generate('i1 >> i2 >> C');

    expect(graph.edges[0].source).toBe('s0');
    expect(graph.edges[0].target).toBe('s1');
    expect(graph.edges[1].source).toBe('s1');
    expect(graph.edges[1].target).toBe('s2');
  });

  it('handles whitespace', () => {
    const graph = generate(' i1  >>  i2  >>  C ');

    expect(graph.edges).toHaveLength(2);
  });

  it('rejects missing termination', () => {
    expect(() => generate('i1 >> i2')).toThrow();
  });

  it('rejects empty expressions', () => {
    expect(() => generate('')).toThrow();
  });

  it('rejects unsupported syntax', () => {
    expect(() => generate('i1 + i2 >> C')).toThrow();
  });

  it('rejects incomplete references', () => {
    expect(() => generate('ref >> C')).toThrow();
  });

  it('rejects empty sequence steps', () => {
    expect(() => generate('i1 >> >> C')).toThrow();
  });
});