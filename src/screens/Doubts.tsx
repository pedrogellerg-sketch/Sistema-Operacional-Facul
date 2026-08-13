import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, HelpCircle, Plus, Trash2 } from 'lucide-react'

import { Button, IconButton } from '@/components/ui/Button'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Chip, Segmented } from '@/components/ui/Chip'
import { Sheet } from '@/components/ui/Sheet'
import { TextArea } from '@/components/ui/Field'
import { PageHeader } from '@/components/layout/PageHeader'
import { DoubtQuestion } from '@/components/study/DoubtQuestion'

import { useAppStore } from '@/store/appStore'
import { useCurriculumStore } from '@/store/curriculumStore'
import { formatShortDate } from '@/lib/date'
import { cn } from '@/lib/utils'

type Aba = 'abertas' | 'resolvidas'

const ABAS = [
  { value: 'abertas' as Aba, label: 'Abertas' },
  { value: 'resolvidas' as Aba, label: 'Resolvidas' },
]

const ORIGEM_LABEL: Record<string, string> = {
  exercicio: 'errei a questão',
  aula: 'na aula',
  estudo: 'estudando',
  simulado: 'no simulado',
}

/**
 * Banco de dúvidas — o que levar para o professor.
 *
 * Tela própria porque antes não havia nenhuma. As dúvidas eram gravadas
 * corretamente a cada erro em exercício, e a mensagem "virou dúvida do tópico"
 * era verdadeira, mas a lista só existia no fim da tela de Acadêmico, que por
 * sua vez só se alcançava por um link dentro de Progresso. Na prática o
 * Fernando errava a questão, lia a promessa e nunca mais reencontrava a dúvida.
 *
 * A promessa do produto aqui é específica: **chegar na aula sabendo o que
 * perguntar**. Por isso a lista abre agrupada por matéria — é assim que a
 * pergunta vai ser feita, um professor de cada vez.
 */
