import { useEffect, useRef, useState } from 'react'
import { createExperience } from './scene/experience.js'
export default function App() {
  const host = useRef(), api = useRef(), song = useRef()
  const [hasSong, setHasSong] = useState(false)
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [status, setStatus] = useState('Loading…')
  useEffect(() => {
    let gone = false
    createExperience(host.current)
      .then(x => { if (gone) return x.dispose(); api.current = x; setStatus('') })
      .catch(e => !gone && setStatus(e.message.includes('WebGL') ? 'This browser cannot show 3D graphics. Try Chrome or Edge.' : e.message))
    return () => { gone = true; api.current?.dispose(); api.current = null }
  }, [])
  // try to play as soon as the site is ready; if the browser refuses, ask for one tap
  useEffect(() => {
    if (status || !hasSong) return
    song.current.play().catch(e => e.name === 'NotAllowedError' && setBlocked(true))
  }, [status, hasSong])
  const restart = () => {
    api.current.replay()
    song.current.currentTime = 0
  }
  const begin = () => {
    restart()
    song.current.play()
    setBlocked(false)
  }
  return (
    <main>
      <audio ref={song} src={`${import.meta.env.BASE_URL}assets/song.mp3`} loop preload="metadata"
        muted={muted}
        onLoadedMetadata={() => setHasSong(true)} />
      <div ref={host} className="stage" role="img" aria-label="A journey through an eye to a heart made of I love you in 118 languages" />
      {status ? <p>{status}</p> : <>
        {hasSong && <button className="music" onClick={() => setMuted(m => !m)}>{muted ? 'Unmute' : 'Mute'}</button>}
        <button onClick={restart}>Replay</button>
      </>}
      {blocked && <button className="begin" onClick={begin}>Tap to begin ♪</button>}
    </main>
  )
}