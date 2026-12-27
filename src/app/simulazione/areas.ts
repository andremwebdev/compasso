// Le sette aree della simulazione del TOL (specifica, sezione 8): quanti quesiti per area e da quali
// moduli o composti si pescano. È la tabella di docs/COMPOSTI.md, sezione 5.3, in proporzione ai
// capitoli del Politest. Un modulo del Volume 1 sta in un'area sola; di V1.M15 si guarda l'abilità.

import { moduleOf, type ModuleCode, type SkillCode } from "../../codici";

export type AreaId = "logica" | "aritmetica" | "algebra" | "funzioni" | "geometria" | "trigonometria" | "statistica";

export interface ExamArea {
  readonly id: AreaId;
  readonly title: string;
  /** Quanti quesiti dell'area in ogni prova. */
  readonly questions: number;
  /** I moduli delle abilità di base. */
  readonly modules: readonly ModuleCode[];
  /** I composti di V1.M15 dell'area (anche quelli non ancora scritti: entrano da soli quando arrivano). */
  readonly composed: readonly SkillCode[];
}

export const EXAM_AREAS: readonly ExamArea[] = [
  { id: "logica", title: "Logica", questions: 3, modules: ["V1.M01"], composed: ["V1.M15.A01"] },
  { id: "aritmetica", title: "Aritmetica", questions: 3, modules: ["V1.M02", "V1.M03"], composed: ["V1.M15.A04"] },
  { id: "algebra", title: "Algebra", questions: 4, modules: ["V1.M04", "V1.M05", "V1.M06", "V1.M07"], composed: ["V1.M15.A06", "V1.M15.A10"] },
  { id: "funzioni", title: "Funzioni", questions: 4, modules: ["V1.M08", "V1.M09"], composed: ["V1.M15.A02", "V1.M15.A03"] },
  { id: "geometria", title: "Geometria", questions: 6, modules: ["V1.M11", "V1.M12"], composed: ["V1.M15.A08"] },
  { id: "trigonometria", title: "Trigonometria", questions: 3, modules: ["V1.M10"], composed: ["V1.M15.A09"] },
  { id: "statistica", title: "Statistica e probabilità", questions: 2, modules: ["V1.M13", "V1.M14"], composed: ["V1.M15.A05", "V1.M15.A07"] },
];

/** Abilità che al livello 4 fanno la stessa domanda («Il dominio di f(x) = … è:»): nella stessa prova ne entra una (docs/controllo, D01-14). */
export const SAME_QUESTION: readonly (readonly [SkillCode, SkillCode])[] = [["V1.M08.A02", "V1.M15.A02"]];

/** I quesiti di una prova. */
export const EXAM_QUESTIONS = EXAM_AREAS.reduce((sum, area) => sum + area.questions, 0);

/** L'area di un'abilità; undefined se non è del programma del TOL. */
export function areaOfSkill(skill: SkillCode): ExamArea | undefined {
  return EXAM_AREAS.find((area) => area.composed.includes(skill)) ?? EXAM_AREAS.find((area) => area.modules.includes(moduleOf(skill)));
}

/** Tutti i moduli da caricare per comporre una prova. */
export const examModules: readonly ModuleCode[] = [...new Set(EXAM_AREAS.flatMap((area) => [...area.modules, ...area.composed.map(moduleOf)]))];
