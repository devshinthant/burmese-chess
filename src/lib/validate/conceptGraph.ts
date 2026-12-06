/** The parts of a concept that link to other content. */
export interface ConceptLinks {
  id: string
  prerequisites: string[]
  relatedLessons?: string[]
}

/**
 * Checks that concept ids are unique, every referenced concept and lesson exists,
 * and prerequisites contain no cycles.
 */
export function validateConceptGraph(concepts: ConceptLinks[], lessonIds: ReadonlySet<string>): string[] {
  const errors: string[] = []
  const byId = new Map<string, ConceptLinks>()

  for (const c of concepts) {
    if (byId.has(c.id)) errors.push(`concept "${c.id}": duplicate id`)
    byId.set(c.id, c)
  }
  for (const c of concepts) {
    for (const p of c.prerequisites) {
      if (!byId.has(p)) errors.push(`concept "${c.id}": unknown prerequisite "${p}"`)
    }
    for (const l of c.relatedLessons ?? []) {
      if (!lessonIds.has(l)) errors.push(`concept "${c.id}": unknown lesson "${l}"`)
    }
  }

  // Depth-first search; a node met again while still on the current path closes a cycle.
  const done = new Set<string>()
  const path: string[] = []
  const reported = new Set<string>()
  const visit = (id: string) => {
    const at = path.indexOf(id)
    if (at !== -1) {
      const cycle = [...path.slice(at), id]
      const signature = [...cycle.slice(0, -1)].sort().join()
      if (!reported.has(signature)) {
        reported.add(signature)
        errors.push(`prerequisite cycle: ${cycle.join(' → ')}`)
      }
      return
    }
    if (done.has(id) || !byId.has(id)) return
    path.push(id)
    for (const p of byId.get(id)!.prerequisites) visit(p)
    path.pop()
    done.add(id)
  }
  for (const id of byId.keys()) visit(id)

  return errors
}
