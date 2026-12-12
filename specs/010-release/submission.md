# Control Tower X · Codegeist submission draft

<img src="../../docs/branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

## Product description

Control Tower X is a Jira app for project controls in energy megaprojects. It connects a delayed shipment to the affected lifting equipment, contractor, installation and commissioning work. The Patagonia Energy Development demonstration uses synthetic data and Jira work items on a dedicated test project.

Futuros compares a baseline, a supply delay and an alternate supply scenario under shared assumptions. Published simulations include the snapshot, model, result hash, schedule and cost percentiles. Agent X explains those results and cites permitted evidence from the current Jira session. Decisiones lets a planner submit a corrective action tied to a published run. A different person reviews the frozen revision. The planner then confirms the creation of a Jira work item, with an audit trail and reconciliation for uncertain responses.

Suggested category **Apps for Specialized Industries**. Suggested bonus **Best Agents**, subject to the verified Agent X demonstration.

## Judge testing instructions

1. Install Control Tower X from the distribution link as a site administrator on a Jira Cloud test site with Rovo. Create an empty team-managed Kanban project named **Patagonia Energy Development Demo**. Set its key to **PED**. Keep the **Task** work type with editable summary, description and labels, an optional due date and defaults for any other required fields. As project administrator, open **Control Tower X → Estado de la instalación → Datos de demostración**. Review **Ver plan de carga**, confirm that the project is dedicated to the demo, and authorize the creation of 120 synthetic work items. When Forge is saving the model, use **Actualizar estado** until **Carga completa · 120 de 120 ítems vinculados** appears. [Evaluation profile setup](plan.md#perfil-de-evaluación)
2. Open **Vista general** and expand **Demora del suministro A-17**. Follow the issue links shown in the chain. Check that equipment, contractor and shipment references appear.
3. Open **Futuros**, activate **PLANNER**, and run S0, S1 and S2 with the same snapshot, shared seed and 4,000 samples. Compare the results and use **Consultar a Agent X** to explain the evidence. Open a cited result. Run the scenarios again if the comparison samples have expired.
4. Ask a second person with access to the fixture to sign in to Jira and open **Decisiones**. They select **Generar código de revisión** and send the code privately to the demo administrator, who confirms the assignment in **Decisiones**. The reviewer refreshes their setup and selects **Activar revisión para mi cuenta**. As planner, open the published S2 run, choose **Preparar propuesta**, and send the exact proposal link to the reviewer. The reviewer checks the revision and records their approval and reason in their own Jira session.
5. Return to the proposal as the planner. Choose **Preparar creación en Jira** and confirm the creation. Open the verified Jira issue from the proposal and compare its summary, evidence and activity. A proposal awaiting a different reviewer displays its pending status.

## Demo recording plan

| Time | Show |
| --- | --- |
| 0:00–0:38 | Explain the planning problem and open the live Overview. |
| 0:38–1:20 | Expand A-17 and show the affected work and equipment. |
| 1:20–2:26 | Compare S0, S1 and S2. Show the result cut and uncertainty. |
| 2:26–3:08 | Ask Agent X for an evidence-backed explanation and open a cited run. |
| 3:08–4:25 | Submit a proposal, approve from the distinct Jira session, then confirm creation as the planner. |
| 4:25–4:48 | Open the Jira work item and trace it to the proposal and Futuros run. |

## Submission fields to verify before publishing

- The Jira installation link works from an independent administrator session.
- The public YouTube recording runs under five minutes and matches the installed build.
- The English description and testing instructions match the final recorded workflow.
- The tested version, commit, roles, decision reference and Jira issue reference are linked to the evidence register.
- The owner checks eligibility, permissions and the final portal confirmation. [Official rules](https://codegeist2026.devpost.com/rules).
