import { useEffect, useState } from 'react'

import type { Question, QuestionAttempt } from '@/types/curriculum'
import { Chip } from '@/components/ui/Chip'
import { useCurriculumStore } from '@/store/curriculumStore'
import { loadQuestions } from '@/lib/curriculum/questions'
import { cn } from '@/lib/utils'

interface DoubtQuestionProps {
  questionId: string
  subjectId: string
}

const LETRAS = ['A', 'B', 'C', 'D', 'E']

/**
 * A questão que originou a dúvida, inteira.
 *
 * Carrega do banco em vez de guardar cópia na dúvida: as questões são um
 * arquivo por disciplina, carregado sob demanda, e duplicar enunciado dentro do
 * `localStorage` engordaria o blob que é reescrito a cada toque — a mesma razão
 * pela qual as questões nunca foram persistidas.
 *
 * Mostra também **o que foi marcado**, lido das tentativas. Reler a questão sem
 * lembrar o próprio erro serve pela metade: o que interessa é ver a distância
 * entre a alternativa escolhida e a certa.
 */
export function DoubtQuestion({ questionId, subjectId }: DoubtQuestionProps) {
  const attempts = useCurriculumStore((s) => s.attempts)
  const [question, setQuestion] = useState<Question | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let vivo = true
    setLoading(true)
    void loadQuestions(subjectId)
      .then((todas) => {
        if (vivo) setQuestion(todas.find((q) => q.id === questionId) ?? null)
      })
      .finally(() => vivo && setLoading(false))
    return () => {
      vivo = false
    }
  }, [questionId, subjectId])

  /** A última tentativa desta questão — é a que gerou a dúvida. */
  const tentativa: QuestionAttempt | undefined = [...attempts]
    .reverse()
    .find((a) => a.questionId === questionId)

  if (loading) {
    return <p className="mt-3 text-[12.5px] text-ink-3">Carregando a questão…</p>
  }

  if (!question) {
    return (
      <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">
        A questão não está mais no banco desta matéria. O texto acima é o que ficou guardado.
      </p>
    )
  }

  return (
    <div className="mt-3 space-y-3 border-t border-line-soft pt-3">
      <div className="flex items-center gap-2">
        <Chip color="var(--color-accent)">
          {question.exam} {question.year}
        </Chip>
        <span className="tnum text-[11.5px] text-ink-3">questão {question.number}</span>
      </div>

      {question.context && (
        <p className="max-h-64 overflow-y-auto rounded-xl bg-surface-2 px-3 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-line text-ink-2">
          {question.context}
        </p>
      )}

      <p className="text-[13.5px] leading-snug font-medium text-ink">{question.statement}</p>

      <ul className="space-y-1.5">
        {question.alternatives.map((a) => {
          const certa = a.letter === question.correct
          const marcada = tentativa?.answered === a.letter
          return (
            <li
              key={a.letter}
              className={cn(
                'flex items-start gap-2.5 rounded-xl border px-3 py-2',
                certa && 'border-ok/40 bg-ok/10',
                marcada && !certa && 'border-danger/40 bg-danger/10',
                !certa && !marcada && 'border-line-soft opacity-60',
              )}
            >
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold',
                  certa ? 'bg-ok text-accent-ink' : marcada ? 'bg-danger text-white' : 'bg-surface-3 text-ink-2',
                )}
              >
                {LETRAS.includes(a.letter) ? a.letter : '·'}
              </span>
              <span className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-2">{a.text}</span>
              {certa && <span className="shrink-0 text-[10.5px] font-bold text-ok">certa</span>}
              {marcada && !certa && (
                <span className="shrink-0 text-[10.5px] font-bold text-danger">você marcou</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