export function DoubtsScreen() {
  const subjects = useAppStore((s) => s.subjects)
  const doubts = useCurriculumStore((s) => s.doubts)
  const resolveDoubt = useCurriculumStore((s) => s.resolveDoubt)
  const removeDoubt = useCurriculumStore((s) => s.removeDoubt)
  const addDoubt = useCurriculumStore((s) => s.addDoubt)

  const [aba, setAba] = useState<Aba>('abertas')
  const [answering, setAnswering] = useState<string | null>(null)
  const [answerText, setAnswerText] = useState('')
  const [novaOpen, setNovaOpen] = useState(false)
  const [novaText, setNovaText] = useState('')
  const [novaSubject, setNovaSubject] = useState<string>(subjects[0]?.id ?? 'mat')
  const [aberta, setAberta] = useState<string | null>(null)

  const subjectName = (id: string) =>
    subjects.find((s) => s.id === id)?.name ??
    ({ bio1: 'Biologia I', bio2: 'Biologia II', lit: 'Literatura', efl: 'Estrutura da Língua', ing: 'Inglês' } as Record<string, string>)[id] ??
    id

  const subjectColor = (id: string) =>
    subjects.find((s) => s.id === id)?.color ?? 'var(--color-ink-3)'

  const abertas = doubts.filter((d) => !d.resolvedAt)
  const resolvidas = doubts.filter((d) => d.resolvedAt)
  const lista = aba === 'abertas' ? abertas : resolvidas

  /** Agrupado por matéria: é assim que a pergunta chega ao professor. */
  const porMateria = useMemo(() => {
    const map = new Map<string, typeof lista>()
    for (const d of lista) {
      map.set(d.subjectId, [...(map.get(d.subjectId) ?? []), d])
    }
    return [...map.entries()].sort((a, b) => subjectName(a[0]).localeCompare(subjectName(b[0])))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista, subjects])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dúvidas"
        subtitle="O que levar para o professor. Toda questão errada entra aqui."
      />

      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Segmented value={aba} options={ABAS} onChange={setAba} />
        </div>
        <IconButton label="Anotar dúvida" onClick={() => setNovaOpen(true)}>
          <Plus size={18} />
        </IconButton>
      </div>

      {lista.length === 0 && (
        <Card variant="flat" className="py-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-3 text-ink-3">
            <HelpCircle size={22} />
          </span>
          <p className="mt-4 text-[13.5px] font-semibold text-ink">
            {aba === 'abertas' ? 'Nenhuma dúvida pendente' : 'Nenhuma dúvida resolvida ainda'}
          </p>
          <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-ink-3">
            {aba === 'abertas'
              ? 'Errar uma questão nos exercícios registra a dúvida aqui automaticamente.'
              : 'Ao marcar uma dúvida como resolvida, ela fica guardada com a sua explicação.'}
          </p>
        </Card>
      )}

      {porMateria.map(([subjectId, itens]) => (
        <section key={subjectId} className="space-y-2">
          <SectionTitle hint={`${itens.length} ${itens.length === 1 ? 'dúvida' : 'dúvidas'}`}>
            <span className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: subjectColor(subjectId) }}
              />
              {subjectName(subjectId)}
            </span>
          </SectionTitle>

          {itens.map((d) => (
            <Card key={d.id} className="p-3.5">
              <div className="flex items-start gap-2.5">
                {d.resolvedAt ? (
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-ok" />
                ) : (
                  <HelpCircle size={15} className="mt-0.5 shrink-0 text-warn" />
                )}

                <div className="min-w-0 flex-1">
                  {/**
                   * O texto abre recortado em três linhas e o toque expande.
                   * O recorte é só visual — o enunciado inteiro está guardado.
                   * Antes ele era cortado na gravação, em 110 caracteres, e a
                   * dúvida terminava no meio de uma frase para sempre.
                   */}
                  <button
                    onClick={() => setAberta(aberta === d.id ? null : d.id)}
                    className="w-full text-left"
                  >
                    {/* Aberta e com questão ligada, o painel abaixo já mostra o
                        enunciado inteiro — repetir aqui seria o mesmo texto duas
                        vezes na mesma tela. */}
                    {!(aberta === d.id && d.questionId) && (
                      <p
                        className={cn(
                          'text-[13px] leading-snug',
                          d.resolvedAt ? 'text-ink-3' : 'text-ink-2',
                          aberta !== d.id && 'line-clamp-3',
                        )}
                      >
                        {d.text}
                      </p>
                    )}
                    {/* Só oferece expandir quando há de fato mais a mostrar.
                        As dúvidas gravadas antes deste campo existir não têm
                        questão ligada e já cabem inteiras na lista — para elas
                        o toque não revelaria nada. */}
                    {(d.questionId || d.text.length > 150) && (
                      <span className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-ink-3">
                        {aberta === d.id ? 'Fechar' : d.questionId ? 'Ver a questão inteira' : 'Ver tudo'}
                        <ChevronDown
                          size={13}
                          className={cn('transition-transform', aberta === d.id && 'rotate-180')}
                        />
                      </span>
                    )}
                  </button>

                  {aberta === d.id && d.questionId && (
                    <DoubtQuestion questionId={d.questionId} subjectId={d.subjectId} />
                  )}

                  {d.answer && (
                    <p className="mt-2 rounded-xl bg-ok/10 px-3 py-2 text-[12.5px] leading-relaxed text-ink-2">
                      {d.answer}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Chip>{ORIGEM_LABEL[d.origin] ?? d.origin}</Chip>
                    <span className="tnum text-[11px] text-ink-3">{formatShortDate(d.createdAt)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-1">
                  {!d.resolvedAt && (
                    <IconButton
                      label="Marcar como resolvida"
                      className="h-8 w-8"
                      onClick={() => {
                        setAnswering(d.id)
                        setAnswerText('')
                      }}
                    >
                      <CheckCircle2 size={15} />
                    </IconButton>
                  )}
                  <IconButton
                    label="Apagar dúvida"
                    className="h-8 w-8"
                    onClick={() => removeDoubt(d.id)}
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>
            </Card>
          ))}
        </section>
      ))}

      {/* ── Resolver ────────────────────────────────────── */}
      <Sheet
        open={Boolean(answering)}
        onClose={() => setAnswering(null)}
        title="Resolver dúvida"
        description="Escreva o que você entendeu. Isso vira sua anotação."
        footer={
          <Button
            variant="primary"
            size="lg"
            full
            onClick={() => {
              if (answering) resolveDoubt(answering, answerText)
              setAnswering(null)
            }}
          >
            Marcar como resolvida
          </Button>
        }
      >
        <TextArea
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="A explicação que faltava…"
          autoFocus
        />
      </Sheet>

      {/* ── Anotar à mão ────────────────────────────────── */}
      <Sheet
        open={novaOpen}
        onClose={() => setNovaOpen(false)}
        title="Anotar dúvida"
        description="Nem toda dúvida nasce de exercício. Anote a da aula também."
        footer={
          <Button
            variant="primary"
            size="lg"
            full
            disabled={!novaText.trim()}
            onClick={() => {
              addDoubt({ topicId: '', subjectId: novaSubject, text: novaText.trim(), origin: 'aula' })
              setNovaText('')
              setNovaOpen(false)
            }}
          >
            Salvar dúvida
          </Button>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-2">Matéria</p>
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setNovaSubject(s.id)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
                    novaSubject === s.id ? 'bg-accent text-accent-ink' : 'bg-surface-3 text-ink-2',
                  )}
                >
                  {s.shortName ?? s.name}
                </button>
              ))}
            </div>
          </div>

          <TextArea
            value={novaText}
            onChange={(e) => setNovaText(e.target.value)}
            placeholder="Ex.: não entendi por que o delta negativo não tem raiz real"
            autoFocus
          />
        </div>
      </Sheet>
    </div>
  )
}
