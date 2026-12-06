import type { Ref } from 'react'
import type { Concept } from '../../lib/concepts'
import type { ConceptMark } from '../../lib/recommend'

export interface GraphHandle {
  focus: (id: string) => void
  zoomBy: (factor: number) => void
  fit: () => void
}

/** Shared by the 2D and 3D views. */
export interface GraphProps {
  concepts: Concept[]
  labelOf: (c: Concept) => string
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Learner progress per concept id. */
  marks?: ReadonlyMap<string, ConceptMark>
  ref?: Ref<GraphHandle>
}
