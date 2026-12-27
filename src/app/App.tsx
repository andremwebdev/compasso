import { onReferenceClick, ReferenceSheet } from "./componenti/ReferenceSheet";
import { TabBar } from "./componenti/TabBar";
import { applyUpdate } from "./register-sw";
import { LessonView } from "./schermate/LessonView";
import { ProofsView, ProofTextScreen } from "./schermate/Dimostrazioni";
import { Practice } from "./schermate/Practice";
import { Esercizi } from "./schermate/Esercizi";
import { FlashcardsScreen, ProofScreen } from "./schermate/Ripasso";
import { Oggi } from "./schermate/Oggi";
import { ExamResultScreen } from "./schermate/EsitoSimulazione";
import { ExamBanner, ExamScreen } from "./schermate/Simulazione";
import { Test } from "./schermate/Test";
import { DiaryScreen, MasteryScreen, Tu } from "./schermate/Tu";
import { GlossaryView, ModuleView, TeoriaHome, VolumeView } from "./schermate/Teoria";
import { currentSection, dataProblem, retrySaving, screen } from "./state";
import { updateNotice } from "./update-notice";

/** La pagina iniziale della sezione aperta. */
function SectionHome() {
  switch (currentSection.value) {
    case "oggi":
      return <Oggi />;
    case "teoria":
      return <TeoriaHome />;
    case "esercizi":
      return <Esercizi />;
    case "test":
      return <Test />;
    case "tu":
      return <Tu />;
  }
}

/** La schermata aperta dentro la sezione. */
function CurrentScreen() {
  const current = screen.value;
  switch (current.kind) {
    case "home":
      return <SectionHome />;
    case "volume":
      return <VolumeView code={current.code} />;
    case "module":
      return <ModuleView code={current.code} />;
    case "lesson":
      return <LessonView key={current.code} code={current.code} />;
    case "glossary":
      return <GlossaryView />;
    case "proofs":
      return <ProofsView />;
    case "proof-text":
      return <ProofTextScreen key={current.theorem} theorem={current.theorem} />;
    case "practice":
      return <Practice key={current.key} id={current.key} plan={current.plan} focus={current.focus} />;
    case "flashcards":
      return <FlashcardsScreen key={current.cards.join(",")} title={current.title} cards={current.cards} />;
    case "proof":
      return <ProofScreen key={current.theorem} lesson={current.lesson} theorem={current.theorem} />;
    case "exam":
      return <ExamScreen />;
    case "exam-result":
      return <ExamResultScreen key={current.id} id={current.id} />;
    case "mastery":
      return <MasteryScreen />;
    case "diary":
      return <DiaryScreen />;
  }
}

export function App() {
  return (
    <>
      {/* Un tocco su un termine sottolineato, in qualunque schermata, apre la sua scheda. */}
      <main class="page" onClick={onReferenceClick}>
        {updateNotice.value && (
          <div class="update-banner" role="status">
            <p>
              <strong>Versione nuova disponibile.</strong> I progressi restano.
            </p>
            <button type="button" class="button button-primary" onClick={applyUpdate}>
              Aggiorna
            </button>
          </div>
        )}
        {dataProblem.value && (
          <div class="notice data-problem" role="alert">
            <p class="card-text">{dataProblem.value.text}</p>
            {dataProblem.value.retry && (
              <button type="button" class="button" onClick={() => void retrySaving()}>
                Riprova
              </button>
            )}
          </div>
        )}
        <ExamBanner />
        <CurrentScreen />
      </main>
      {/* Durante la prova la barra delle sezioni non c'è: si esce dal pulsante in alto. */}
      {screen.value.kind !== "exam" && <TabBar />}
      <ReferenceSheet />
    </>
  );
}
