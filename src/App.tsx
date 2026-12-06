import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import HomePage from './pages/HomePage'

// The graph page brings the concept data and layout code; load it only when visited.
const GraphPage = lazy(() => import('./pages/GraphPage'))
const AnalysePage = lazy(() => import('./pages/AnalysePage'))
const PlayPage = lazy(() => import('./pages/PlayPage'))
const LessonsPage = lazy(() => import('./pages/LessonsPage'))
const LessonPage = lazy(() => import('./pages/LessonPage'))

export default function App() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/graph" element={<GraphPage />} />
        <Route path="/analyse" element={<AnalysePage />} />
        <Route path="/play" element={<PlayPage />} />
        <Route path="/lessons" element={<LessonsPage />} />
        <Route path="/lessons/:id" element={<LessonPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </Suspense>
  )
}
