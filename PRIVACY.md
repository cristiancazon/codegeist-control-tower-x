# Control Tower X privacy notice

<img src="docs/branding/control-tower-x-logo.png" alt="Control Tower X" width="240">

Effective November 29, 2026.

## Scope

Control Tower X is a Jira Cloud demonstration app maintained by Cristian Damián Cazón. It uses a synthetic dataset to show project controls, scenario simulations and an approval workflow in a designated Jira test project. Use synthetic inputs in the demonstration.

## Data the app uses

- **Identity and access.** The app receives Atlassian account IDs, the installation and project context, and Jira permissions. It stores account IDs with project roles, fixture ownership, simulation runs, proposed actions, reviews, execution and audit entries. It uses these records to verify access, separate approval from execution and show activity history. Where the app offers reviewer enrollment, it stores a digest of the temporary code with the requesting account ID. The code expires after 15 minutes.
- **Project and workflow information.** The app reads permitted Jira work items. Its Forge database holds the synthetic dataset, project and work item references, scenario settings and results, corrective proposal summaries and descriptions, review reasons and activity timestamps. When a planner confirms an approved action and Jira permits creation, the app sends the approved fields and evidence references to Jira. The resulting work item is stored separately under the site's Jira access controls.
- **Rovo and diagnostics.** Where enabled, Agent X runs in Atlassian Rovo and retrieves project evidence the requesting user is authorized to see. Atlassian processes chat through Rovo. The app uses Forge diagnostics to investigate errors and monitor operations. [Atlassian Rovo data and privacy guidance](https://support.atlassian.com/rovo/docs/rovo-data-privacy-and-usage-guidelines/).

## Storage and retention

The app stores these records in Atlassian Forge SQL, scoped to each installation. Raw simulation samples expire after seven days. Expired samples and reviewer enrollment requests are eligible for scheduled cleanup. Roles and decision history have no fixed app-managed deletion period. Releases with privacy reporting send Atlassian account IDs and their recorded acquisition dates to the Forge Privacy API. Atlassian's hosted storage lifecycle applies to Forge data after uninstallation. Jira work items follow the site's Jira retention and deletion processes. [Forge-hosted storage lifecycle](https://developer.atlassian.com/platform/forge/storage-reference/hosted-storage-data-lifecycle/) · [Forge Privacy API](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/).

## Support and privacy requests

For general technical support, use the project's public GitHub Issues. Keep reports free of account identifiers, credentials, private project content and unsanitized logs. [Control Tower X support](https://github.com/cristiancazon/codegeist-control-tower-x/issues).

For questions or requests about your personal data, contact the app maintainer by email. [cristiancazon@gmail.com](mailto:cristiancazon@gmail.com).
