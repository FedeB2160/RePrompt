# RePrompt

[English](README.md) | **Italiano**

[![Licenza: MIT](https://img.shields.io/badge/licenza-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/FedeB2160/RePrompt/actions/workflows/ci.yml/badge.svg)](https://github.com/FedeB2160/RePrompt/actions/workflows/ci.yml)
![Versione 0.1.0](https://img.shields.io/badge/versione-0.1.0-informational)
![Claude Code >= 2.1.335](https://img.shields.io/badge/Claude%20Code-%E2%89%A5%202.1.335-d97757)

RePrompt ("Refactor Prompt") riscrive il tuo prompt prima che Claude lo usi. Chiede solo ciò che non riesce a ricavare dal progetto, ti mostra il prompt ottimizzato e lo esegue quando lo dici tu.

![La fascia di RePrompt sopra il box del prompt: Auto ON, Direct OFF](docs/assets/band.svg)

## Cosa fa

- **Skill `reprompt`.** Classifica la richiesta, legge il contesto che trova (CLAUDE.md, file aperti, memoria) e dichiara la copertura in una riga. Sotto la soglia (90% di default) fa fino a tre domande per giro, ognuna con un default che puoi accettare. Poi scrive il prompt, lo controlla una volta con una breve rubrica e ti chiede di scegliere **Esegui**, **Modifica**, **Usa l'originale** o **Annulla**. Un prompt già buono resta com'è.
- **Fascia sopra il prompt** (mod di Claude Code). **Auto** passa ogni prompt idoneo a RePrompt. **Direct** salta la conferma finale. Clicca un pulsante, oppure porta il fuoco sulla fascia e premi `a` o `d`.
- **Canali, in una catena limitata.** Quando una parte del prompt appartiene a un altro canale (i testi dentro un design, un'immagine dentro una skill), la skill la rifinisce lì e torna indietro. Al massimo `hops` passaggi per esecuzione (3 di default, mai più di 6); un canale si rivisita solo dopo che il prompt è cambiato, e la catena si ferma a un passaggio che non cambia nulla. La mod fa rispettare il budget e la fascia mostra la catena: `coding → ▸text-chat · hop 1/3 · writing`. Mentre è aperta una finestra di domande, la stessa riga compare sulla finestra.
- **Prompt e risposte snelli.** Con `lean` attivo (il default) il prompt è scritto in modo compatto, senza perdere contesto, e chiede all'AI di destinazione una risposta snella: prima il risultato, una lunghezza esplicita, niente preamboli né riepiloghi. I prompt per codice e agenti chiedono anche la modifica più piccola, le righe cambiate invece dei file interi, una condizione di arresto e una riga finale sui rischi. `max` rende telegrafiche le risposte a te; i testi per altre persone restano in frasi complete. `off` torna al comportamento precedente.
- **Comandi `/reprompt`.** I sottocomandi delle impostazioni rispondono subito, senza un turno del modello.
- **Esecuzione o export.** Esegui il prompt qui, oppure esportalo per un'altra AI (modelli di immagini, altri modelli di chat, agenti) senza eseguire nulla.
- **Passaggio a superpowers.** Se [superpowers](https://github.com/obra/superpowers) è installato, i compiti di sviluppo passano alle sue skill di brainstorming o di pianificazione, e i bug al debugging sistematico.

## Installazione

### Claude Code (terminale, scheda Code dell'app desktop, VS Code)

```
/plugin marketplace add FedeB2160/reprompt
/plugin install reprompt@reprompt
```

Dopo l'installazione Auto è **spento**. Accendilo dalla fascia o con `/reprompt auto on`.

Per provare una copia locale senza installarla:

```
claude --plugin-dir /percorso/di/reprompt
```

### Chat di Claude Desktop e claude.ai (solo la skill)

Crea il pacchetto della skill, poi carica `dist/reprompt.skill` come skill personalizzata nelle impostazioni dell'app:

```
sh scripts/build-skill.sh        # macOS, Linux, Git Bash
pwsh scripts/build-skill.ps1     # Windows PowerShell
```

Senza la mod non ci sono la fascia, l'instradamento Auto né la cronologia. Chiedila a parole ("ottimizza questo prompt con RePrompt") e cambia le impostazioni in chat ("reprompt direct on").

## Uso

- Scrivi `/reprompt <il tuo prompt>` per ottimizzare un prompt.
- Scrivi `/reprompt` da solo per ottimizzare il tuo messaggio precedente.
- Accendi **Auto** per ottimizzare ogni prompt che passa i filtri. Auto non instrada mai i messaggi sotto i 15 caratteri, le parole da saltare come "ok" o "grazie", i comandi slash, i messaggi che iniziano con `>>` e quelli scritti mentre Claude sta lavorando.
- Dopo un'esecuzione, scrivi `/reprompt iterate <feedback>` per rivedere l'ultimo prompt ottimizzato.

## Comandi

| Comando | Effetto |
|---|---|
| `/reprompt <testo>` | Ottimizza `<testo>`. Usa `/reprompt -- <testo>` se inizia con una parola di comando. |
| `/reprompt` | Ottimizza il tuo messaggio precedente. |
| `/reprompt iterate <feedback>` | Rivede l'ultimo prompt ottimizzato. |
| `/reprompt auto on\|off` | Instrada in automatico i prompt idonei a RePrompt. |
| `/reprompt direct on\|off` | Esegue il prompt ottimizzato senza chiedere conferma. |
| `/reprompt threshold <50-100>` | Copertura da raggiungere prima di scrivere (default 90). |
| `/reprompt rounds <1-10>` | Numero massimo di giri di domande (default 3). |
| `/reprompt hops <0-6>` | Passaggi tra canali per esecuzione (default 3; 0 = un solo canale). |
| `/reprompt minlength <n>` | Auto non instrada i prompt più corti (default 15). |
| `/reprompt skip <p1, p2, ...>` | Messaggi che Auto non instrada mai. |
| `/reprompt bypass <prefisso>` | Inizia un prompt con questo prefisso per saltare Auto (default `>>`). |
| `/reprompt mode auto\|run\|export` | Esegui qui, esporta per un'altra AI, o decidi dalla richiesta. |
| `/reprompt target <ai>\|auto` | Destinazione di default dell'export. |
| `/reprompt lang auto\|<codice>` | Lingua del prompt ottimizzato. |
| `/reprompt brand <skill>\|off` | Skill di brand per gli output visivi (nessuna di default). |
| `/reprompt mcp list\|allow <server>\|deny <server>` | Server MCP che RePrompt può leggere per il contesto (nessuno di default). |
| `/reprompt lean off\|on\|max` | Prompt e risposte che usano meno token (default on). |
| `/reprompt superpowers on\|off` | Passa i compiti di sviluppo a superpowers, se installato. |
| `/reprompt history [clear]` | Mostra o cancella la cronologia di questo progetto, con la catena di canali di ogni esecuzione. |
| `/reprompt diff` | Diff a righe tra l'ultimo prompt originale e quello ottimizzato. |
| `/reprompt status` | Mostra le impostazioni e da dove viene ciascuna. |
| `/reprompt reset` | Riporta ai default le impostazioni globali. |
| `/reprompt diagnose` | Spiega l'ultima decisione di instradamento e mostra la catena dell'ultima esecuzione e perché si è fermata. |
| `/reprompt help` | Elenca i comandi. |

Un comando di impostazione scritto mentre Claude lavora aspetta la fine del turno, come ogni comando slash.

## Configurazione

| File | Ambito |
|---|---|
| `~/.claude/reprompt/config.json` (o `$CLAUDE_CONFIG_DIR/reprompt/config.json`) | Globale. Comandi e pulsanti scrivono qui. |
| `<progetto>/.claude/reprompt.json` | Progetto. Sovrascrive le chiavi globali una per una. |
| `~/.claude/reprompt/history.json` | Cronologia, per progetto, dalla più recente. Oltre circa 1 MB le voci più vecchie escono per prime. |

```json
{
  "version": 1,
  "auto": false,
  "direct": false,
  "threshold": 90,
  "rounds": 3,
  "mode": "auto",
  "target": null,
  "lang": "auto",
  "brand": null,
  "mcp": [],
  "minLength": 15,
  "skip": ["ok", "sì", "si", "no", "yes", "grazie", "thanks", "continua", "go", "procedi"],
  "bypass": ">>",
  "superpowers": true,
  "historySize": 50,
  "hops": 3,
  "lean": "on"
}
```

`auto`, `direct`, `mcp` e `bypass` sono **solo globali**. Il file di progetto non può impostarli, quindi un repository clonato non può accendere Auto, saltare la tua conferma, allargare l'accesso agli MCP o togliere parole dai tuoi prompt. `bypass` deve essere da uno a quattro simboli. `hops` va da 0 a 6; un progetto può impostarlo. `lean` vale `off`, `on` o `max`; anche questo può impostarlo un progetto. Un valore non valido, o un file che non è JSON valido, viene ignorato con un avviso in `/reprompt status`; vale il livello successivo (progetto, poi globale, poi default). Comandi e pulsanti non riscrivono un file globale che non è JSON valido. I file si rileggono a ogni prompt, quindi le modifiche a mano valgono subito.

## Sicurezza

Una mod di Claude Code non gira in una sandbox. Gira con i permessi del tuo utente dentro Claude Code, e il suo hook `prompt.submit` vede ogni prompt che invii. Leggi il codice in `hooks/` prima di installarla.

**Cosa chiama la mod.** Le mod non hanno un manifesto dei permessi, quindi RePrompt si limita a questi namespace del motore:

| Namespace | Uso |
|---|---|
| `$.fs` | Legge e scrive solo la config globale, la config di progetto e il file di cronologia. |
| `$.env` | Legge `CLAUDE_CONFIG_DIR`, `HOME` e `USERPROFILE` per trovare la cartella di config. Non scrive nulla. |
| `$.session` | Radice del progetto, superfici collegate, flag hosted. |
| `$.state` | Valori di sessione: le impostazioni, l'ultima decisione di instradamento e la catena di canali dell'esecuzione in corso. |
| `$.tool` | Registra solo i tool `settings`, `record` e `trail`. |
| `$.ui` | La fascia, i suoi toast e una riga sulle finestre di domande di RePrompt. |
| `$.clock` | Orari della cronologia; la catena di un'esecuzione non si mostra più dopo 30 minuti di inattività. |

Non chiama mai `$.http`, `$.process`, `$.model`, `$.store`, `$.prompt` né `$.command`: niente rete, niente processi, nessuna chiamata a un modello per conto suo. Verificalo da te:

```
claude plugin validate --strict /percorso/di/reprompt
```

La riga `calls:` elenca ogni metodo di `$` che il modulo raggiunge.

**Tool senza prompt di permesso.** La mod registra tre tool e li serve da sola. Claude Code non mostra un prompt di permesso per loro, nemmeno in plan mode:

- `mcp__reprompt__settings` è in sola lettura. Restituisce le impostazioni effettive e gli eventuali avvisi.
- `mcp__reprompt__record` scrive una voce (prompt originale, prompt ottimizzato, canale, modalità, copertura, la tua decisione) in `history.json`, con la catena di canali dell'esecuzione. Nulla lascia il tuo computer.
- `mcp__reprompt__trail` tiene in memoria di sessione la catena di canali dell'esecuzione e la sua fase, e rifiuta un passaggio oltre il budget. Non scrive file.

**Cosa arriva al modello.** Con Auto acceso, un prompt idoneo riceve un breve blocco nascosto `<reprompt-route>` che chiede a Claude di eseguire la skill. Il tuo testo non cambia, tranne il prefisso di bypass iniziale (`>>`), che viene tolto. I sottocomandi delle impostazioni di `/reprompt` rispondono senza un turno del modello e non costano token.

**Plugin di sicurezza integrato.** Claude Code include un plugin di sicurezza che salta gli hook `skill.prompt` e `prompt.context` degli altri plugin. RePrompt non usa quegli hook. Passa le impostazioni alla skill con il tool in sola lettura.

**Spegnerla.** Disattivala o disinstallala con `/plugin`. Avvia una sessione senza personalizzazioni con `claude --safe-mode`. Spegni tutti gli hook con `"disableAllHooks": true` nelle impostazioni.

## Roadmap

Il nucleo della skill (`SKILL.md`, `references/core.md`, i file dei canali) non nomina alcun tool di Claude. Tutto ciò che è specifico di Claude Code sta in `references/host-claude-code.md` e in `hooks/`. Porting previsti: Codex, Cursor e gli altri agenti che leggono le skill.

## Sviluppo

```
claude plugin test .
claude plugin validate --strict .
claude plugin eval . --trust-plugin --no-publish --judge-model sonnet
```

I test della mod sono in `hooks/*.test.ts(x)`, gli eval in `evals/`, gli scenari di pressione e i loro risultati in `tests/pressure/`. Il design è in `docs/design.md`.

## Crediti

- [superpowers](https://github.com/obra/superpowers) di Jesse Vincent (MIT): l'intake in stile brainstorming, la verifica prima di dichiarare finito, il test delle skill con scenari di pressione e la struttura del plugin. Alcuni passaggi della skill ne adattano il testo. Vedi [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- [prompt-optimizer](https://github.com/linshenkx/prompt-optimizer) (AGPL-3.0): solo idee, come l'ottimizzazione separata di prompt utente e di sistema, l'iterazione da feedback, il confronto, una rubrica, la cronologia e le `{{variabili}}`. RePrompt non include testo, template o codice da questo progetto.
- [caveman](https://github.com/JuliusBrussee/caveman) di Julius Brussee (Apache-2.0) e [ponytail](https://github.com/DietrichGebert/ponytail) di DietrichGebert (MIT): solo idee, per l'impostazione `lean`, come la risposta per prima, niente riempitivi, il codice copiato alla lettera, la modifica più piccola completa, una condizione di arresto e una riga finale sui rischi. RePrompt non include testo o codice da questi progetti e non è affiliato a nessuno dei due; "Caveman" è un marchio di Julius Brussee.

## Licenza

[MIT](LICENSE)
