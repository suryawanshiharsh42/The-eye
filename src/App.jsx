import { useEffect, useRef, useState } from 'react'
import { createExperience } from './scene/experience.js'
export default function App() {
  const host = useRef(), api = useRef()
  const [status, setStatus] = useState('Loading…')
  useEffect(() => {
    let gone = false
    createExperience(host.current)
      .then(x => { if (gone) return x.dispose(); api.current = x; setStatus('') })
      .catch(e => !gone && setStatus(e.message.includes('WebGL') ? 'This browser cannot show 3D graphics. Try Chrome or Edge.' : e.message))
    return () => { gone = true; api.current?.dispose(); api.current = null }
  }, [])
  return (
    <main>
      <div ref={host} className="stage" role="img" aria-label="A journey through an eye to a heart made of I love you in 118 languages" />
      {status ? <p>{status}</p> : <button onClick={() => api.current.replay()}>Replay</button>}
    </main>
  )
}
