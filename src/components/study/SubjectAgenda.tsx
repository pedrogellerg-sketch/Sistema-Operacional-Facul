import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, Play } from 'lucide-react'

import type { ISODate } from '@/types'
import type { ScheduledLesson } from '@/types/curriculum'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { LessonDetail } from '@/components/study/LessonDetail'
import { ScheduleAdjust } from '@/components/study/ScheduleAdjust'
import { useCurriculumStore } from '@/store/curriculumStore'
import { formatShortDate } from '@/lib/date'
import { cn } from '@/lib/utils'

interface SubjectAgendaProps {
  /** Cronograma já resolvido do semestre inteiro. */
  agenda: ScheduledLesson[]
  hoje: ISODate
  subjectName: (id: string) => string
  subjectColor: (id: string) => string
}

/**
 * O semestre visto por matéria, em vez de por dia.
 *
 * O calendário responde "o que cai na quinta". Esta visão responde a outra
 * pergunta, que a de dia nenhuma consegue: **onde a matéria está e para onde
 * vai**. É o que permite ver que Química já passou de dezoito aulas e que
 * Biologia II ainda tem a Genética inteira pela frente — e corrigir o ritmo
 * quando o professor avisa que atrasou.
 *
 * A correção de ritmo mora aqui junto com a lista, e não numa tela à parte, por
 * um motivo prático: como o cronograma é derivado, cada toque no ajuste
 * recalcula as datas da lista logo acima. O usuário vê as aulas andarem, e isso
 * dispensa qualquer tela de confirmação.
 */
export function SubjectAgenda({ agenda, hoje, subjectName, subjectColor }: SubjectAgendaProps) {
  const navigate = useNavigate()
  const offsets = useCurriculumStore((s) => s.offsets)

  const [aberta, setAberta] = useState<string | null>(null)
  const [aula, setAula] = useState<string | null>(null)

  /**
   * Uma entrada por aula, não por encontro.
   *
   * Uma aula longa ocupa vários períodos do dia e às vezes mais de um dia; sem
   * agrupar, "Matemática" apareceria três vezes no mesmo 7 de agosto e a
   * contagem de aulas ficaria inflada. Fica a primeira data em que a aula
   * aparece, que é quando ela de fato começa.
   */
  const porMateria = useMemo(() => {
    const map = new Map<string, { date: ISODate; lesson: NonNullable<ScheduledLesson['lesson']> }[]>()

    for (const s of agenda) {
      if (!s.lesson) continue
      const lista = map.get(s.slot.subjectId) ?? []
      if (!lista.some((x) => x.lesson.id === s.lesson!.id)) {
        lista.push({ date: s.date, lesson: s.lesson })
      }
      map.set(s.slot.subjectId, lista)
    }

    return [...map.entries()]
      .map(([subjectId, aulas]) => {
        const ordenadas = [...aulas].sort((a, b) => a.date.localeCompare(b.date))
        const passadas = ordenadas.filter((a) => a.date < hoje).length
        const proxima = ordenadas.find((a) => a.date >= hoje) ?? null
        return { subjectId, aulas: ordenadas, passadas, proxima }
      })
      .sort((a, b) => subjectName(a.subjectId).localeCompare(subjectName(b.subjectId)))
  }, [agenda, hoje, subjectName])

  if (porMateria.length === 0) {
    return (
      <Card variant="flat" className="py-8 text-center">
        <p className="text-[13px] text-ink-3">
          Nenhum plano de aula importado. Importe os planos para ver o semestre por matéria.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {porMateria.map(({ subjectId, aulas, passadas, proxima }) => {
        const aberto = aberta === subjectId
        const offset = offsets[subjectId] ?? 0

        return (
          <Card key={subjectId} className="overflow-hidden p-0">
            <button
              onClick={() => {
                setAberta(aberto ? null : subjectId)
                setAula(null)
              }}
              className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-surface-2"
            >
              <span
                className="mt-1 h-9 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: subjectColor(subjectId) }}
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[15px] font-bold text-ink">{subjectName(subjectId)}</span>
                  <span className="tnum text-[11.5px] text-ink-3">
                    {passadas} de {aulas.length} aulas
                  </span>
                  {offset !== 0 && (
                    <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[10.5px] font-semibold text-warn">
                      {offset > 0 ? `${offset} atrasada${offset > 1 ? 's' : ''}` : `${-offset} adiantada${-offset > 1 ? 's' : ''}`}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block truncate text-[12.5px] leading-snug text-ink-2">
                  {proxima
                    ? `Próxima em ${formatShortDate(proxima.date)} — ${proxima.lesson.title}`
                    : 'Todas as aulas do plano já passaram'}
                </span>
              </span>
              <ChevronDown
                size={16}
                className={cn('mt-1 shrink-0 text-ink-3 transition-transform', aberto && 'rotate-180')}
              />
            </button>

            {aberto && (
              <div className="space-y-4 border-t border-line-soft p-4">
                <ol className="space-y-1.5">
                  {aulas.map(({ date, lesson }) => {
                    const passou = date < hoje
                    const ehHoje = date === hoje
                    const escolhida = aula === lesson.id

                    return (
                      <li key={lesson.id}>
                        <button
                          onClick={() => setAula(escolhida ? null : lesson.id)}
                          className={cn(
                            'flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors',
                            escolhida ? 'bg-surface-3' : 'hover:bg-surface-2',
                            passou && !escolhida && 'opacity-50',
                          )}
                        >
                          <span
                            className={cn(
                              'tnum mt-0.5 w-14 shrink-0 text-[11.5px] font-semibold',
                              ehHoje ? 'text-accent' : 'text-ink-3',
                            )}
                          >
                            {formatShortDate(date)}
                          </span>
                          <span className="min-w-0 flex-1 text-[13px] leading-snug text-ink-2">
                            {lesson.title}
                            {lesson.kind === 'avaliacao' && (
                              <span className="ml-1.5 text-[11px] font-semibold text-warn">prova</span>
                            )}
                          </span>
                        </button>

                        {escolhida && (
                          <div className="mt-2 space-y-3 rounded-2xl border border-line-soft bg-surface-2 p-3.5">
                            <LessonDetail lesson={lesson} subjectName={subjectName(subjectId)} />
                            <Button
                              variant="primary"
                              size="md"
                              full
                              icon={<Play size={16} />}
                              onClick={() => navigate(`/preparar/${lesson.id}`)}
                            >
                              Preparar esta aula
                            </Button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>

                {/* Fica embaixo da lista de propósito: ao tocar, as datas acima
                    se recalculam na hora e servem de confirmação visual. */}
                <ScheduleAdjust subjectId={subjectId} subjectName={subjectName(subjectId)} />
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}
