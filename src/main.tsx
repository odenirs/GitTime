import { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { mountTree } from './tree'
import commits from './commits.json'
import './style.css'

function TimeTree() {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => mountTree(container.current!, commits), [])
  return <div ref={container} />
}

createRoot(document.getElementById('root')!).render(<TimeTree />)
