/** Side of a node where a connection starts or ends. */
export type CyrDiagramSide = 'top' | 'right' | 'bottom' | 'left';

/**
 * Shape of a connection: a smooth curve, right angles with rounded corners, or a straight line.
 * Without one, a connection is straight when its ends line up and a curve otherwise.
 */
export type CyrDiagramEdgeKind = 'bezier' | 'step' | 'straight';

/**
 * End of a connection. Arrows and dots for flows; the crow's foot ones for data models
 * (`only-one`, `zero-or-one`, `one-or-many`, `zero-or-many`, `many`).
 */
export type CyrDiagramMarker =
  | 'none'
  | 'arrow'
  | 'arrow-open'
  | 'dot'
  | 'circle'
  | 'many'
  | 'only-one'
  | 'zero-or-one'
  | 'one-or-many'
  | 'zero-or-many';

/** What a pointer drag on the empty canvas does: select with a box, move the view, or join two nodes. */
export type CyrDiagramTool = 'select' | 'pan' | 'connect';

export type CyrDiagramGrid = 'dots' | 'lines' | 'none';

/** Fixed point of a node where connections attach. */
export interface CyrDiagramPort {
  readonly id: string;
  readonly side: CyrDiagramSide;
  /** Position along the side, from 0 (start) to 1 (end). Default: 0.5. */
  readonly offset?: number;
  /** Shows the handle all the time, not only on hover and while connecting. */
  readonly visible?: boolean;
}

export interface CyrDiagramNode<T = unknown> {
  readonly id: string;
  /** Position of the top left corner, in diagram units (pixels at 100 %). */
  readonly x: number;
  readonly y: number;
  /** Accessible name; also the text of the default node. */
  readonly label: string;
  readonly description?: string;
  /** Size in diagram units. Default: the size of its content. */
  readonly width?: number;
  readonly height?: number;
  /** Chooses the `<ng-template cyrDiagramNode="type">` that draws the node. */
  readonly type?: string;
  readonly ports?: readonly CyrDiagramPort[];
  /** False: the node cannot be moved. */
  readonly draggable?: boolean;
  /** False: the node cannot be resized. */
  readonly resizable?: boolean;
  /** False: the node cannot be deleted. */
  readonly deletable?: boolean;
  /** False: connections cannot start or end at the node. */
  readonly connectable?: boolean;
  /** Free data for the template. */
  readonly data?: T;
}

export interface CyrDiagramEdge {
  readonly id: string;
  /** Node where the connection starts. */
  readonly source: string;
  readonly target: string;
  /** Port of the source node. Default: the side that faces the target. */
  readonly sourcePort?: string;
  readonly targetPort?: string;
  readonly label?: string;
  /** Id of one of the `edgeTypes`: the connection takes its look, and its own values win. */
  readonly type?: string;
  readonly kind?: CyrDiagramEdgeKind;
  /** End at the source. Default: none. */
  readonly startMarker?: CyrDiagramMarker;
  /** End at the target. Default: arrow. */
  readonly endMarker?: CyrDiagramMarker;
  /** CSS color of the line. Default: the muted foreground. */
  readonly color?: string;
  readonly dashed?: boolean;
  /** Moves the dashes along the line, from source to target. */
  readonly animated?: boolean;
  /** False: the connection cannot be deleted. */
  readonly deletable?: boolean;
  /**
   * Bend of a `bezier` connection: where its curve is pulled, as offsets in diagram units from its
   * source end and from its target end. The handles of a selected curve set it.
   */
  readonly controls?: { readonly source: { x: number; y: number }; readonly target: { x: number; y: number } };
  /**
   * Position of the middle segment of a `step` connection, as a distance in diagram units from its
   * source end, across the segment. The handle of a selected step connection sets it.
   */
  readonly elbow?: number;
}

/** View of the diagram: offset in pixels and zoom (1 = 100 %). */
export interface CyrDiagramViewport {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** A connection about to be made, for `canConnect`. */
export interface CyrDiagramConnection {
  readonly source: string;
  readonly target: string;
  readonly sourcePort?: string;
  readonly targetPort?: string;
}

/** Context of `<ng-template cyrDiagramNode let-node let-selected="selected">`. */
export interface CyrDiagramNodeContext<T = unknown> {
  readonly $implicit: CyrDiagramNode<T>;
  readonly selected: boolean;
  /** True when a highlight is on and includes the node; false when it leaves it out; null without highlight. */
  readonly highlighted: boolean | null;
}

/** Horizontal band behind the nodes, with its name in a header on the left. */
export interface CyrDiagramLane {
  readonly id: string;
  readonly label: string;
  /** Top of the band, in diagram units. */
  readonly y: number;
  readonly height: number;
}

/** Look of a connection that the context menu offers by name, such as "Success" or "Error". */
export interface CyrDiagramEdgeType {
  readonly id: string;
  /** Name shown in the menu. */
  readonly name: string;
  readonly kind?: CyrDiagramEdgeKind;
  readonly startMarker?: CyrDiagramMarker;
  readonly endMarker?: CyrDiagramMarker;
  readonly color?: string;
  readonly dashed?: boolean;
  readonly animated?: boolean;
}
