# ZSpace Phase 8 functional audit

22 December 2026 · Edge · Local development · One signed-in account

The first pass covered live navigation and non-destructive interactions. Write and failure paths used isolated fixtures. The original workspace was restored. No invitations were sent and no microphone recording was made.

## Browser results

| Workflow | Observed result |
| --- | --- |
| Dashboard → Calendar | A recent task opened its correct month and edit form. Back returned to Dashboard. New task rejected a blank title. |
| Kanban | Urgent was missing from filters. After the fix it could be selected, and switching boards cleared the selection. Liveblocks showed one connected user. |
| Notes | A saved note opened with Synced status. A failed search previously showed two contradictory messages. Retesting produced only the no-match message. |
| Whiteboard and Spaces | A recent whiteboard opened the correct local canvas. A page link opened the right saved page. Padded searches worked in Notes and Whiteboard. |
| Workspace switching | The test workspace displayed separate counts. Switching back restored the original dashboard totals. |
| App Builder and chat | The DSA starter opened a preview and Back returned to the library. A saved conversation loaded. Live Gemini generation was verified in the preceding pass. |
| Invitations | Board settings offered editor and viewer. Workspace settings offered member and admin. These controls create links for manual sharing. |

## Repeatable checks

Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`. All four passed, including 91 automated tests.

- `tests/workspace.test.cjs` exercises Calendar edits, Kanban completion by an editor, reload and deletion of the same task with rollback. It also covers label updates, filter reset, chat history, role checks and board invite acceptance.
- `tests/ai-routes.test.cjs` checks voice capture cleanup with simulated audio and sockets, invalid refinement input, model fallback and empty output.
- `tests/whiteboard.test.cjs` covers diagram validation, local persistence and workspace separation. `tests/ai-apps.test.cjs` covers private app writes, stale saves and pin limits.

## Remaining live checks

1. With two test accounts, accept a workspace invitation and a board link. Verify both avatars, editor changes, viewer restrictions, comment updates and revocation without refreshing.
2. With microphone permission, dictate a short sentence, stop, then switch pages during a second recording. Verify one final transcript and microphone release.
3. In disposable content, test an AI task creation, Notes refinement, Whiteboard diagram generation and a generated app save and reload. Edit the note during refinement and verify that the pending response cannot overwrite the edit.
4. Check a populated inactive board badge before opening it, then rename and remove a selected label while watching task cards. The live boards used in this pass had no cards.
