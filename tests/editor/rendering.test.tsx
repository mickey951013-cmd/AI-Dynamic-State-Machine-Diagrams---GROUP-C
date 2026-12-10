/** Static markup checks; the test environment is plain node (no DOM). */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import hoverDemo from '../../demos/hover-inspection.json';
import { backend } from '../../src/editor/backend';
import { DiagramCanvas, type CanvasHandlers } from '../../src/editor/DiagramCanvas';
import { openExternalGraph, openSavedDocument } from '../../src/editor/session';
import { TransitionInspectionLabels } from '../../src/editor/TransitionInspectionLabels';
import type { Selection } from '../../src/editor/useDiagramInteraction';
import type { LayoutComparison, LayoutMetrics, StateMachineDocument } from '../../src/types/graph';
import { MetricsPanel } from '../../src/ui/MetricsPanel';
import { sampleDoc } from './sampleDoc';

const noop = () => {};
const handlers: CanvasHandlers = {
  onBackgroundPointerDown: noop,
  onBackgroundContextMenu: noop,
  onRegionContextMenu: noop,
  onNodePointerDown: noop,
  onNodeContextMenu: noop,
  onEdgePointerDown: noop,
  onEdgeContextMenu: noop,
  onEdgeDoubleClick: noop,
  onWaypointPointerDown: noop,
  onWaypointContextMenu: noop,
};

const draw = (doc: StateMachineDocument, selection: Selection | null = null) =>
  renderToStaticMarkup(
    <DiagramCanvas
      graph={backend.projectVisibleGraph(doc)}
      viewport={{ x: 0, y: 0, scale: 1 }}
      selection={selection}
      mode="select"
      pendingSource={null}
      handlers={handlers}
    />,
  );

const collapsedDoc = () => backend.toggleRegionCollapse(sampleDoc(), 'work', true);

describe('DiagramCanvas', () => {
  it('draws expanded regions dashed, states as rectangles and edges with arrows', () => {
    const html = draw(sampleDoc());
    expect(html).toContain('stroke-dasharray="6 4"');
    expect(html).toContain('data-node-id="load"');
    expect(html).toContain('marker-end="url(#arrow)"');
    expect(html).not.toContain('<circle');
  });

  it('draws a collapsed region as a circle and hides its contents', () => {
    const html = draw(collapsedDoc());
    expect(html).toContain('<circle');
    expect(html).not.toContain('data-node-id="load"');
    expect(html).not.toContain('stroke-dasharray');
  });

  it('offers bend handles for a selected edge, but not for a redirected one', () => {
    const selection: Selection = { type: 'edge', id: 'leave', waypoint: null };
    expect(draw(sampleDoc(), selection)).toContain('class="waypoint"');
    expect(draw(collapsedDoc(), selection)).not.toContain('class="waypoint"');
  });

  it('renders separate condition and action titles using the structured demo data', () => {
    const { doc } = openExternalGraph(hoverDemo);
    const html = draw(doc);
    expect(html).toContain('data-transition-label="condition"><title>Trigger: requestReceived\nGuard: request.isValid</title>');
    expect(html).toContain('data-transition-label="action"><title>Precode: auditStart()\nName: checkRequest\nBehavior: validate(request)\nPostcode: auditEnd()</title>');
    expect(html).toContain('<title>Trigger: -\nGuard: -</title>');
    expect(html).toContain('<title>Precode: -\nName: enqueue\nBehavior: -\nPostcode: -</title>');
    expect(html).toContain('Behavior: reserve(itemId: ItemId, quantity: number): Reservation');
    expect(html).toContain('Behavior: DispatchProcess');
    expect(html).toContain('Guard: receipt.valid\nInherited enabling conditions:\n• dispatchEnabled\n• account.active');
    expect(html).toContain('archive [legacy] / close</title>');
    expect(html.match(/data-transition-label="condition"/g)).toHaveLength(5);
    expect(html.match(/data-transition-label="action"/g)).toHaveLength(5);
  });

  it('preserves inspection data and positions across save and reopen', () => {
    const { doc } = openExternalGraph(hoverDemo);
    const restored = openSavedDocument(backend.exportDocument(doc));
    expect(restored.comparison).toBeNull();
    expect(restored.doc.nodes).toEqual(doc.nodes);
    expect(restored.doc.edges).toEqual(doc.edges);
    expect(draw(restored.doc)).toBe(draw(doc));
  });

  it('retains inspection for a redirected edge and displays whitespace-only values as missing', () => {
    const doc = sampleDoc();
    const leaving = doc.edges.find((edge) => edge.id === 'leave')!;
    leaving.interaction = { condition: { trigger: 'leaveWork', guard: '  ' } };
    const collapsed = backend.toggleRegionCollapse(doc, 'work', true);
    const html = draw(collapsed, { type: 'edge', id: 'leave', waypoint: null });
    expect(html).toContain('class="edge selected redirected" data-edge-id="leave"');
    expect(html).toContain('<title>Trigger: leaveWork\nGuard: -</title>');
    expect(html).toContain('<title>Precode: -\nName: -\nBehavior: -\nPostcode: -</title>');
  });

  it('moves the hover labels clear of adjacent state boxes on a short transition', () => {
    const html = renderToStaticMarkup(
      <TransitionInspectionLabels
        interaction={{}}
        points={[{ x: 120, y: 25 }, { x: 160, y: 25 }]}
        nodes={[
          { x: 0, y: 0, width: 120, height: 50 },
          { x: 160, y: 0, width: 120, height: 50 },
        ]}
      />,
    );
    expect(html).toContain('transform="translate(140 -12)"');
  });
});

describe('MetricsPanel', () => {
  const metrics: LayoutMetrics = {
    edgeCrossings: 2,
    nodeOverlaps: 0,
    totalEdgeLength: 100.4,
    totalBends: 3,
    boundingWidth: 10,
    boundingHeight: 10,
    boundingArea: 100,
    aspectRatio: 1,
  };

  it('shows the crossing reduction as a count and a percentage', () => {
    const comparison: LayoutComparison = {
      baseline: { ...metrics, edgeCrossings: 8 },
      optimized: metrics,
      crossingReductionCount: 6,
      crossingReductionPercent: 75,
    };
    const html = renderToStaticMarkup(<MetricsPanel current={metrics} comparison={comparison} />);
    expect(html).toContain('交叉減少 6（75.0%）');
  });

  it('explains why there is no comparison after loading a saved file', () => {
    const html = renderToStaticMarkup(<MetricsPanel current={metrics} comparison={null} />);
    expect(html).toContain('載入儲存檔不會執行排版');
  });
});
