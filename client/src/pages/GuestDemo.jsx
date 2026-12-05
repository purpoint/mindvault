import { useState } from 'react'
import { Link } from 'react-router-dom'
import passages from './workshop.json'

const prompts = ['When and where does the workshop start?', 'What should I bring?', 'How do I connect to Wi-Fi?']
const pdf = '/samples/atlas-workshop.pdf'

export default function GuestDemo() {
  const [draft, setDraft] = useState('')
  const [question, setQuestion] = useState('')
  const words = new Set(question.toLowerCase().match(/[a-z]+/g))
  const ranked = passages.map(section => ({
    section, score: section.keywords.filter(term => words.has(term)).length
  })).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score)
  // Show all sections matching the question so multi-part questions retain their evidence.
  return <main className="max-w-3xl mx-auto px-5 py-12 space-y-6">
    <nav className="flex justify-between"><Link to="/">MindVault</Link><Link to="/login">Sign in</Link></nav>
    <h1 className="text-4xl font-bold">Explore a sample PDF</h1>
    <p className="text-zinc-300">Search the Atlas workshop guide. This guest workspace searches its indexed passages in your browser.</p>
    <a className="block text-violet-300 underline" href={pdf} target="_blank" rel="noreferrer">Open Atlas workshop guide (PDF)</a>
    <div className="flex gap-2 flex-wrap">{prompts.map(prompt =>
      <button key={prompt} className="border border-zinc-600 rounded-lg p-2" onClick={() => {setDraft(prompt); setQuestion(prompt)}}>{prompt}</button>
    )}</div>
    <form className="space-y-3" onSubmit={event => {event.preventDefault(); setQuestion(draft.trim())}}>
      <label htmlFor="guest-question">Ask about the guide</label>
      <input id="guest-question" className="block w-full rounded-lg bg-zinc-900 p-3" maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} />
      <button className="rounded-lg bg-violet-700 px-5 py-2 disabled:opacity-50" disabled={!draft.trim()}>Ask question</button>
    </form>
    <section aria-live="polite">{question && <div className="glass-card p-5 space-y-4">
      <h2 className="font-bold">{question}</h2>
      {ranked.length ? ranked.map(({section}) => <article key={section.heading}>
        <p>{section.passage}</p><a className="text-violet-300 underline text-sm" href={pdf+'#page=1'} target="_blank" rel="noreferrer">Page 1 · {section.heading}</a>
      </article>) : <p>No matching passage. Try asking about the venue, equipment, internet, or lunch.</p>}
    </div>}</section>
    <footer className="text-sm text-zinc-400">© 2026 Manan N. Ghodasara</footer>
  </main>
}
