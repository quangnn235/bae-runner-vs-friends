import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { History, Settings2, Trophy, Volume2, VolumeX, X } from 'lucide-react'
import { cleanNickname, NICKNAME_LIMIT, type Profile } from '../data/profile'

type DialogProps = { title: string; icon: ReactNode; onClose: () => void; children: ReactNode }

function Dialog({ title, icon, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="dialog-body">
        <header className="dialog-header flex items-center justify-between gap-4">
          <div className="flex items-center gap-3"><span className="feature-icon">{icon}</span><h2 id="dialog-title">{title}</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog" autoFocus><X size={19} /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function ScoresDialog({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const [view, setView] = useState<'leaderboard' | 'history'>('leaderboard')
  const ranking = view === 'leaderboard'
  const runs = profile[view]

  return (
    <Dialog title="Scores" icon={<Trophy size={19} />} onClose={onClose}>
      <div className="segments" role="group" aria-label="Score view">
        <button className="segment" type="button" aria-pressed={ranking} onClick={() => setView('leaderboard')}><Trophy size={16} /> Leaderboard</button>
        <button className="segment" type="button" aria-pressed={!ranking} onClick={() => setView('history')}><History size={16} /> Run history</button>
      </div>
      <p className="dialog-caption">{ranking ? 'Top 10 runs on this device' : 'Your latest 30 completed runs'}</p>
      {runs.length === 0 ? (
        <div className="empty-state"><Trophy size={26} /><p>Complete a run to post your first score.</p></div>
      ) : (
        <div className="score-scroll">
          <table className="score-table">
            <caption className="sr-only">{ranking ? 'Leaderboard' : 'Run history'}</caption>
            <thead><tr><th scope="col">{ranking ? 'Rank' : 'Date'}</th><th scope="col">Runner</th><th scope="col">Score</th></tr></thead>
            <tbody>
              {runs.map((run, index) => (
                <tr key={run.id}>
                  <td className={ranking && index === 0 ? 'cyan-text' : undefined}>{ranking ? String(index + 1).padStart(2, '0') : dates.format(run.endedAt)}</td>
                  <td className="runner-name">{run.nickname}</td>
                  <td>{run.score.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Dialog>
  )
}

type SettingsProps = { profile: Profile; onClose: () => void; onSave: (nickname: string) => void; onSound: () => void; onReset: () => void }

export function SettingsDialog({ profile, onClose, onSave, onSound, onReset }: SettingsProps) {
  const [nickname, setNickname] = useState(profile.settings.nickname)
  const [confirmReset, setConfirmReset] = useState(false)

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(cleanNickname(nickname))
  }

  return (
    <Dialog title="Settings" icon={<Settings2 size={19} />} onClose={onClose}>
      <form onSubmit={save} className="settings-form">
        <label htmlFor="nickname">Runner nickname</label>
        <input id="nickname" autoComplete="off" spellCheck={false} value={nickname} onChange={(event) => setNickname(Array.from(event.target.value).slice(0, NICKNAME_LIMIT).join(''))} aria-describedby="nickname-hint" />
        <p className="field-hint" id="nickname-hint">Shown beside the scores from your next runs.</p>
        <div className="setting-row flex items-center justify-between gap-4">
          <div><h3>Sound effects</h3><p>Jump, collect, and crash sounds</p></div>
          <button type="button" className="sound-toggle" role="switch" aria-label="Sound effects" aria-checked={profile.settings.sound} onClick={onSound}>
            {profile.settings.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}{profile.settings.sound ? 'On' : 'Off'}
          </button>
        </div>
        <button className="primary-button justify-center" type="submit" disabled={confirmReset}>Save settings</button>
      </form>
      <div className="reset-section">
        {confirmReset ? (
          <>
            <p>Clear all scores and history, and restore the default settings on this device?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="secondary-button" type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
              <button className="danger-button" type="button" onClick={onReset}>Reset all data</button>
            </div>
          </>
        ) : <button className="reset-link" type="button" onClick={() => setConfirmReset(true)}>Reset local data</button>}
      </div>
    </Dialog>
  )
}
