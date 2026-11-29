# Control Tower X privacy notice

Effective November 29, 2026.

## Scope

Control Tower X is a Jira Cloud demonstration app maintained by Cristian Damián Cazón. It uses a synthetic dataset to show project controls, scenario simulations and an approval workflow in a designated Jira test project. Use synthetic inputs in the demonstration.

## Data the app uses

- **Identity and access.** The app receives Atlassian account IDs, the installation and project context, and Jira permissions. It stores account IDs with project roles, fixture ownership, simulation runs, proposed actions, reviews, execution and audit entries. It uses these records to verify access, separate approval from execution and show activity history.
- **Project and workflow information.** The app reads permitted Jira work items. Its Forge database holds the synthetic dataset, project and work item references, scenario settings and results, corrective proposal summaries and descriptions, review reasons and activity timestamps. When a planner confirms an approved action and Jira permits creation, the app sends the approved fields and evidence references to Jira. The resulting work item is stored separately under the site's Jira access controls.
- **Rovo and diagnostics.** Where enabled, Agent X runs in Atlassian Rovo and retrieves project evidence the requesting user is authorized to see. Atlassian processes chat through Rovo. The app uses Forge diagnostics to investigate errors and monitor operations. [Atlassian Rovo data and privacy guidance](https://support.atlassian.com/rovo/docs/rovo-data-privacy-and-usage-guidelines/).

## Storage and retention

The app stores these records in Atlassian Forge SQL, scoped to each installation. Raw simulation samples expire after seven days and are eligible for scheduled cleanup. Roles, decision history and other app records have no fixed app-managed deletion period. Atlassian's hosted storage lifecycle applies to Forge data after uninstallation. Jira work items follow the site's Jira retention and deletion processes. [Forge-hosted storage lifecycle](https://developer.atlassian.com/platform/forge/storage-reference/hosted-storage-data-lifecycle/).

## Support and privacy requests

For general technical support, use the project's public GitHub Issues. Keep reports free of account identifiers, credentials, private project content and unsanitized logs. [Control Tower X support](https://github.com/cristiancazon/codegeist-control-tower-x/issues).

For questions or requests about your personal data, contact the app maintainer by email. [cristiancazon@gmail.com](mailto:cristiancazon@gmail.com).
