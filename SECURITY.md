# Security policy

## Supported versions

Cyrvane UI is in 0.x. Security fixes are released for the latest minor version only.

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |
| < 0.1   | No        |

Components added with the CLI are copies in your project: they do not receive fixes automatically. When an advisory affects a component you copied, run `npx @cyrvane/ui add <component> --overwrite` again, or apply the change by hand.

## Reporting a vulnerability

**Do not open a public issue for a security problem.**

Report it privately through GitHub: go to the [Security tab](https://github.com/Cyrvane/Cyrvane-ui/security) of the repository and choose **Report a vulnerability**. Only the maintainers can read the report.

Please include:

- The affected component, directive, CLI command or MCP tool, and the version.
- Steps or a minimal example that reproduce the problem.
- What an attacker could do with it.

## What happens next

1. We confirm that we received the report within 7 days.
2. We investigate and tell you whether we accept it, usually within 30 days.
3. If it is accepted, we prepare a fix and agree on a disclosure date with you. The fix ships in a patch release, with a GitHub security advisory that credits you, unless you prefer to stay anonymous.

## Scope

In scope:

- The `@cyrvane/ui` package: components, directives, pipes and utilities.
- The `cyrvane-ui` CLI and the code it copies into a project.
- The MCP server included in the package.

Out of scope:

- Vulnerabilities in Angular, Tailwind CSS or other dependencies: report them to their projects.
- Content that an application passes to a component after explicitly turning off its protection, such as `tooltipEscape: false` with untrusted HTML that the application did not sanitize.
- The documentation site, unless the problem also affects the package.
